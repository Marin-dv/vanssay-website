#!/usr/bin/env node
/**
 * Builds the scripts of the two Instagram Feed pages:
 *   /instagram-preview   assets/instagram-preview/app.js   (page.tsx)
 *   /instagram           assets/instagram/app.js           (product.tsx)
 *                        assets/instagram/editor.js, .css  (editor.tsx, the
 *                        plugin's own editor, framed by the page)
 *
 *   node tools/instagram-preview/build.mjs            build once
 *   node tools/instagram-preview/build.mjs --serve    build, watch and serve the
 *                                                     whole site on :4180
 *
 * The pages run the REAL widget and editor: they come straight from the
 * Instagram Feed product, so rebuild after a plugin release.
 */
import { createRequire } from "node:module";
import { createServer } from "node:http";
import { copyFileSync, existsSync, mkdirSync, readFileSync, statSync } from "node:fs";
import { dirname, extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const SITE = join(HERE, "../..");
const PRODUCT = process.env.INSTAGRAM_FEED_DIR || join(SITE, "../products/instagram-feed-rework");
// esbuild and Preact are borrowed from the product's Webflow app.
const need = createRequire(join(PRODUCT, "webflow/package.json"));
const esbuild = need("esbuild");

// The editor talks to Framer and to the plugin's server: both are played by editor-host.ts.
const host = {
  name: "editor-host",
  setup(b) {
    b.onResolve({ filter: /^@framer\/plugin$|\/lib\/api$/ }, () => ({ path: join(HERE, "editor-host.ts") }));
  },
};
mkdirSync(join(SITE, "assets/instagram"), { recursive: true });
copyFileSync(join(PRODUCT, "framer/node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2"), join(SITE, "assets/instagram/inter.woff2"));

const options = {
  entryPoints: {
    "instagram-preview/app": join(HERE, "page.tsx"),
    "instagram/app": join(HERE, "product.tsx"),
    "instagram/editor": join(HERE, "editor.tsx"),
  },
  outdir: join(SITE, "assets"),
  plugins: [host],
  bundle: true,
  minify: true,
  format: "iife",
  target: "es2020",
  jsx: "transform",
  jsxFactory: "React.createElement",
  jsxFragment: "React.Fragment",
  legalComments: "none",
  charset: "utf8",
  alias: {
    "@widget": join(PRODUCT, "shared/src/lib"),
    "@plugin": join(PRODUCT, "framer/src"),
    "react-dom/client": "preact/compat/client",
    "react-dom": "preact/compat",
    react: "preact/compat",
  },
  nodePaths: [join(PRODUCT, "webflow/node_modules")],
  define: { "process.env.NODE_ENV": '"production"', "import.meta.env": "{}" },
};

if (!process.argv.includes("--serve")) {
  await esbuild.build(options);
  for (const f of ["instagram-preview/app.js", "instagram/app.js", "instagram/editor.js", "instagram/editor.css"]) console.log(f, (statSync(join(SITE, "assets", f)).size / 1024).toFixed(0) + " KB");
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
