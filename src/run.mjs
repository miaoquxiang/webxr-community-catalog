import { cp, mkdir, readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { catalogFromTree, changedTargets, mergeSubmission } from "./catalog.mjs";
import { probeCatalog } from "./probe.mjs";
import { publicHttps, readCatalog } from "../../webxr-directory-template/src/contract.mjs";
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
const { validate } = await compileCatalogSchema();
const readTree = (tree, rev) => {
  const data = catalogFromTree(cwd, tree, settings, rev);
  return readCatalog(Buffer.from(JSON.stringify(data)), validate, manifestUrl);
};

if (mode === "check") {
  const catalog = readTree(mergeSubmission(cwd, base, revision), revision);
  const selected = changedTargets(readTree(base, base), catalog);
  const status = await probeCatalog(catalog, publicHttps, selected);
  const failed = status.results.filter(entry => entry.state !== "reachable");
  console.log(`WEBXR_PR_VALIDATION sha=${revision} checked=${status.results.length} failures=${failed.length}`);
  if (failed.length) throw new Error("新增或变更的站点未通过 HTTPS 检查");
} else if (mode === "publish") {
  const catalog = readTree(revision, revision);
  const status = await probeCatalog(catalog, publicHttps);
  const output = new URL("../dist/", import.meta.url);
  await mkdir(output, { recursive: true });
  await cp(new URL("../../webxr-directory-template/dist/", import.meta.url), output, { recursive: true });
  const data = JSON.stringify(catalog) + "\n";
  readCatalog(Buffer.from(data), validate, manifestUrl);
  await Promise.all([
    writeFile(new URL("catalog.json", output), data),
    writeFile(new URL("status.json", output), JSON.stringify(status) + "\n"),
  ]);
  console.log(`WEBXR_PAGES_ARTIFACT sha=${revision} items=${catalog.items.length} checked=${status.results.length}`);
} else {
  throw new Error("使用 check <head> <base> 或 publish <main>");
}
