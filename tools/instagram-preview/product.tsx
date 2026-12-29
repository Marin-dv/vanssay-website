// @ts-nocheck
/**
 * /instagram: the product page. Real feeds, and the plugin's real editor in a
 * frame (instagram-editor.html). Shares its engine with /instagram-preview.
 * Build: node tools/instagram-preview/build.mjs
 */
import * as React from "react";
import { cur, frames, halt, Live, mark, mid, mouse, press, say, sleep, start, to, wander } from "./stage.tsx";

const line = { style: "line" }, center = { style: "center", followers: false };
const FEEDS = {
  hero: { layout: "rainbow", n: 12, r: 22, header: false, dark: true, info: "logo" },
  // One feed in three designs.
  black: { layout: "mosaic", n: 8, columns: 3, gap: 10, r: 18, header: { style: "headline", title: "On the road" }, dark: true, info: "none" },
  serif: { layout: "profile", n: 6, from: 3, columns: 3, gap: 3, r: 0, ratio: 1, header: { style: "beside" }, font: "Georgia, serif", info: "stats" },
  round: { layout: "grid", n: 6, from: 6, columns: 3, gap: 12, r: 32, ratio: 1, header: center, hover: "lift", info: "logo" },
  // The cover's own feed, at the end of the page.
  last: { layout: "mosaic", n: 8, plain: true, columns: 3, gap: 12, r: 20, header: line, asleep: true },
  sync: { layout: "marquee", n: 12, from: 5, r: 20, header: false, dark: true, hover: "lift", info: "none" },
};

/* ── Nine names, one frame ───────────────────────────────────────────────── */
const LAYOUTS = {
  grid: { n: 9, columns: 3, gap: 10, r: 14, ratio: 0.8, header: line },
  carousel: { n: 9, from: 6, r: 18, header: false },
  mosaic: { n: 8, from: 7, columns: 3, gap: 10, r: 16, header: line },
  marquee: { n: 12, from: 3, r: 20, header: false },
  masonry: { n: 12, shapes: true, columns: 3, gap: 12, r: 8, header: line },
  rainbow: { n: 10, from: 1, r: 16, header: false },
  aperture: { n: 6, from: 4, r: 18, header: false, aperture: 0.8 },
  profile: { n: 6, from: 8, columns: 2, gap: 8, r: 10, ratio: 1, header: { style: "beside" } },
  slider: { n: 8, from: 9, r: 20, ratio: 1, header: false },
};
Object.entries(LAYOUTS).forEach(([layout, cfg]) => { cfg.layout = layout; cfg.info = "none"; });
const names = [...document.querySelectorAll("#names a")];
let pick;
function Picked() {
  const [id, setId] = React.useState("grid");
  React.useEffect(() => {
    pick = setId;
  }, []);
  React.useLayoutEffect(() => { names.forEach((a) => a.toggleAttribute("data-now", a.dataset.l === id)); }, [id]);
  return LAYOUTS[id].columns ? <div className="picked" key={id}><Live cfg={LAYOUTS[id]} /></div> : <Whole key={id} cfg={LAYOUTS[id]} />;
}
/** Layouts that are one piece, arrows and all, are shown whole: scaled down when the frame is too low. */
function Whole({ cfg }) {
  const box = React.useRef(null), [k, setK] = React.useState(1);
  React.useLayoutEffect(() => {
    const read = () => { const b = box.current, h = b?.firstChild.offsetHeight; if (h) setK(Math.min(1, b.clientHeight / h)); };
    const ro = new ResizeObserver(read);
    ro.observe(box.current); ro.observe(box.current.firstChild);
    return () => ro.disconnect();
  }, []);
  return <div className="picked whole" ref={box}><div style={{ transform: `scale(${k})` }}><Live cfg={cfg} /></div></div>;
}
names.forEach((a) => {
  a.addEventListener("pointerenter", (e) => { if (e.isTrusted && mouse) pick?.(a.dataset.l); });
  a.addEventListener("focus", () => pick?.(a.dataset.l));
});
let turn = 0;
const cycle = async (f, s) => {
  const a = names[++turn % names.length];
  if (mouse) await to(() => mid(a, 0.3, 0.62), s);
  pick?.(a.dataset.l);
  await sleep(mouse ? 1500 : 2600, s);
};

/* ── The editor ──────────────────────────────────────────────────────────── */
let win, shield, taken = false;
const inside = (sel) => win.contentDocument?.querySelector(sel);
const spot = (el, fx = 0.5, fy = 0.5) => {
  const o = win.getBoundingClientRect(), k = o.width / win.offsetWidth, r = el.getBoundingClientRect();
  return { x: o.left + scrollX + (r.left + r.width * fx) * k, y: o.top + scrollY + (r.top + r.height * fy) * k };
};
const named = (text) => [...(win.contentDocument?.querySelectorAll("button") || [])].find((b) => b.textContent.trim() === text);
const tap = async (find, s, rest = 1500) => {
  const el = find();
  if (!el) return;
  if (mouse) await to(() => spot(el), s);
  await press(el, s);
  await sleep(rest, s);
};
const tour = async (f, s) => {
  // Once a visitor has used the editor, their settings stay as they are.
  if (taken) { cur.classList.remove("on"); return sleep(1e8, s); }
  while (!inside(".layout-card")) await sleep(200, s);
  for (const l of ["Carousel", "Rainbow", "Mosaic"]) await tap(() => named(l), s);
  if (mouse) {
    await tap(() => named("Centered"), s);
    await tap(() => inside(".builder-stage .vig-tile"), s, 2400);
    await tap(() => inside(".vig-lb-close"), s, 700);
    await tap(() => named("Phone"), s, 1800);
    await tap(() => named("Desktop"), s, 900);
  }
  await tap(() => named("Masonry"), s);
  await tap(() => named("Aperture"), s);
  await tap(() => named("Grid"), s);
  if (mouse) await tap(() => named("Line"), s);
};
/** Until it is clicked, the editor lets the wheel scroll the page and shows its tour. */
function takeOver() {
  taken = true;
  halt();
  shield.hidden = true;
}
function Window() {
  return (
    <React.Fragment>
      <iframe src="/instagram-editor" title="The Instagram Feed editor, on a sample feed" loading="lazy" ref={(el) => { win = el || win; }}
        onLoad={() => { win.contentWindow.addEventListener("focus", takeOver); }} />
      <button type="button" className="shield" tabIndex={-1} ref={(el) => { shield = el || shield; }}
        onClick={(e) => {
          const o = win.getBoundingClientRect(), k = o.width / win.offsetWidth;
          takeOver();
          // The first click counts: it goes to what it was aimed at.
          win.contentDocument?.elementFromPoint((e.clientX - o.left) / k, (e.clientY - o.top) / k)?.click();
        }}><span>Click to use the editor</span></button>
    </React.Fragment>
  );
}
addEventListener("editor-says", (e) => say(e.detail));

start({
  feeds: FEEDS,
  dockFollows: false,
  custom: {
    editor: { render: () => <Window />, script: tour, min: 760 },
    names: { render: () => <Picked />, script: cycle, quiet: true, zone: document.getElementById("layouts") },
    // Three frames share this row: the cursor visits one post in each.
    black: { script: (f, s) => wander(f, [0, 4], s) },
    serif: { script: (f, s) => wander(f, [1, 3], s) },
    round: { script: (f, s) => wander(f, [2, 4], s) },
  },
});

/* ── The dock follows the sections, and the editor locks again off screen ── */
const parts = [...document.querySelectorAll("#dock nav a")].map((a) => document.getElementById(a.hash.slice(1)));
let now;
const where = () => {
  const y = innerHeight * 0.45, at = parts.filter((p) => p.getBoundingClientRect().top < y).pop();
  const id = at && at.getBoundingClientRect().bottom > y * 0.4 ? at.id : null;
  if (id !== now) mark((now = id));
};
addEventListener("scroll", where, { passive: true });
addEventListener("resize", where);
where();
new IntersectionObserver(([e]) => { if (!e.isIntersecting && shield) shield.hidden = false; }).observe(frames.find((f) => f.id === "editor").frame);
