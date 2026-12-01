import { cp, mkdir } from "node:fs/promises";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const source = new URL("../site/", import.meta.url);
const template = new URL("../../webxr-directory-template/", import.meta.url);
const requireTemplate = createRequire(new URL("package.json", template));

export async function buildCommunitySite(output, ajv, validate) {
  const { build } = requireTemplate("esbuild");
  const standaloneCode = requireTemplate("ajv/dist/standalone/index.js").default;
  await mkdir(output, { recursive: true });
  await Promise.all([
    ...["index.html", "submit.html", "community.css", "site.css", "hero.webp", "en", "acceptance"].map(name =>
      cp(new URL(name, source), new URL(name, output), { recursive: true })
    ),
    build({
      entryPoints: Object.fromEntries(["catalog", "submit"].map(name => [name, fileURLToPath(new URL(`${name}.mjs`, source))])),
      outdir: fileURLToPath(output),
      outExtension: { ".js": ".mjs" },
      bundle: true,
      format: "esm",
      platform: "browser",
      plugins: [{
        name: "catalog-schema",
        setup(builder) {
          builder.onResolve({ filter: /^catalog-validator$/ }, () => ({ path: "catalog-validator", namespace: "catalog-schema" }));
          builder.onLoad({ filter: /.*/, namespace: "catalog-schema" }, () => ({
            contents: standaloneCode(ajv, validate),
            resolveDir: fileURLToPath(template),
          }));
        },
      }],
    }),
  ]);
}
