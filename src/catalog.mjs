import { execFileSync } from "node:child_process";
import { itemKey, readSubmissionTranslation } from "./translations.mjs";

const part = "[a-z0-9][a-z0-9-]{0,47}";
const submission = new RegExp(`^sites/(${part}/${part})/(site\\.json|items/(${part})\\.json)$`, "u");
const gitCap = 4 * 1024 * 1024;

function git(cwd, ...args) {
  return execFileSync("git", args, { cwd, maxBuffer: gitCap });
}

function json(bytes, path) {
  if (bytes.byteLength > 128 * 1024) throw new Error(`投稿文件超过限制 ${path}`);
  try {
    return JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
  } catch (error) {
    throw new Error(`投稿 JSON 无效 ${path}`, { cause: error });
  }
}

export function assembleCatalog(files, catalog, revision, english = Object.create(null)) {
  const sites = [];
  const items = [];
  for (const { path, bytes } of files.toSorted((a, b) => a.path < b.path ? -1 : a.path > b.path ? 1 : 0)) {
    const match = submission.exec(path);
    if (!match) throw new Error(`投稿路径无效 ${path}`);
    const [, site, , item] = match;
    const record = json(bytes, path);
    if (!record || (item ? record.siteId !== site || record.id !== item : record.id !== site)) {
      throw new Error(`投稿 ID 与路径不一致 ${path}`);
    }
    if (item && Object.hasOwn(record, "translations")) {
      english[itemKey(record)] = readSubmissionTranslation(record.translations, path);
      delete record.translations;
    }
    (item ? items : sites).push(record);
  }
  return { schemaVersion: 1, revision, catalog, sites, items };
}

export function catalogFromTree(cwd, tree, settings, revision, english, prefix = "") {
  if (!/^[0-9a-f]{40}$/u.test(tree)) throw new Error("需要有效的 Git 树或提交 SHA");
  const paths = git(cwd, "ls-tree", "-rz", tree, "--", `${prefix}sites`).toString("utf8").split("\0").filter(Boolean);
  if (paths.length > 2000) throw new Error("投稿文件数量超过 v1 限制");
  let total = 0;
  const files = paths.map(line => {
    const match = /^100644 blob ([a-f0-9]{40})\t([^\r\n]+)$/u.exec(line);
    if (!match || !match[2].startsWith(prefix)) throw new Error("目录仅允许规范路径下的普通 JSON 文件");
    const [, hash, source] = match;
    const path = source.slice(prefix.length);
    if (!submission.test(path)) throw new Error(`目录路径无效 ${source}`);
    const size = Number(git(cwd, "cat-file", "-s", hash));
    total += size;
    if (size > 128 * 1024 || total > 2 * 1024 * 1024) throw new Error(`目录数据超过 v1 限制 ${path}`);
    return { path, bytes: git(cwd, "cat-file", "blob", hash) };
  });
  return assembleCatalog(files, settings, revision, english);
}

export function mergeSubmission(cwd, base, head) {
  if (![base, head].every(value => /^[0-9a-f]{40}$/u.test(value))) throw new Error("PR 提交 SHA 无效");
  const tree = git(cwd, "merge-tree", "--write-tree", base, head).toString("utf8").trim();
  if (!/^[0-9a-f]{40}$/u.test(tree)) throw new Error("PR 无法生成合并快照");
  const changed = git(cwd, "diff", "--name-only", "--no-renames", "-z", base, tree).toString("utf8").split("\0").filter(Boolean);
  if (!changed.length || changed.some(path => !submission.test(path))) {
    throw new Error("投稿 PR 只允许变更 sites 中的站点和作品清单");
  }
  return tree;
}

export function changedTargets(before, after) {
  const selection = (records, key) => new Map(records.map(record => [key(record), JSON.stringify(record)]));
  const oldSites = selection(before.sites, site => site.id);
  const oldItems = selection(before.items, itemKey);
  return new Set([
    ...after.sites.filter(site => oldSites.get(site.id) !== JSON.stringify(site)).map(site => `site:${site.id}`),
    ...after.items.filter(item => oldItems.get(itemKey(item)) !== JSON.stringify(item)).map(item => `item:${itemKey(item)}`),
  ]);
}
