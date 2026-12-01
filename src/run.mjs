import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { buildAcceptanceCatalog, requirePublicListings } from "./acceptance.mjs";
import { buildCommunitySite } from "./build-site.mjs";
import { catalogFromTree, changedTargets, mergeSubmission } from "./catalog.mjs";
import { probeCatalog } from "./probe.mjs";
import { requireNewTranslations } from "./translations.mjs";
import { catalogByteLimit, publicHttps, readCatalog } from "../../webxr-directory-template/src/contract.mjs";
import { compileCatalogSchema } from "../../webxr-directory-template/src/schema.mjs";

const cwd = fileURLToPath(new URL("../", import.meta.url));
const [mode, revision, base] = process.argv.slice(2);
const slug = process.env.CATALOG_REPOSITORY;
if (!/^[a-z0-9-]+\/[a-z0-9-]+$/iu.test(slug ?? "")) throw new Error("需要 CATALOG_REPOSITORY");
const [owner, repo] = slug.toLowerCase().split("/");
const origin = `https://${owner}.github.io/${repo}/`;
const manifestUrl = new URL("catalog.json", origin).href;
const settings = {
  ...JSON.parse(await readFile(new URL("../catalog-settings.json", import.meta.url), "utf8")),
  reportUrl: `https://github.com/${slug}/issues/new`,
  statusUrl: new URL("status.json", origin).href,
};
const { ajv, validate } = await compileCatalogSchema();
const readTree = (tree, rev, english) => {
  const data = catalogFromTree(cwd, tree, settings, rev, english);
  return requirePublicListings(readCatalog(Buffer.from(JSON.stringify(data)), validate, manifestUrl));
};

if (mode === "check") {
  const english = Object.create(null);
  const catalog = readTree(mergeSubmission(cwd, base, revision), revision, english);
  const previous = readTree(base, base);
  requireNewTranslations(previous, catalog, english);
  const selected = changedTargets(previous, catalog);
  const status = await probeCatalog(catalog, publicHttps, selected);
  const failed = status.results.filter(entry => entry.state !== "reachable");
  console.log(`WEBXR_PR_VALIDATION sha=${revision} checked=${status.results.length} failures=${failed.length}`);
  if (failed.length) throw new Error("新增或变更的站点未通过 HTTPS 检查");
} else if (mode === "publish" || mode === "preview") {
  const english = Object.create(null);
  const catalog = readTree(revision, revision, english);
  const preview = mode === "preview";
  if (preview) delete catalog.catalog.statusUrl;
  const translations = JSON.stringify({ schemaVersion: 1, catalogRevision: catalog.revision, items: english }) + "\n";
  if (Buffer.byteLength(translations) > catalogByteLimit) throw new Error("英文目录文案超过 2 MiB");
  const status = preview ? null : await probeCatalog(catalog, publicHttps);
  const output = new URL(preview ? "../dist-preview/" : "../dist/", import.meta.url);
  await buildCommunitySite(output, ajv, validate);
  const data = JSON.stringify(catalog) + "\n";
  readCatalog(Buffer.from(data), validate, manifestUrl);
  await Promise.all([
    writeFile(new URL("catalog.json", output), data),
    writeFile(new URL("translations.en.json", output), translations),
  ]);
  const acceptanceBase = new URL("acceptance/", origin);
  const acceptance = buildAcceptanceCatalog(cwd, revision, slug, acceptanceBase);
  if (acceptance) {
    const acceptanceUrl = new URL("catalog.json", acceptanceBase);
    const acceptanceData = JSON.stringify(acceptance) + "\n";
    readCatalog(Buffer.from(acceptanceData), validate, acceptanceUrl.href);
    await writeFile(new URL("acceptance/catalog.json", output), acceptanceData);
  }
  if (status) {
    await writeFile(new URL("status.json", output), JSON.stringify(status) + "\n");
    console.log(`WEBXR_PAGES_ARTIFACT sha=${revision} items=${catalog.items.length} translated=${Object.keys(english).length} checked=${status.results.length}`);
  } else {
    console.log(`WEBXR_PREVIEW_ARTIFACT sha=${revision} items=${catalog.items.length}`);
  }
} else {
  throw new Error("使用 check <head> <base>、preview <commit> 或 publish <main>");
}
