import validate from "catalog-validator";
import { catalogByteLimit, readCatalog } from "../../webxr-directory-template/src/contract.mjs";
import { displayCopy, itemKey, readEnglishCopy } from "../src/translations.mjs";
import { catalogText as copy, choices, englishPage, locale } from "./strings.mjs";

const status = document.querySelector("#status");
const manifestUrl = new URL("catalog.json", import.meta.url);

function element(tag, text) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  return node;
}

async function readBytes(url, timeout = 12000) {
  const response = await fetch(url, { redirect: "error", credentials: "omit", signal: AbortSignal.timeout(timeout) });
  if (!response.ok || !response.body) throw new Error(`HTTP ${response.status} ${url}`);
  const bytes = new Uint8Array(catalogByteLimit);
  let offset = 0;
  const reader = response.body.getReader();
  for (;;) {
    const { value, done } = await reader.read();
    if (done) return bytes.subarray(0, offset);
    if (offset + value.byteLength > bytes.length) {
      await reader.cancel();
      throw new Error(`Response exceeds 2 MiB ${url}`);
    }
    bytes.set(value, offset);
    offset += value.byteLength;
  }
}

async function readJson(url, timeout) {
  return JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(await readBytes(url, timeout)));
}

async function getEnglishCopy(revision) {
  if (englishPage) {
    try {
      return readEnglishCopy(await readJson(new URL("translations.en.json", manifestUrl), 4000), revision);
    } catch (error) {
      console.error("WEBXR_ENGLISH_COPY_LOAD_FAILED", error);
    }
  }
  return Object.create(null);
}

function renderItem(item, author, english) {
  const row = element("li");
  const media = element("div");
  media.className = "work-cover";
  media.setAttribute("aria-hidden", "true");
  row.append(media);
  if (item.coverUrl) {
    const cover = element("img");
    cover.alt = "";
    cover.loading = "lazy";
    cover.referrerPolicy = "no-referrer";
    cover.addEventListener("error", () => cover.remove(), { once: true });
    cover.src = item.coverUrl;
    media.append(cover);
  }
  const { title, summary } = displayCopy(item, english);
  row.append(element("h3", title), element("p", `${author.name} · ${author.publisher} · ${item.category}`), element("p", summary));
  const { recommendedMinAge, minAccessAge, contentWarnings, comfortWarnings } = item.rating;
  const rating = [copy.age(recommendedMinAge)];
  if (minAccessAge != null) rating.push(copy.accessAge(minAccessAge));
  if (item.access.loginRequired) rating.push(copy.login);
  row.append(element("p", rating.join(" · ")));
  for (const [[label, names], warnings] of [[choices.content, contentWarnings], [choices.comfort, comfortWarnings]]) {
    if (warnings.length) row.append(element("p", `${label} · ${warnings.map(value => names[value]).join(englishPage ? ", " : "、")}`));
  }
  const link = element("a", `${copy.open} · ${new URL(item.entryUrl).hostname}`);
  link.href = item.entryUrl;
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  const probeLabel = element("p", copy.unchecked);
  probeLabel.dataset.probeKey = itemKey(item);
  row.append(probeLabel, link);
  if (item.sourceUrl) {
    const source = element("a", copy.source);
    source.href = item.sourceUrl;
    source.target = "_blank";
    source.rel = "noopener noreferrer";
    row.append(element("span", " · "), source);
  }
  return row;
}

async function renderProbeStatus(catalog) {
  if (!catalog.catalog.statusUrl) return;
  const report = await readJson(catalog.catalog.statusUrl);
  if (report.schemaVersion !== 1 || report.catalogRevision !== catalog.revision || !Array.isArray(report.results) || report.results.length > 2000) {
    throw new Error("The reachability report does not match the catalog revision");
  }
  const recent = time => {
    const age = Date.now() - Date.parse(time);
    return age >= -60000 && age <= 72 * 60 * 60 * 1000;
  };
  const results = new Map(report.results.filter(row => row?.type === "item").map(row => [`${row.siteId}/${row.itemId}`, row]));
  for (const label of document.querySelectorAll("[data-probe-key]")) {
    const result = results.get(label.dataset.probeKey);
    if (!result || !["reachable", "unreachable"].includes(result.state)) continue;
    if (!recent(report.generatedAt) || !recent(result.checkedAt)) {
      label.textContent = copy.expired;
      continue;
    }
    label.textContent = `${copy[result.state]} · ${new Date(result.checkedAt).toLocaleString(locale)}`;
  }
}

try {
  const catalog = readCatalog(await readBytes(manifestUrl), validate, manifestUrl.href);
  if (catalog.catalog.reportUrl) {
    const report = document.querySelector("#report");
    report.href = catalog.catalog.reportUrl;
    report.hidden = false;
  }
  const english = await getEnglishCopy(catalog.revision);
  const sites = new Map(catalog.sites.map(site => [site.id, site]));
  const cards = catalog.items.map(item => renderItem(item, sites.get(item.siteId), english));
  document.querySelector("#works").replaceChildren(...cards);
  status.textContent = cards.length ? copy.count(cards.length) : copy.empty;
  renderProbeStatus(catalog).catch(error => {
    status.textContent += ` · ${copy.statusError}`;
    console.error("WEBXR_PROBE_STATUS_LOAD_FAILED", error);
  });
} catch (error) {
  status.textContent = copy.error;
  console.error("WEBXR_CATALOG_LOAD_FAILED", error);
}
