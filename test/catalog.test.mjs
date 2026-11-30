import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { assembleCatalog, catalogFromTree, changedTargets, mergeSubmission } from "../src/catalog.mjs";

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
