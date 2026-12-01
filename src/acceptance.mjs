import { catalogFromTree } from "./catalog.mjs";

export const publicRepository = "miaoquxiang/webxr-community-catalog";
const siteId = "miaoquxiang/moderation-acceptance";
const itemId = "reporting-fixture";
export const acceptanceSiteFile = `acceptance/sites/${siteId}/site.json`;
export const acceptanceItemFile = `acceptance/sites/${siteId}/items/${itemId}.json`;

export function requirePublicListings(catalog) {
  if (catalog.sites.some(site => site.id === siteId)) {
    throw new Error("验收站点须由独立的 acceptance 目录发布");
  }
  return catalog;
}

export function hasRemovalApproval(reviews, allowed, author, head) {
  const latest = new Map();
  for (const review of reviews) {
    const login = review.user?.login?.toLowerCase();
    if (review.user?.type === "User" && allowed.has(login) && login !== author &&
        review.commit_id === head && ["OWNER", "MEMBER", "COLLABORATOR"].includes(review.author_association) &&
        ["APPROVED", "CHANGES_REQUESTED", "DISMISSED"].includes(review.state)) {
      latest.set(login, review.state);
    }
  }
  const states = [...latest.values()];
  return states.filter(state => state === "APPROVED").length >= 2 && !states.includes("CHANGES_REQUESTED");
}

export function buildAcceptanceCatalog(cwd, tree, slug, baseUrl) {
  if (slug.toLowerCase() !== publicRepository) return null;
  const catalog = catalogFromTree(cwd, tree, {
    id: "webxr-community-acceptance",
    name: "WebXR 社区举报验收",
  }, tree, undefined, "acceptance/");
  const entry = new URL("index.html", baseUrl).href;
  if (catalog.sites.length > 1 || catalog.items.length > 1 ||
      catalog.sites.some(site => site.id !== siteId || site.homeUrl !== entry) ||
      catalog.items.some(item => item.siteId !== siteId || item.id !== itemId || item.entryUrl !== entry)) {
    throw new Error("验收清单仅允许固定的合成举报站点和作品");
  }
  return catalog;
}
