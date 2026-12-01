import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { hasRemovalApproval, requirePublicListings } from "../src/acceptance.mjs";
import { assembleCatalog, catalogFromTree, changedTargets, mergeSubmission } from "../src/catalog.mjs";
import { displayCopy, itemKey, readEnglishCopy, requireNewTranslations } from "../src/translations.mjs";
import { readCatalog } from "../../webxr-directory-template/src/contract.mjs";
import { compileCatalogSchema } from "../../webxr-directory-template/src/schema.mjs";

const fixture = JSON.parse(await readFile(new URL("../../webxr-directory-template/examples/catalog.json", import.meta.url)));
const [site] = fixture.sites;
const [item] = fixture.items;
const file = (path, record) => ({ path, bytes: Buffer.from(JSON.stringify(record)) });
const siteFile = file(`sites/${site.id}/site.json`, site);
const itemFile = file(`sites/${site.id}/items/${item.id}.json`, item);
const assemble = files => assembleCatalog(files, fixture.catalog, fixture.revision);

test("assembles v1 without depending on input order", () => {
  assert.deepEqual(assemble([itemFile, siteFile]), fixture);
  assert.deepEqual(assemble([siteFile, itemFile]), fixture);
});

test("rejects invalid file paths and path identity mismatch", () => {
  assert.throws(() => assemble([file("scripts/other.json", site)]), /路径无效/);
  assert.throws(() => assemble([file(`sites/${site.id}/items/other.json`, item)]), /ID 与路径/);
});

test("only probes added or modified records, and deletion remains publishable", () => {
  const empty = assemble([]);
  assert.deepEqual([...changedTargets(fixture, empty)], []);
  assert.deepEqual([...changedTargets(empty, fixture)], [`site:${site.id}`, `item:${site.id}/${item.id}`]);
});

test("reserves the fixture ID for the acceptance catalog and requires two current reviews to remove it", () => {
  assert.throws(() => requirePublicListings({ sites: [{ id: "miaoquxiang/moderation-acceptance" }] }), /独立/);
  assert.equal(requirePublicListings(fixture), fixture);
  const review = (login, commit_id = "head", state = "APPROVED") => ({
    user: { login, type: "User" }, commit_id, state, author_association: "MEMBER",
  });
  const eligible = new Set(["alice", "bob", "carol", "author"]);
  const reviews = [review("alice"), review("Alice"), review("bob", "old"), review("author")];
  assert.equal(hasRemovalApproval(reviews, eligible, "author", "head"), false);
  reviews.push(review("bob"));
  assert.equal(hasRemovalApproval(reviews, eligible, "author", "head"), true);
  reviews.push(review("carol", "head", "CHANGES_REQUESTED"));
  assert.equal(hasRemovalApproval(reviews, eligible, "author", "head"), false);
});

test("requires both languages for new works and keeps already published listings valid", () => {
  const en = { title: "Reef view", summary: "Observe the reef from several viewpoints." };
  const translations = { en };
  const english = Object.create(null);
  const localized = assembleCatalog([siteFile, file(itemFile.path, { ...item, translations })], fixture.catalog, fixture.revision, english);
  assert.deepEqual(localized, fixture);
  assert.deepEqual(english[itemKey(item)], en);
  assert.deepEqual([...changedTargets(fixture, localized)], []);
  assert.doesNotThrow(() => requireNewTranslations(fixture, fixture, {}));
  assert.doesNotThrow(() => requireNewTranslations(fixture, assemble([]), {}));
  assert.throws(() => requireNewTranslations(assemble([]), fixture, {}), /新作品需要/);
  assert.throws(() => requireNewTranslations(assemble([]), { items: [{ ...item, title: "   " }] }, english), /新作品需要/);
  assert.doesNotThrow(() => requireNewTranslations(assemble([]), localized, english));
  for (const invalid of [null, {}, { en: { title: en.title } }, { en: { ...en, summary: " " } }, { en: { ...en, title: "文".repeat(101) } }, { en, fr: en }]) {
    assert.throws(() => assemble([siteFile, file(itemFile.path, { ...item, translations: invalid })]), /无效的 translations/);
  }
});

test("serves a strict v1 projection and falls back when English copy is absent or stale", async () => {
  const en = { title: "Reef view", summary: "Observe the reef from several viewpoints." };
  const { validate } = await compileCatalogSchema();
  const edited = { ...item, translations: { en } };
  const raw = { ...fixture, items: [edited] };
  const manifestUrl = "https://example.org/catalog.json";
  assert.throws(() => readCatalog(Buffer.from(JSON.stringify(raw)), validate, manifestUrl), /additional properties/);
  const english = {};
  const projected = assembleCatalog([siteFile, file(itemFile.path, edited)], fixture.catalog, fixture.revision, english);
  assert.deepEqual(readCatalog(Buffer.from(JSON.stringify(projected)), validate, manifestUrl), fixture);
  const companion = { schemaVersion: 1, catalogRevision: fixture.revision, items: english };
  assert.deepEqual(displayCopy(item, readEnglishCopy(companion, fixture.revision)), en);
  assert.equal(displayCopy(item, {}), item);
  assert.equal(displayCopy(item, { [itemKey(item)]: { ...en, summary: 6 } }), item);
  assert.throws(() => readEnglishCopy(companion, "newer-catalog-revision"), /revision/);
});

test("reads a fork's proposed Git tree as data and rejects a mixed code change", async () => {
  const parent = tmpdir();
  const worktree = await mkdtemp(join(parent, "webxr-submission-"));
  assert.equal(dirname(worktree), parent);
  try {
    const git = (...args) => execFileSync("git", args, { cwd: worktree, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();
    git("init", "--initial-branch=main");
    git("config", "user.name", "Fixture");
    git("config", "user.email", "fixture@example.org");
    git("config", "core.autocrlf", "false");
    git("config", "commit.gpgsign", "false");
    git("commit", "--allow-empty", "-m", "base");
    const base = git("rev-parse", "HEAD");
    for (const { path, bytes } of [siteFile, itemFile]) {
      const target = join(worktree, path);
      await mkdir(dirname(target), { recursive: true });
      await writeFile(target, bytes);
    }
    git("add", "sites");
    git("commit", "-m", "catalog");
    const head = git("rev-parse", "HEAD");
    assert.deepEqual(catalogFromTree(worktree, mergeSubmission(worktree, base, head), fixture.catalog, fixture.revision), fixture);
    await writeFile(join(worktree, "unexpected.mjs"), "throw new Error('must never run')");
    git("add", "unexpected.mjs");
    git("commit", "-m", "mixed change");
    assert.throws(() => mergeSubmission(worktree, base, git("rev-parse", "HEAD")), /只允许变更/);
  } finally {
    await rm(worktree, { recursive: true });
  }
});
