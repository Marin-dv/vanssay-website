#!/usr/bin/env node
/**
 * Builds assets/instagram-preview/app.js, the script of /instagram-preview.
 *
 *   node tools/instagram-preview/build.mjs            build once
 *   node tools/instagram-preview/build.mjs --serve    build, watch and serve the
 *                                                     whole site on :4180
 *
 * The page runs the REAL widget: the components and stylesheet come straight
 * from the Instagram Feed product, so rebuild after a widget release.
 */
import { createRequire } from "node:module";
import { createServer } from "node:http";
import { existsSync, readFileSync, statSync } from "node:fs";
import { dirname, extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const SITE = join(HERE, "../..");
const PRODUCT = process.env.INSTAGRAM_FEED_DIR || join(SITE, "../products/instagram-feed-rework");
// esbuild and Preact are borrowed from the product's Webflow app.
const need = createRequire(join(PRODUCT, "webflow/package.json"));
const esbuild = need("esbuild");

const options = {
  entryPoints: [join(HERE, "page.tsx")],
  outfile: join(SITE, "assets/instagram-preview/app.js"),
  bundle: true,
  minify: true,
  format: "iife",
  target: "es2020",
  jsx: "transform",
  legalComments: "none",
  charset: "utf8",
  alias: {
    "@widget": join(PRODUCT, "shared/src/lib"),
    "react-dom/client": "preact/compat/client",
    "react-dom": "preact/compat",
    react: "preact/compat",
  },
  nodePaths: [join(PRODUCT, "webflow/node_modules")],
  define: { "process.env.NODE_ENV": '"production"' },
};

if (!process.argv.includes("--serve")) {
  await esbuild.build(options);
  console.log(`app.js ${(statSync(options.outfile).size / 1024).toFixed(0)} KB`);
} else {
  const ctx = await esbuild.context(options);
  await ctx.watch();
  const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".webp": "image/webp", ".png": "image/png", ".jpg": "image/jpeg", ".svg": "image/svg+xml", ".ico": "image/x-icon", ".mp4": "video/mp4", ".woff2": "font/woff2", ".json": "application/json" };
  createServer((req, res) => {
    // Same addresses as GitHub Pages: /page serves page.html, /dir/ its index.
    const path = normalize(decodeURIComponent(new URL(req.url, "http://x").pathname)).replace(/^([\\/]|\.\.)+/, "");
    const file = [path, path + ".html", join(path, "index.html")].map((p) => join(SITE, p)).find((p) => existsSync(p) && statSync(p).isFile());
    res.writeHead(file ? 200 : 404, { "content-type": types[extname(file || "")] || "application/octet-stream", "cache-control": /\.(webp|png|jpg|mp4|woff2)$/.test(file || "") ? "max-age=600" : "no-store" });
    res.end(file ? readFileSync(file) : "Not found");
  }).listen(4180, () => console.log("http://localhost:4180/instagram-preview"));
}
