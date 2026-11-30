import { lookup } from "node:dns/promises";
import { request } from "node:https";
import ipaddr from "ipaddr.js";

const publicV6 = ipaddr.parse("2000::");
const documentationV6 = ipaddr.parse("3fff::");
const deadlineMs = 10000;

export function isPublicAddress(address) {
  if (!ipaddr.isValid(address)) return false;
  const ip = ipaddr.process(address);
  if (ip.range() !== "unicast") return false;
  return ip.kind() === "ipv4" || (ip.match(publicV6, 3) && !ip.match(documentationV6, 20));
}

class ProbeError extends Error {
  constructor(reason, message) {
    super(message);
    this.reason = reason;
  }
}

async function lookupPublic(hostname, signal) {
  let onAbort;
  const abort = new Promise((_, reject) => {
    onAbort = () => reject(new ProbeError("timeout", "DNS 超时"));
    signal.addEventListener("abort", onAbort, { once: true });
  });
  try {
    signal.throwIfAborted();
    const addresses = await Promise.race([lookup(hostname, { all: true }), abort]);
    if (!addresses.length || addresses.some(({ address }) => !isPublicAddress(address))) {
      throw new ProbeError("dns", "DNS 包含非公网地址");
    }
    return addresses[0];
  } catch (error) {
    if (signal.aborted) throw new ProbeError("timeout", "DNS 超时");
    throw error instanceof ProbeError ? error : new ProbeError("dns", error.code ?? "DNS 查询失败");
  } finally {
    signal.removeEventListener("abort", onAbort);
  }
}

function getHeaders(url, endpoint, signal) {
  return new Promise((resolve, reject) => {
    const req = request(url, {
      signal,
      agent: false,
      family: endpoint.family,
      lookup: (_host, options, done) => options.all ? done(null, [endpoint]) : done(null, endpoint.address, endpoint.family),
      headers: { Accept: "*/*", "User-Agent": "WebXR-Community-Catalog/1" },
    }, res => {
      resolve({ status: res.statusCode, location: res.headers.location, contentType: res.headers["content-type"] });
      res.destroy();
    });
    req.on("error", error => reject(new ProbeError(
      signal.aborted ? "timeout" : /TLS|CERT|SELF_SIGNED/u.test(error.code ?? "") ? "tls" : "connection",
      error.code ?? "HTTPS 连接失败",
    )));
    req.end();
  });
}

export async function probe(urlString, publicHttps, expectedType = /^(?:text\/html|application\/xhtml\+xml)$/iu) {
  const signal = AbortSignal.timeout(deadlineMs);
  let finalOrigin;
  try {
    let url = publicHttps(urlString);
    for (let redirects = 0; ; redirects++) {
      finalOrigin = url.origin;
      const endpoint = await lookupPublic(url.hostname, signal);
      const result = await getHeaders(url, endpoint, signal);
      if ([301, 302, 303, 307, 308].includes(result.status)) {
        try {
          if (!result.location || redirects === 3) throw new Error("跳转超限或缺少目标");
          url = publicHttps(new URL(result.location, url).href);
        } catch {
          throw new ProbeError("redirect-policy", "跳转目标或跳转次数不符合公开 HTTPS 规则");
        }
        continue;
      }
      if (result.status !== 200) throw new ProbeError("http-status", `HTTP ${result.status}`);
      if (!expectedType.test(result.contentType?.split(";")[0].trim() ?? "")) {
        throw new ProbeError("invalid-content", "响应内容类型不符合预期");
      }
      return { state: "reachable", reason: null, finalOrigin };
    }
  } catch (error) {
    if (!(error instanceof ProbeError)) throw error;
    return { state: "unreachable", reason: error.reason, ...(finalOrigin && { finalOrigin }), detail: error.message };
  }
}

export async function probeCatalog(catalog, publicHttps, selected) {
  const targets = [
    ...catalog.sites.map(site => ({ type: "site", siteId: site.id, key: `site:${site.id}`, url: site.homeUrl })),
    ...catalog.items.map(item => ({
      type: "item", siteId: item.siteId, itemId: item.id, key: `item:${item.siteId}/${item.id}`,
      url: item.entryUrl, cover: item.coverUrl,
    })),
  ].filter(target => !selected || selected.has(target.key));
  const startedAt = Date.now();
  const results = Array(targets.length);
  let next = 0;
  await Promise.all(Array.from({ length: Math.min(6, targets.length) }, async () => {
    while (next < targets.length) {
      const index = next++;
      const { key, url, cover, ...identity } = targets[index];
      if (Date.now() - startedAt >= 8 * 60 * 1000) {
        results[index] = { ...identity, checkedAt: null, state: "unchecked", reason: "budget" };
        continue;
      }
      const { detail, ...entry } = await probe(url, publicHttps);
      results[index] = { ...identity, checkedAt: new Date().toISOString(), ...entry };
      if (detail) console.error(`WEBXR_PROBE_FAILED ${key} ${entry.reason} ${detail}`);
      if (selected && cover) {
        const image = await probe(cover, publicHttps, /^image\/(?:png|jpeg|webp|avif|gif)$/iu);
        if (image.state !== "reachable") {
          console.error(`WEBXR_PROBE_COVER_FAILED ${key} ${image.reason} ${image.detail}`);
          results[index] = { ...results[index], state: image.state, reason: image.reason };
        }
      }
    }
  }));
  return {
    schemaVersion: 1, catalogRevision: catalog.revision, generatedAt: new Date().toISOString(),
    probeNetwork: process.env.GITHUB_ACTIONS === "true" ? "github-hosted-runner" : "local",
    results,
  };
}
