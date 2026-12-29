// @ts-nocheck
/**
 * What /instagram-preview and /instagram share: the real widget (@widget = the
 * product's shared/src/lib) on a sample profile, the cover's moving gradient,
 * Framer's blue selection frame, which can be dragged to resize a feed, and a
 * "Visitor" cursor that uses the feed on screen until the real visitor does.
 */
import * as React from "react";
import { createRoot } from "react-dom/client";
import { Feed, Lightbox, LookCtx, OpenCtx } from "@widget/widgetComponents.tsx";
import { WIDGET_CSS } from "@widget/widgetCss.ts";
import { PROFILE, postsOf } from "./sample.ts";

const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
export const mouse = matchMedia("(hover: hover) and (pointer: fine)").matches;

const FONT = { fontFamily: "Outfit, sans-serif" };

export function Live({ cfg }) {
  const root = React.useRef(null);
  const [width, setWidth] = React.useState(0);
  const [open, setOpen] = React.useState(-1);
  const posts = React.useMemo(() => postsOf(cfg), [cfg]);
  React.useLayoutEffect(() => {
    const read = () => setWidth(root.current?.clientWidth || 0);
    read();
    const ro = new ResizeObserver(read);
    ro.observe(root.current);
    return () => ro.disconnect();
  }, []);
  const openPost = React.useCallback((p) => setOpen(posts.findIndex((x) => x.id === p.id)), [posts]);
  const close = React.useCallback(() => setOpen(-1), []);
  const look = React.useMemo(() => ({ hoverInfo: cfg.info || "stats", hoverVideo: false, clickable: true, still: false, font: cfg.font ? { fontFamily: cfg.font } : FONT }), [cfg]);
  const w = width || 720;
  return (
    <OpenCtx.Provider value={openPost}>
      <LookCtx.Provider value={look}>
        <div className="vig" ref={root} data-theme={cfg.dark ? "dark" : undefined} data-hover={cfg.hover}
          data-narrow={w < 420 ? "1" : "0"} data-static="0"
          style={{ "--vk": Math.max(0.42, Math.min(1, w / 720)), "--vmax": "2400px", minWidth: 0, maxWidth: "100%", ...(cfg.font ? { fontFamily: cfg.font, "--tf": cfg.font, "--tw": 400 } : {}) }}>
          <Feed layout={cfg.layout} showHeader={cfg.header !== false} measured={width > 0} posts={posts} profile={PROFILE} width={w}
            header={{ title: "", button: "Follow", followers: true, ...cfg.header }}
            columns={cfg.columns} gap={cfg.gap ?? 10} cornerRadius={cfg.r} tileRatio={cfg.ratio || 0.8}
            apertureRatio={cfg.aperture} showCaptions={Boolean(cfg.captions)} />
          {open >= 0 ? <Lightbox posts={posts} profile={PROFILE} index={open} theme="light" onClose={close} /> : null}
        </div>
      </LookCtx.Provider>
    </OpenCtx.Provider>
  );
}

const css = document.createElement("style");
// The demo cursor cannot trigger :hover, so a class does the same job.
css.textContent = WIDGET_CSS.replace(/:hover/g, ":is(:hover,.hov)");
document.head.prepend(css);

/* ── Frames: a feed in Framer's selection, resizable by its handles ──────── */
export const frames = [];
/** `custom[id]` = { render, script, zone, min } for a frame that holds something else than one feed. */
const mount = (feeds, custom) => document.querySelectorAll("[data-feed]").forEach((area) => {
  const id = area.dataset.feed, cfg = feeds[id], own = custom[id] || {};
  area.innerHTML = `<div class="frame"><div class="card"></div><div class="sel" aria-hidden="true"><i data-h="l"></i><i data-h="r"></i><i data-h="l"></i><i data-h="r"></i><b></b></div></div>`;
  const frame = area.firstChild;
  createRoot(frame.firstChild).render(own.render ? own.render() : <Live cfg={cfg} />);
  if (cfg?.asleep) return;
  const f = { id, area, frame, sel: frame.lastChild, label: frame.querySelector(".sel b"), corner: frame.querySelectorAll(".sel i")[1],
    script: own.script || SCRIPTS[cfg.layout], quiet: own.quiet ?? QUIET.has(cfg?.layout), zone: own.zone || frame, min: own.min || 300 };
  frames.push(f);
  frame.querySelectorAll(".sel i").forEach((h) => h.addEventListener("pointerdown", (e) => grab(f, h.dataset.h, e)));
});

/** Holds the page still while a feed changes width: same height, feed cut off below. */
function hold(f) {
  if (f.held) return;
  f.held = true;
  const h = f.frame.offsetHeight;
  f.area.style.minHeight = f.frame.style.maxHeight = h + "px";
  f.frame.classList.remove("back");
  f.frame.classList.add("sizing");
}
function size(f, width, left = 0) {
  f.frame.style.width = width + "px";
  f.frame.style.marginLeft = left + "px";
  f.label.textContent = Math.round(width) + " px";
}
function release(f) {
  if (!f.held) return;
  f.held = false;
  f.frame.classList.remove("sizing");
  f.frame.classList.add("back");
  size(f, f.area.clientWidth);
  setTimeout(() => {
    if (f.held) return;
    f.frame.classList.remove("back");
    for (const p of ["width", "margin-left", "max-height"]) f.frame.style.removeProperty(p);
    f.area.style.minHeight = "";
  }, 520);
}
function grab(f, side, e) {
  if (e.button) return;
  e.preventDefault();
  const h = e.currentTarget, x0 = e.clientX, w0 = f.frame.offsetWidth, l0 = parseFloat(f.frame.style.marginLeft) || 0;
  hold(f);
  h.setPointerCapture(e.pointerId);
  document.documentElement.classList.add("resizing");
  const move = (ev) => {
    const full = f.area.clientWidth, dx = ev.clientX - x0, min = f.min;
    if (side === "r") size(f, Math.max(min, Math.min(full - l0, w0 + dx)), l0);
    else { const left = Math.max(0, Math.min(l0 + w0 - min, l0 + dx)); size(f, l0 + w0 - left, left); }
  };
  const up = () => {
    h.removeEventListener("pointermove", move);
    document.documentElement.classList.remove("resizing");
    if (f.frame.offsetWidth > f.area.clientWidth - 24) release(f);
  };
  h.addEventListener("pointermove", move);
  h.addEventListener("pointerup", up, { once: true });
  h.addEventListener("pointercancel", up, { once: true });
}
addEventListener("resize", () => frames.forEach((f) => release(f)));

/* ── The Visitor cursor ──────────────────────────────────────────────────── */
export const cur = document.getElementById("visitor");
if (!mouse) cur.classList.add("touch");
let at = { x: 0, y: 0 }, lit = [], root = null;
const put = (p) => { at = p; cur.style.transform = `translate(${p.x}px,${p.y}px)`; };
export const mid = (el, fx = 0.5, fy = 0.5) => { const r = el.getBoundingClientRect(); return { x: r.left + scrollX + r.width * fx, y: r.top + scrollY + r.height * fy }; };
const unlight = () => { lit.forEach((e) => e.classList.remove("hov")); lit = []; };
/** Lights up what the cursor is on, the way a real pointer would. */
function light() {
  if (!mouse || !root) return;
  const x = at.x - scrollX, y = at.y - scrollY;
  const inside = (e) => { const r = e.getBoundingClientRect(); return x > r.left && x < r.right && y > r.top && y < r.bottom; };
  const chain = [];
  // Aperture's slices overlap (each is a full photo, clipped): the nearest middle is the one that shows.
  const off = (t) => { const r = t.getBoundingClientRect(); return Math.abs(r.left + r.width / 2 - x) + Math.abs(r.top + r.height / 2 - y); };
  const slices = [...root.querySelectorAll(".vig-fold-s")].filter(inside).sort((a, b) => off(a) - off(b));
  let e = slices[0] || [...root.querySelectorAll(".vig-arrow,.vig-tile")].find((t) => inside(t) && !t.closest("[data-out]"));
  for (; e && !e.classList.contains("vig"); e = e.parentElement) chain.push(e);
  if (chain[0] === lit[0]) return;
  unlight();
  lit = chain;
  lit.forEach((t) => t.classList.add("hov"));
}
class Stop extends Error {}
const check = (s) => { if (s.aborted) throw new Stop(); };
export const sleep = (ms, s) => new Promise((ok, no) => {
  const t = setTimeout(ok, ms);
  s?.addEventListener("abort", () => { clearTimeout(t); no(new Stop()); }, { once: true });
});
/** Calls `draw` with 0..1 on every frame for `ms`. */
const tween = (ms, s, draw) => new Promise((ok, no) => {
  const t0 = performance.now();
  const step = (t) => {
    if (s.aborted) return no(new Stop());
    const k = Math.min(1, Math.max(0, (t - t0) / ms));
    draw(k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2);
    k < 1 ? requestAnimationFrame(step) : ok();
  };
  requestAnimationFrame(step);
});
export async function to(target, s) {
  const from = at, end = typeof target === "function" ? target : () => target;
  const first = end(), dist = Math.hypot(first.x - from.x, first.y - from.y), bow = Math.min(46, dist * 0.09);
  await tween(Math.max(380, Math.min(1150, 260 + dist * 1.15)), s, (k) => {
    const p = end(), b = Math.sin(Math.PI * k) * bow;
    put({ x: from.x + (p.x - from.x) * k, y: from.y + (p.y - from.y) * k - b });
    light();
  });
}
export async function press(el, s) {
  cur.classList.add("down");
  await sleep(110, s);
  el.click();
  await sleep(120, s);
  cur.classList.remove("down");
}
const fire = (el, type, buttons) => el.dispatchEvent(new PointerEvent(type, { bubbles: true, pointerId: 77, pointerType: "mouse", isPrimary: true, button: 0, buttons, clientX: at.x - scrollX, clientY: at.y - scrollY }));
/** Drags the strip of a Carousel or Rainbow by `dx`. */
async function swipe(stage, dx, s) {
  const from = at;
  cur.classList.add("down");
  fire(stage, "pointerdown", 1);
  try {
    await sleep(90, s);
    await tween(560, s, (k) => { put({ x: from.x + dx * k, y: from.y }); fire(stage, "pointermove", 1); });
  } finally {
    fire(stage, "pointerup", 0);
    cur.classList.remove("down");
  }
}

const q = (f, sel) => f.frame.querySelector(sel);
const all = (f, sel) => [...f.frame.querySelectorAll(sel)];
const click = async (f, sel, s, rest = 1000) => { const el = q(f, sel); if (!el) return; await to(() => mid(el), s); await press(el, s); await sleep(rest, s); };
export const wander = async (f, picks, s) => {
  if (!mouse) return sleep(2000, s);
  const tiles = all(f, ".vig-tile:not(.vig-ht)");
  for (const i of picks) { if (!tiles[i]) continue; await to(() => mid(tiles[i], 0.55, 0.6), s); await sleep(780, s); }
};
const swipeBy = async (f, k, s) => {
  const stage = q(f, ".vig-reel-stage");
  await to(() => mid(stage, k < 0 ? 0.56 : 0.44, 0.55), s);
  await swipe(stage, k * Math.min(230, stage.clientWidth * 0.42), s);
  await sleep(1000, s);
};
/** Layouts the cursor only points at: on a touch screen it stays away. */
const QUIET = new Set(["grid", "mosaic", "marquee", "masonry", "profile"]);
const SCRIPTS = {
  grid: async (f, s) => {
    await wander(f, [2, 8], s);
    const full = f.area.clientWidth;
    if (!mouse || full < 700) return;
    await to(() => mid(f.corner, 0.6, 0.6), s);
    cur.classList.add("down");
    await sleep(160, s);
    hold(f);
    let w = full;
    for (const next of [Math.min(700, full * 0.62), 390, full]) {
      const a = w;
      await tween(next === full ? 1200 : 1000, s, (k) => { size(f, a + (next - a) * k); put(mid(f.corner, 0.6, 0.6)); });
      w = next;
      await sleep(next === full ? 150 : 1000, s);
    }
    cur.classList.remove("down");
    release(f);
    await sleep(900, s);
  },
  carousel: async (f, s) => { await click(f, ".vig-arrow.n", s, 850); await click(f, ".vig-arrow.n", s); await swipeBy(f, -1, s); await swipeBy(f, 1, s); },
  mosaic: (f, s) => wander(f, [0, 3, 5, 6, 2], s),
  marquee: async (f, s) => {
    if (!mouse) return sleep(4000, s);
    const strip = q(f, ".vig-marquee");
    await to(() => mid(strip, 0.62, 0.55), s); await sleep(1700, s);
    await to(() => mid(strip, 0.5, 1.12), s); await sleep(2600, s);
  },
  masonry: (f, s) => wander(f, [1, 8, 4, 11, 6], s),
  rainbow: async (f, s) => { await swipeBy(f, -1, s); await swipeBy(f, -1, s); await click(f, ".vig-arrow.p", s, 850); await click(f, ".vig-arrow.p", s); },
  aperture: async (f, s) => { for (const i of [2, 4, 1, 5, 0]) await click(f, `.vig-fold-s:nth-child(${i + 1})`, s, 1150); },
  profile: (f, s) => wander(f, [1, 5, 7], s),
  slider: async (f, s) => { await click(f, ".vig-arrow:last-child", s, 900); await click(f, ".vig-arrow:last-child", s, 900); await click(f, ".vig-dot:nth-child(6)", s); },
};

/* ── Which feed is on screen, and what the cursor does there ─────────────── */
const dock = document.getElementById("dock"), links = Object.fromEntries([...dock.querySelectorAll("a[href^='#']")].map((a) => [a.hash.slice(1), a]));
const pill = dock.querySelector(".pill");
let group = [], job = null, paused = still, away = null, shown = null, follow = true;

/** Highlights a link of the dock. */
export function mark(id) {
  Object.entries(links).forEach(([k, a]) => (k === id ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current")));
  const a = links[id];
  pill.style.opacity = a ? "1" : "0";
  if (!a) return;
  pill.style.width = a.offsetWidth + "px";
  pill.style.transform = `translateX(${a.offsetLeft}px)`;
  a.parentElement.scrollTo({ left: a.offsetLeft - a.parentElement.clientWidth / 2 + a.offsetWidth / 2, behavior: "smooth" });
}

function select(f) {
  if (shown === f) return;
  shown = f;
  frames.forEach((x) => x.frame.toggleAttribute("data-on", x === f));
  if (follow) mark(f?.id);
}
export function halt() {
  job?.abort();
  job = null;
  cur.classList.remove("on", "down");
  unlight();
}
async function play(feeds) {
  halt();
  if (!feeds.length) return;
  const s = (job = new AbortController()).signal;
  let f = null;
  try {
    for (let i = 0; ; i++) {
      f = feeds[i % feeds.length];
      select(f);
      if (paused) return;
      await sleep(i ? 500 : 650, s);
      while (document.querySelector(".vig-lb-back")) await sleep(400, s);
      root = f.frame;
      if (!cur.classList.contains("on")) { put(mid(f.frame, 0.72, 0.94)); cur.classList.add("on"); }
      if (!mouse && f.quiet) cur.classList.remove("on");
      await f.script(f, s);
      check(s);
    }
  } catch (e) {
    if (!(e instanceof Stop)) throw e;
    if (f?.held && !document.documentElement.classList.contains("resizing")) release(f);
  }
}
function look() {
  const y = innerHeight * 0.47;
  let best = null, near = innerHeight * 0.3;
  const tops = frames.map((f) => f.area.getBoundingClientRect());
  tops.forEach((r, i) => { const d = y < r.top ? r.top - y : y > r.bottom ? y - r.bottom : 0; if (d < near) { near = d; best = i; } });
  const next = best === null ? [] : frames.filter((_, i) => Math.abs(tops[i].top - tops[best].top) < 90);
  if (next.length === group.length && next.every((f, i) => f === group[i])) return;
  group = next;
  clearTimeout(away);
  if (!group.length) { halt(); select(null); } else play(group);
}
let queued = false;
const later = () => { if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; look(); }); } };
addEventListener("scroll", later, { passive: true });
addEventListener("resize", later);
const listen = () => frames.forEach((f) => {
  // A real visitor on the feed: the demo steps aside.
  f.zone.addEventListener("pointerenter", (e) => { if (!e.isTrusted) return; clearTimeout(away); halt(); select(f); });
  f.zone.addEventListener("focusin", (e) => { if (e.target.matches(":focus-visible")) { clearTimeout(away); halt(); select(f); } });
  f.zone.addEventListener("pointerleave", (e) => {
    if (!e.isTrusted || !mouse) return;
    clearTimeout(away);
    away = setTimeout(() => { if (group.includes(f)) play(group); }, 2600);
  });
});
document.querySelectorAll(".feed").forEach((el) => new IntersectionObserver((r, o) => r.forEach((x) => { if (x.isIntersecting) { el.classList.add("in"); o.disconnect(); } }), { threshold: 0.12 }).observe(el));

/* ── Pause everything that moves by itself ───────────────────────────────── */
const button = document.getElementById("pause");
const setPaused = (v) => {
  paused = v;
  document.documentElement.classList.toggle("paused", v);
  button.setAttribute("aria-label", v ? "Play the demo" : "Pause the demo");
  button.setAttribute("aria-pressed", String(v));
};
button.addEventListener("click", () => { setPaused(!paused); paused ? halt() : play(group); });
setPaused(paused);

/* ── Links inside the sample feed go nowhere real ────────────────────────── */
const toast = document.getElementById("toast");
let gone;
export function say(text) {
  toast.textContent = text;
  toast.classList.add("on");
  clearTimeout(gone);
  gone = setTimeout(() => toast.classList.remove("on"), 3200);
}
document.addEventListener("click", (e) => {
  const a = e.target.closest?.(".vig a[href*='instagram.com'], .vig-lb a[href*='instagram.com']");
  if (!a) return;
  e.preventDefault();
  say("Sample feed. On your site, this opens your Instagram.");
}, true);

/* ── The cover's gradient: each corner walks round Instagram's colours ───── */
(function backdrop() {
  const canvas = document.getElementById("sky"), gl = canvas.getContext("webgl", { antialias: false, alpha: false, powerPreference: "low-power" });
  if (!gl) return;
  const FRAG = `precision highp float;uniform vec2 r;uniform float t;uniform float k;
vec3 c(float i){if(i<.5)return vec3(255.,106.,61.);if(i<1.5)return vec3(240.,48.,102.);if(i<2.5)return vec3(208.,38.,150.);if(i<3.5)return vec3(140.,52.,205.);if(i<4.5)return vec3(92.,80.,225.);if(i<5.5)return vec3(140.,52.,205.);if(i<6.5)return vec3(208.,38.,150.);return vec3(240.,48.,102.);}
vec3 p(float x){x=mod(x,8.);float i=floor(x);return mix(c(i),c(mod(i+1.,8.)),x-i);}
void main(){vec2 u=vec2(gl_FragCoord.x/r.x,1.-gl_FragCoord.y/r.y);vec3 n=vec3(0.);float d=0.;
for(int j=0;j<4;j++){float f=float(j);vec2 q=j==0?vec2(0.,1.):j==1?vec2(0.,0.):j==2?vec2(1.,1.):vec2(1.,0.);float s=j==0?0.:j==1?1.4:j==2?2.3:3.7;
float a=6.28318*(t+f/4.);q+=.12*vec2(cos(a),sin(a));vec2 e=u-q;float w=exp(-dot(e,e)/.32);n+=w*p(s+t*8.);d+=w;}
float g=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5;gl_FragColor=vec4(n/d/255.*k+g*.014,1.);}`;
  const prog = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, "attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}"], [gl.FRAGMENT_SHADER, FRAG]]) {
    const sh = gl.createShader(type); gl.shaderSource(sh, src); gl.compileShader(sh); gl.attachShader(prog, sh);
  }
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.bindAttribLocation(prog, 0, "a"); gl.vertexAttribPointer(gl.getAttribLocation(prog, "a"), 2, gl.FLOAT, false, 0, 0);
  const U = (n) => gl.getUniformLocation(prog, n), ur = U("r"), ut = U("t"), uk = U("k");
  const fit = () => { canvas.width = Math.ceil(canvas.clientWidth * 0.75); canvas.height = Math.ceil(canvas.clientHeight * 0.75); gl.viewport(0, 0, canvas.width, canvas.height); };
  addEventListener("resize", fit); fit();
  let clock = 0, last = 0, y = scrollY;
  const draw = (now) => {
    requestAnimationFrame(draw);
    if (now - last < 31) return;
    if (!paused) clock += Math.min(100, now - last) / 30000;
    last = now;
    y += (scrollY - y) * 0.12;
    gl.uniform2f(ur, canvas.width, canvas.height);
    // Time moves the colours, and so does scrolling: every layout gets its own light.
    gl.uniform1f(ut, clock + (still ? 0 : y / 9000));
    // The hero is the cover's exact colours; further down they go a little deeper behind the text.
    const left = (document.documentElement.scrollHeight - innerHeight - y) / innerHeight;
    gl.uniform1f(uk, 1 - 0.15 * Math.min(1, y / innerHeight) - 0.07 * Math.max(0, 1 - left));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  requestAnimationFrame(draw);
  canvas.classList.add("on");
})();

/** `dockFollows`: the dock names the feeds themselves, so it lights up with them. */
export function start({ feeds, custom = {}, dockFollows = true }) {
  follow = dockFollows;
  mount(feeds, custom);
  listen();
  look();
}
