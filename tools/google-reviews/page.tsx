/**
 * /google-reviews/framer/: puts the plugin's own widget in every [data-widget] of the page.
 * Build: node tools/google-reviews/build.mjs
 */
import { render } from "preact";
import { useState } from "preact/hooks";
import { Widget } from "@plugin/widget/Widget";
import { DEFAULT_CONFIG, type LayoutId, type WidgetConfig } from "@plugin/widget/config";
import css from "@plugin/widget/widget.css?text";
import { BUSINESS, PUBLIC_FIVE, REVIEWS, explain } from "./sample";

const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const phone = matchMedia("(max-width: 680px)").matches;

/* ── Drawing a widget the way a Framer site does: inside a shadow root ─────── */
const sheet = new CSSStyleSheet();
sheet.replaceSync(css);
function shadow(host: Element, extra = "") {
  const root = host.attachShadow({ mode: "open" });
  const own = new CSSStyleSheet();
  own.replaceSync(extra);
  root.adoptedStyleSheets = [sheet, own];
  return root.appendChild(document.createElement("div"));
}
// Long reviews and photos open in a layer of their own, above the page.
const layer = shadow(document.body.appendChild(document.createElement("div")));

type Tweak = Partial<Omit<WidgetConfig, "show" | "filters">> & { show?: Partial<WidgetConfig["show"]>; filters?: Partial<WidgetConfig["filters"]> };
const config = (layout: LayoutId, t: Tweak = {}): WidgetConfig => ({
  ...DEFAULT_CONFIG,
  accent: "#FBBC04",
  radius: 16,
  branding: false,
  layout,
  ...t,
  show: { ...DEFAULT_CONFIG.show, ...t.show },
  filters: { ...DEFAULT_CONFIG.filters, ...t.filters },
});

/* ── The widgets ───────────────────────────────────────────────────────────── */
const noHead = { summary: false };
// from: the first sample review to show, so that the page doesn't repeat the same faces.
const PLAIN: Record<string, { config: WidgetConfig; from?: number; contained?: boolean; css?: string }> = {
  hero: { config: config("marquee", { clampLines: 3, show: { ...noHead, reply: false }, filters: { max: 16 }, marquee: { rows: 1, speed: "normal" } }) },
  slider: { from: 19, config: config("slider", { clampLines: 4 }) },
  ratingcard: { config: config("ratingcard"), css: ".vrw-l-ratingcard{align-items:center}" },
  badge: { config: config("badge"), css: ".vrw-l-badge{align-items:center}" },
  masonry: { from: 3, config: config("masonry", { show: noHead, filters: { max: phone ? 4 : 9 } }) },
  list: { from: 28, config: config("list", { show: noHead, clampLines: 3, filters: { max: 3 } }) },
  strip: { config: config("ratingstrip", { strip: { align: "left", ratingWord: true } }) },
  floating: { from: 32, config: config("floating", { floating: { corner: "bottom-right", delaySec: 4 } }), contained: true, css: ".vrw-contained.vrw-l-floating{min-height:0;position:absolute;inset:0}.vrw-float{max-width:100%}.vrw-float-bottom-right{right:0;bottom:0}" },
  floatingbadge: {
    from: 14,
    // Opens on hover, one of the plugin's settings: the page can then open it without taking the keyboard focus.
    config: config("floatingbadge", { clampLines: 3, floatingBadge: { corner: "bottom-right", offsetX: 0, offsetY: 0, open: "hover", device: "all" } }),
    contained: true,
    css: ".vrw-contained.vrw-l-floatingbadge{min-height:0;position:absolute;inset:0}.vrw-contained .vrw-fb-panel{max-height:calc(var(--h) - 76px)}.vrw-fb-list{overscroll-behavior:auto}" +
      // On a phone the reviews open as a sheet from the bottom of the screen: here, of the block.
      "@media (max-width:520px){.vrw-contained .vrw-fb.is-open{left:0}.vrw-contained .vrw-fb.is-open .vrw-fb-scrim{display:none}.vrw-contained .vrw-fb.is-open .vrw-fb-panel{border-radius:16px;max-height:var(--h)}}",
  },
};

for (const [name, w] of Object.entries(PLAIN)) {
  const host = document.querySelector(`[data-widget="${name}"]`);
  if (!host) continue;
  const root = shadow(host, w.css);
  render(<Widget business={BUSINESS} reviews={REVIEWS.slice(w.from ?? 0)} config={w.config} contained={w.contained} layerRoot={layer} />, root);
}

/* The floating badge opens by itself the first time it is on screen. */
const badge = document.querySelector('[data-widget="floatingbadge"]');
if (badge) {
  new IntersectionObserver(
    ([e], io) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      setTimeout(() => badge.shadowRoot?.querySelector(".vrw-fb")?.dispatchEvent(new MouseEvent("mouseenter")), 500);
    },
    { threshold: 0.6 },
  ).observe(badge);
}

/* ── Five reviews, or all of them ──────────────────────────────────────────── */
const wall = document.querySelector<HTMLElement>('[data-widget="wall"]');
if (wall) {
  const picks = [...document.querySelectorAll<HTMLButtonElement>("[data-source]")];
  const more = document.getElementById("more") as HTMLButtonElement;
  let touched = false;
  let set: (all: boolean) => void;
  const show = (all: boolean) => {
    set(all);
    wall.classList.toggle("is-all", all);
    if (!all) wall.classList.remove("is-open");
    more.hidden = !all || wall.classList.contains("is-open");
    picks.forEach((b) => b.setAttribute("aria-pressed", String((b.dataset.source === "all") === all)));
  };
  const unfold = () => {
    wall.classList.add("is-open");
    more.hidden = true;
  };
  function Wall() {
    const [all, setAll] = useState(calm);
    set = setAll;
    const c = config("grid", { clampLines: 3, filters: { minStars: 1, max: 50 } });
    return all ? <Widget key="all" business={BUSINESS} reviews={REVIEWS} config={c} layerRoot={layer} /> : <Widget key="five" {...PUBLIC_FIVE} config={c} layerRoot={layer} />;
  }
  render(
    <Wall />,
    shadow(
      wall,
      `.vrw-cards-grid{grid-template-columns:repeat(auto-fill,minmax(230px,1fr))}
       @media (prefers-reduced-motion:no-preference){.vrw-card:nth-child(n+6){animation:in .5s cubic-bezier(.22,1,.36,1) backwards}${Array.from({ length: 20 }, (_, i) => `.vrw-card:nth-child(${i + 6}){animation-delay:${i * 35}ms}`).join("")}}
       @keyframes in{from{opacity:0;transform:translateY(26px)}}`,
    ),
  );
  picks.forEach((b) => b.addEventListener("click", () => ((touched = true), show(b.dataset.source === "all"))));
  more.addEventListener("click", unfold);
  // The keyboard can reach cards below the fold of the wall: open it then.
  wall.shadowRoot!.addEventListener("focusin", (e) => {
    if (!wall.classList.contains("is-open") && (e.target as Element).getBoundingClientRect().bottom > wall.getBoundingClientRect().bottom - 90) unfold();
  });
  show(calm);
  // It starts on five, then the rest come in.
  if (!calm)
    new IntersectionObserver(
      ([e], io) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        setTimeout(() => touched || show(true), 1500);
      },
      { rootMargin: "-45% 0px -20% 0px" },
    ).observe(wall);
}

/* ── Prices ────────────────────────────────────────────────────────────────── */
const terms = [...document.querySelectorAll<HTMLButtonElement>("[data-term]")];
terms.forEach((b) =>
  b.addEventListener("click", () => {
    terms.forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    document.querySelectorAll<HTMLElement>("[data-month]").forEach((el) => (el.textContent = el.dataset[b.dataset.term as "month" | "year"]!));
  }),
);

/* ── The sample café's links ───────────────────────────────────────────────── */
const toast = document.getElementById("toast")!;
let timer = 0;
explain((text) => {
  toast.textContent = text;
  toast.classList.add("on");
  clearTimeout(timer);
  timer = window.setTimeout(() => toast.classList.remove("on"), 3200);
});
