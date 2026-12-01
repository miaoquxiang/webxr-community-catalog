import { execFileSync } from "node:child_process";
import { readFile } from "node:fs/promises";
import { acceptanceItemFile, acceptanceSiteFile, hasRemovalApproval, publicRepository } from "./acceptance.mjs";

const [base, merge] = process.argv.slice(2);
const { GITHUB_REPOSITORY, GITHUB_EVENT_PATH, WEBXR_ACCEPTANCE_REVIEWERS, GH_TOKEN } = process.env;
if (GITHUB_REPOSITORY !== publicRepository) process.exit(0);
if (![base, merge].every(sha => /^[0-9a-f]{40}$/u.test(sha ?? ""))) throw new Error("PR revision is invalid");
const diff = (...args) => execFileSync("git", ["diff", "--no-renames", "--name-only", "-z", ...args],
  { encoding: "utf8", maxBuffer: 2 * 1024 * 1024 }).split("\0").filter(Boolean);
const removed = diff("--diff-filter=D", base, merge, "--", acceptanceSiteFile, acceptanceItemFile);
if (removed.length) {
  const changed = diff(base, merge, "--");
  if (!removed.includes(acceptanceItemFile) || changed.length !== removed.length ||
      changed.some(path => !removed.includes(path))) {
    throw new Error("A removal PR may only delete the acceptance item, optionally with its site record");
  }
  const { pull_request: pr } = JSON.parse(await readFile(GITHUB_EVENT_PATH, "utf8"));
  const allowed = JSON.parse(WEBXR_ACCEPTANCE_REVIEWERS || "[]");
  if (!Array.isArray(allowed) || allowed.some(login => typeof login !== "string" || !login) ||
      new Set(allowed.map(login => login.toLowerCase())).size < 2 || !GH_TOKEN ||
      !Number.isSafeInteger(pr?.number) || pr.number < 1) {
    throw new Error("Configure at least two eligible GitHub maintainers for acceptance removal");
  }
  const url = `https://api.github.com/repos/${publicRepository}/pulls/${pr.number}/reviews?per_page=100`;
  const response = await fetch(url, {
    headers: { Authorization: `Bearer ${GH_TOKEN}`, Accept: "application/vnd.github+json" },
    redirect: "error",
    signal: AbortSignal.timeout(10000),
  });
  if (!response.ok || response.headers.get("link")?.includes('rel="next"')) {
    throw new Error(`Could not verify the full approval history (HTTP ${response.status})`);
  }
  const reviews = await response.json();
  if (!hasRemovalApproval(reviews, new Set(allowed.map(login => login.toLowerCase())),
      pr.user.login.toLowerCase(), pr.head.sha)) {
    throw new Error("Two independent maintainers must approve the current acceptance removal commit");
  }
  console.log(`Acceptance removal approved for PR #${pr.number} at ${pr.head.sha}`);
}
