#!/usr/bin/env node
/**
 * Builds the scripts of /router:
 *   assets/router/app.js            page.ts, the banners and the countdown on the page
 *   assets/router/editor.js, .css   editor.tsx, the plugin itself in its demo mode,
 *                                   framed by the page (router-editor.html)
 *
 *   node tools/router/build.mjs            build once
 *   node tools/router/build.mjs --watch    rebuild on change (serve the site with
 *                                          tools/instagram-preview/build.mjs --serve)
 *
 * Both run the REAL code of products/router/plugin: rebuild after a plugin release.
 * Prices and limits are typed by hand in router.html; their source is the plugin's
 * lib/plans.ts and screens/Plans.tsx. The signpost pictures come from hero.py.
 */
import { createRequire } from "node:module";
import { copyFileSync, existsSync, mkdirSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const SITE = join(HERE, "../..");
const PLUGIN = process.env.ROUTER_PLUGIN_DIR || join(SITE, "../products/router/plugin");
const OUT = join(SITE, "assets/router");
// esbuild and Preact are borrowed from Reviews for Webflow's web app, as for /google-reviews/framer/.
const TOOLS = join(SITE, "../products/reviews-webflow/web");
for (const [dir, need] of [[TOOLS, "node_modules/preact"], [PLUGIN, "node_modules/country-flag-icons"]])
  if (!existsSync(join(dir, need))) throw new Error(`run npm install in ${dir}`);
const esbuild = createRequire(join(TOOLS, "package.json"))("esbuild");

mkdirSync(OUT, { recursive: true });
copyFileSync(join(PLUGIN, "node_modules/@fontsource-variable/inter-tight/files/inter-tight-latin-wght-normal.woff2"), join(OUT, "inter-tight.woff2"));

const options = {
  entryPoints: { app: join(HERE, "page.ts"), editor: join(HERE, "editor.tsx") },
  outdir: OUT,
  bundle: true,
  minify: true,
  format: "iife",
  target: "es2020",
  jsx: "automatic",
  jsxImportSource: "preact",
  legalComments: "none",
  charset: "utf8",
  alias: {
    "@plugin": join(PLUGIN, "src"),
    "framer-plugin": join(HERE, "editor-host.ts"),
    "react-dom/client": "preact/compat/client",
    "react-dom": "preact/compat",
    react: "preact/compat",
  },
  nodePaths: [join(TOOLS, "node_modules"), join(PLUGIN, "node_modules")],
  // The demo never calls a server. These addresses only satisfy the plugin's config check.
  define: { "process.env.NODE_ENV": '"production"', "import.meta.env": '{"VITE_API_BASE_URL":"https://demo.invalid","VITE_AUTH_BASE_URL":"https://demo.invalid"}' },
};

if (process.argv.includes("--watch")) {
  await (await esbuild.context({ ...options, logLevel: "info" })).watch();
} else {
  await esbuild.build(options);
  for (const f of ["app.js", "editor.js", "editor.css"]) console.log(f, (statSync(join(OUT, f)).size / 1024).toFixed(0) + " KB");
}
