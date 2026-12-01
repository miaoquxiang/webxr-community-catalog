export const itemKey = item => `${item.siteId}/${item.id}`;

function hasOnlyKeys(value, expected) {
  return value !== null && typeof value === "object" && !Array.isArray(value) &&
    Object.keys(value).length === expected.length && expected.every(key => Object.hasOwn(value, key));
}

const hasText = (value, max) => typeof value === "string" && value.trim().length > 0 && [...value].length <= max;

export function isListingCopy(value) {
  return hasOnlyKeys(value, ["title", "summary"]) && hasText(value.title, 100) && hasText(value.summary, 500);
}

export function readSubmissionTranslation(translations, path) {
  if (!hasOnlyKeys(translations, ["en"]) || !isListingCopy(translations.en)) {
    throw new Error(`无效的 translations.en.title 或 translations.en.summary，长度上限为 100 和 500 字符 ${path}`);
  }
  return translations.en;
}

export function requireNewTranslations(before, after, english) {
  const existing = new Set(before.items.map(itemKey));
  for (const item of after.items) {
    const key = itemKey(item);
    if (existing.has(key)) continue;
    if (!hasText(item.title, 100) || !hasText(item.summary, 500) || !Object.hasOwn(english, key)) {
      throw new Error(`新作品需要中文 title、summary 和英文 translations.en.title、translations.en.summary ${key}`);
    }
  }
}

export function readEnglishCopy(document, revision) {
  if (document?.schemaVersion !== 1 || document.catalogRevision !== revision ||
      document.items == null || typeof document.items !== "object" || Array.isArray(document.items)) {
    throw new Error("The English listing data does not match the catalog revision");
  }
  return document.items;
}

export function displayCopy(item, english) {
  const key = itemKey(item);
  const translated = Object.hasOwn(english, key) && english[key];
  return isListingCopy(translated) ? translated : item;
}
