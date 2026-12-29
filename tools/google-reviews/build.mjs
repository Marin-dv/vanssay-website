#!/usr/bin/env node
/**
 * Builds the scripts of /google-reviews/framer/ :
 *   assets/google-reviews-2027/app.js            page.tsx, the widgets on the page
 *   assets/google-reviews-2027/editor.js, .css   editor.tsx, the plugin's own editor,
 *                                                framed by the page (google-reviews-editor.html)
 *
 *   node tools/google-reviews/build.mjs            build once
 *   node tools/google-reviews/build.mjs --watch    rebuild on change (serve the site with
 *                                                  tools/instagram-preview/build.mjs --serve)
 *
 * The page runs the REAL widget and editor, straight from products/reviews-framer:
 * rebuild after a plugin release.
 */
import { createRequire } from "node:module";
import { existsSync, readFileSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const SITE = join(HERE, "../..");
const PLUGIN = process.env.REVIEWS_FRAMER_DIR || join(SITE, "../products/reviews-framer/plugin");
// esbuild and Preact are borrowed from Reviews for Webflow's web app.
const TOOLS = join(SITE, "../products/reviews-webflow/web");
if (!existsSync(join(TOOLS, "node_modules/preact"))) throw new Error(`run npm install in ${TOOLS}`);
const esbuild = createRequire(join(TOOLS, "package.json"))("esbuild");

// On the page the widget draws in shadow roots, as on a real Framer site: page.tsx takes
// its CSS as text ("widget.css?text"), and Widget.tsx's own import adds nothing.
const widgetCss = {
  name: "widget-css",
  setup(b) {
    b.onResolve({ filter: /widget\.css(\?text)?$/ }, (a) => ({ path: join(PLUGIN, "src/widget/widget.css"), namespace: a.path.endsWith("?text") ? "css-text" : "css-none" }));
    b.onLoad({ filter: /.*/, namespace: "css-text" }, (a) => ({ contents: readFileSync(a.path, "utf8"), loader: "text", watchFiles: [a.path] }));
    b.onLoad({ filter: /.*/, namespace: "css-none" }, () => ({ contents: "", loader: "js" }));
  },
};

const common = {
  outdir: join(SITE, "assets/google-reviews-2027"),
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
    "react-dom/client": "preact/compat/client",
    "react-dom": "preact/compat",
    react: "preact/compat",
  },
  nodePaths: [join(TOOLS, "node_modules")],
  define: { "process.env.NODE_ENV": '"production"', "import.meta.env": "{}" },
};
const builds = [
  { ...common, entryPoints: { app: join(HERE, "page.tsx") }, plugins: [widgetCss] },
  { ...common, entryPoints: { editor: join(HERE, "editor.tsx") } },
];

if (process.argv.includes("--watch")) {
  for (const o of builds) await (await esbuild.context({ ...o, logLevel: "info" })).watch();
} else {
  await Promise.all(builds.map((o) => esbuild.build(o)));
  for (const f of ["app.js", "editor.js", "editor.css"]) console.log(f, (statSync(join(common.outdir, f)).size / 1024).toFixed(0) + " KB");
}
