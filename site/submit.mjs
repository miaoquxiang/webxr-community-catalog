import validate from "catalog-validator";
import { publicHttps, validateCatalog } from "../../webxr-directory-template/src/contract.mjs";
import { isListingCopy } from "../src/translations.mjs";
import { choices, submissionText as copy } from "./strings.mjs";

const form = document.querySelector("#submission");
const result = document.querySelector("#form-result");
const downloads = document.querySelector("#downloads");
const downloadUrls = [];

for (const [name, [title, options]] of Object.entries(choices)) {
  const set = document.createElement("fieldset");
  const legend = document.createElement("legend");
  legend.textContent = title;
  set.append(legend);
  for (const [value, caption] of Object.entries(options)) {
    const label = document.createElement("label");
    label.className = "check";
    const input = document.createElement("input");
    Object.assign(input, { type: "checkbox", name, value });
    label.append(input, caption);
    set.append(label);
  }
  document.querySelector("#choices").append(set);
}

function download(file, data) {
  const href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2) + "\n"], { type: "application/json" }));
  downloadUrls.push(href);
  const anchor = document.createElement("a");
  Object.assign(anchor, { href, download: file, textContent: copy.download(file) });
  return anchor;
}

for (const control of form.querySelectorAll('input[type="url"]')) {
  control.addEventListener("input", () => control.setCustomValidity(""));
}

form.addEventListener("submit", event => {
  event.preventDefault();
  for (const href of downloadUrls.splice(0)) URL.revokeObjectURL(href);
  downloads.replaceChildren();
  result.textContent = "";

  const fields = new FormData(form);
  const get = name => (fields.get(name) ?? "").trim();
  const age = name => get(name) === "" ? null : Number(get(name));
  const optional = (...names) => Object.fromEntries(names.filter(name => get(name)).map(name => [name, get(name)]));
  const zh = { title: get("title"), summary: get("summary") };
  const en = { title: get("titleEn"), summary: get("summaryEn") };
  if (!isListingCopy(zh) || !isListingCopy(en)) {
    result.textContent = copy.requiredCopy;
    return;
  }
  for (const name of ["xrModes", "inputs"]) {
    if (!fields.has(name)) {
      result.textContent = copy.choice(choices[name][0]);
      form.querySelector(`input[name="${name}"]`).focus();
      return;
    }
  }
  for (const control of form.querySelectorAll('input[type="url"]')) {
    if (!get(control.name)) continue;
    try {
      publicHttps(get(control.name));
    } catch (error) {
      control.setCustomValidity(copy.https);
      control.reportValidity();
      console.error("WEBXR_SUBMISSION_URL_INVALID", control.name, error);
      return;
    }
  }

  const site = {
    id: `${get("publisherId")}/${get("site")}`,
    name: get("siteName"), publisher: get("publisher"), homeUrl: get("homeUrl"), ...optional("reportUrl"),
  };
  const item = {
    siteId: site.id,
    id: get("id"), version: get("version"), ...zh, category: get("category"),
    entryUrl: get("entryUrl"), ...optional("coverUrl", "sourceUrl"),
    access: { loginRequired: fields.has("login") },
    rating: { recommendedMinAge: age("recommendedAge"), minAccessAge: age("accessAge"), contentWarnings: fields.getAll("content"), comfortWarnings: fields.getAll("comfort") },
    compatibility: { xrModes: fields.getAll("xrModes"), inputs: fields.getAll("inputs") },
  };
  const catalog = {
    schemaVersion: 1, revision: "submission",
    catalog: { id: get("site"), name: site.name },
    sites: [site], items: [item],
  };
  try {
    validateCatalog(catalog, validate);
    downloads.append(download("site.json", site), download(`${item.id}.json`, { ...item, translations: { en } }));
    result.textContent = copy.saved(site.id);
  } catch (error) {
    result.textContent = copy.error;
    console.error("WEBXR_SUBMISSION_INVALID", error);
  }
});
