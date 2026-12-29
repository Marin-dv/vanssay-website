// @ts-nocheck
/**
 * /instagram-preview: every layout of the Instagram Feed plugin, running.
 * Build: node tools/instagram-preview/build.mjs
 */
import { start } from "./stage.tsx";

/* ── The nine feeds, each set up the way the plugin lets you ─────────────── */
const line = { style: "line" }, center = { style: "center", followers: false };
const FEEDS = {
  hero: { layout: "mosaic", n: 8, plain: true, columns: 3, gap: 12, r: 20, header: line, asleep: true },
  grid: { layout: "grid", n: 12, from: 2, columns: 6, gap: 12, r: 14, ratio: 0.8, header: line, info: "stats" },
  carousel: { layout: "carousel", n: 9, from: 6, r: 18, header: center, dark: true, info: "stats" },
  mosaic: { layout: "mosaic", n: 8, from: 7, columns: 6, gap: 10, r: 16, header: { style: "tile" }, dark: true, hover: "focus", info: "none" },
  marquee: { layout: "marquee", n: 12, from: 3, r: 20, header: { style: "headline", title: "Fresh from Instagram" }, dark: true, hover: "lift", info: "none" },
  masonry: { layout: "masonry", n: 12, shapes: true, columns: 6, gap: 14, r: 6, header: { style: "headline", title: "On the road", button: "See more" }, hover: "lift", info: "none" },
  rainbow: { layout: "rainbow", n: 10, from: 1, r: 16, header: center, dark: true, info: "logo" },
  aperture: { layout: "aperture", n: 6, from: 4, r: 18, header: line, aperture: 0.8, captions: true },
  profile: { layout: "profile", n: 8, from: 8, columns: 4, gap: 8, r: 10, ratio: 1, header: { style: "beside" }, info: "logo" },
  slider: { layout: "slider", n: 8, from: 9, r: 20, ratio: 1, header: line, dark: true },
};

start({ feeds: FEEDS });
