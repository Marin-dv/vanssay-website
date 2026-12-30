/**
 * /router: everything on the page that Router draws on a real site. The banners and the
 * countdown come from the plugin's own visitorUi.ts, the code it puts on published sites.
 * Build: node tools/router/build.mjs
 */
import { visitorUi } from "@plugin/lib/visitorUi";
import { LOOKS, READY_WORDS, screenFrom } from "@plugin/lib/bannerStyle";
import type { BannerConfig } from "@plugin/lib/types";
import { BR, DE, DK, ES, FR, IT, JP, NL, PL, PT, SE } from "country-flag-icons/string/3x2";

const ui = visitorUi();
const FLAGS: Record<string, string> = { BR, DE, DK, ES, FR, IT, JP, NL, PL, PT, SE };
const flag = (code: string) => (FLAGS[code] ? "data:image/svg+xml," + encodeURIComponent(FLAGS[code]) : "about:blank");
const $ = <T extends HTMLElement>(sel: string, from: ParentNode = document) => from.querySelector<T>(sel)!;
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Router's drawings live in shadow roots, so this page's styles can't touch them. */
function shadow(host: HTMLElement): ShadowRoot {
  return host.shadowRoot ?? host.attachShadow({ mode: "open" });
}

/* ── What happens next, in a line at the top of the screen ─────────────────── */
const say = $("#say");
let hush = 0;
function tell(text: string) {
  say.textContent = text;
  say.classList.add("on");
  clearTimeout(hush);
  hush = window.setTimeout(() => say.classList.remove("on"), 4200);
}

/* ── One of Router's overlays on this page, as a visitor gets it ───────────── */
interface Visitor { country: string; lang: string }
let close = () => {};
addEventListener("keydown", (e) => e.key === "Escape" && close());

function overlay(draw: (done: (then?: () => void) => () => void) => HTMLElement, from: HTMLElement) {
  close();
  const host = document.body.appendChild(document.createElement("div"));
  close = () => {
    close = () => {};
    const inside = Boolean(host.shadowRoot?.activeElement);
    host.remove();
    if (inside) from.focus({ preventScroll: true });
  };
  const root = draw((then) => () => { close(); then?.(); });
  shadow(host).append(root);
  // From the keyboard, the next Tab or Enter should land on what just opened.
  if (from.matches(":focus-visible")) root.querySelector("button")?.focus({ preventScroll: true });
}

const words = (lang: string): BannerConfig => (lang === "en" ? {} : READY_WORDS[lang]);
function showBanner(look: BannerConfig, v: Visitor, from: HTMLElement, accept: () => void, dismiss: () => void) {
  overlay((done) => ui.banner({ ...look, ...words(v.lang) }, { ...v, width: innerWidth, flag, accept: done(accept), dismiss: done(dismiss) }), from);
}

/* ── The signpost: press a flag, arrive from that country ──────────────────── */
type Lang = "fr" | "de" | "ja";
const NAMES: Record<Lang, { place: string; country: string; language: string }> = {
  fr: { place: "France", country: "FR", language: "French" },
  de: { place: "Germany", country: "DE", language: "German" },
  ja: { place: "Japan", country: "JP", language: "Japanese" },
};
// Each board's outline in % of the picture, printed by hero.py.
const BOARDS: Record<Lang, string> = {
  fr: "68.1,68.2 68.1,69.0 68.4,69.6 68.7,70.1 69.2,70.4 90.8,70.9 91.0,70.9 91.2,70.8 91.4,70.7 91.6,70.5 97.7,63.3 98.0,62.8 98.2,62.2 98.1,61.6 97.9,61.0 91.7,53.9 91.5,53.7 91.4,53.6 91.2,53.5 90.9,53.4 69.5,54.9 69.0,55.0 68.6,55.4 68.3,56.0 68.1,56.6",
  de: "90.3,84.8 90.3,85.5 90.1,86.1 89.8,86.6 89.4,86.9 41.6,91.8 41.4,91.8 41.2,91.7 41.0,91.6 40.8,91.5 34.2,84.2 33.9,83.7 33.8,83.1 33.8,82.4 34.0,81.8 40.6,73.4 40.8,73.2 41.0,73.1 41.2,73.0 41.5,72.9 89.1,71.7 89.5,71.8 89.9,72.1 90.2,72.7 90.3,73.3",
  ja: "46.6,99.3 46.7,100.0 46.9,100.6 47.2,101.1 47.6,101.4 90.0,107.6 90.2,107.6 90.4,107.6 90.6,107.5 90.8,107.4 96.6,101.2 96.9,100.7 97.0,100.1 97.0,99.5 96.8,99.0 90.9,91.2 90.7,91.0 90.5,90.9 90.3,90.8 90.1,90.7 47.9,87.1 47.5,87.2 47.1,87.5 46.8,87.9 46.7,88.5",
};
const HERO: Record<Lang, { h1: [string, string]; lead: string }> = {
  fr: { h1: ["Redirigez par pays", "et par langue"], lead: "Router envoie chaque visiteur sur la bonne page de votre site Framer, ou lui montre une bannière et le laisse choisir." },
  de: { h1: ["Weiterleiten nach", "Land und Sprache"], lead: "Router schickt jeden Besucher auf die richtige Seite Ihrer Framer-Website, oder zeigt ein Banner und lässt ihn wählen." },
  ja: { h1: ["国と言語で", "リダイレクト"], lead: "Routerは、訪問者をFramerサイトの最適なページへ案内します。バナーを表示して、訪問者に選んでもらうこともできます。" },
};

const scene = $("#scene"), title = $("#title"), lead = $("#lead"), hint = $("#hint");
const english = { h1: title.innerHTML, lead: lead.innerHTML, hint: hint.innerHTML };

function speak(lang: Lang | null) {
  title.innerHTML = lang ? HERO[lang].h1.map((l) => `<span>${l}</span>`).join(" ") : english.h1;
  lead.innerHTML = lang ? HERO[lang].lead : english.lead;
  for (const el of [title, lead]) {
    el.lang = lang ?? "en";
    if (!calm) el.animate([{ opacity: 0, transform: "translateY(.12em)" }, { opacity: 1, transform: "none" }], { duration: 420, easing: "cubic-bezier(.2,.8,.2,1)" });
  }
  if (!lang) return void (hint.innerHTML = english.hint);
  hint.textContent = `This is your ${NAMES[lang].language} page. `;
  const back = document.createElement("button");
  back.type = "button";
  back.textContent = "Back to English";
  back.onclick = () => speak(null);
  hint.append(back);
}

for (const lang of Object.keys(BOARDS) as Lang[]) {
  const { place, country } = NAMES[lang];
  const outline = `polygon(${BOARDS[lang].split(" ").map((p) => p.replace(",", "% ") + "%").join(",")})`;
  const press = document.createElement("button");
  press.type = "button";
  press.className = "board";
  press.style.clipPath = outline;
  press.setAttribute("aria-label", `Arrive from ${place}`);
  press.onclick = () => {
    if (title.lang !== "en" && title.lang) speak(null);
    hint.textContent = `You’re a visitor from ${place}.`;
    showBanner(LOOKS.find((l) => l.name === "Paper")!.v, { country, lang }, press, () => speak(lang), () => {
      hint.textContent = "You stay here. Router won’t ask again.";
    });
  };
  scene.append(press);
  // Shown when the board is reached from the keyboard.
  press.insertAdjacentHTML("afterend", `<svg class="edge" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><polygon points="${BOARDS[lang]}"/></svg>`);
}

/* ── The 14 looks ──────────────────────────────────────────────────────────── */
// Who sees each look here. English is what a visitor gets when their language has no words of its own.
const WHO: Record<string, [string, string]> = {
  Signpost: ["FR", "fr"], Paper: ["DE", "de"], Night: ["PT", "pt"], "Pop-up": ["IT", "it"], "Corner card": ["JP", "ja"], "Top strip": ["ES", "es"], Glass: ["DK", "da"],
  Capsule: ["PL", "pl"], "Road sign": ["SE", "sv"], Sunset: ["ES", "es"], Mint: ["IT", "it"], Blush: ["BR", "pt"], Editorial: ["NL", "nl"], Terminal: ["DE", "de"],
};
const PLACE: Record<string, string> = { fr: "French", de: "German", pt: "Portuguese", it: "Italian", ja: "Japanese", es: "Spanish", da: "Danish", pl: "Polish", sv: "Swedish", nl: "Dutch" };
// Two columns that end at about the same height.
const ORDER = [["Signpost", "Road sign", "Pop-up", "Mint", "Night", "Editorial", "Glass"], ["Paper", "Sunset", "Terminal", "Top strip", "Capsule", "Blush", "Corner card"]];

const wall = $("#wall");
const spots: { host: HTMLElement; look: BannerConfig; who: Visitor }[] = [];
for (const names of ORDER) {
  const col = wall.appendChild(document.createElement("div"));
  for (const name of names) {
    const look = LOOKS.find((l) => l.name === name)!.v;
    const [country, lang] = WHO[name];
    const fig = col.appendChild(document.createElement("figure"));
    fig.innerHTML = `<div class="spot" inert></div><button type="button" aria-label="Show the ${name} banner on this page"></button><figcaption>${name}</figcaption>`;
    const press = $("button", fig);
    press.onclick = () => showBanner(look, { country, lang }, press,
      () => tell(`They go to the ${PLACE[lang]} page.`),
      () => tell("They stay on this page, and Router won’t ask them again."));
    spots.push({ host: $(".spot", fig), look, who: { country, lang } });
  }
}
let drawn = 0;
function drawWall() {
  const w = wall.firstElementChild!.clientWidth;
  if (w === drawn) return;
  drawn = w;
  for (const { host, look, who } of spots) {
    const stack = look.layout === "stack";
    const still: BannerConfig = { ...look, ...words(who.lang), position: "top", margin: 0, dim: 0, animation: "none", width: stack ? look.width : w };
    const root = ui.banner(still, { ...who, width: w, flag, preview: true });
    if (stack) host.style.width = Math.min(w, look.width!) + "px";
    shadow(host).replaceChildren(root);
    host.style.height = root.offsetHeight + "px";
  }
}
new ResizeObserver(drawWall).observe(wall);

/* ── The countdown ─────────────────────────────────────────────────────────── */
const SECONDS = 5;
const design: BannerConfig = { screen: { ...screenFrom(LOOKS[0].v), counter: "ring", layout: "full", iconSize: 56 } };
const countdownFor = (o: object) => ui.countdown(design, { country: "FR", lang: "en", flag, seconds: SECONDS, ...o });

const clock = $("#clock");
const shown = countdownFor({ preview: true, stay: () => {} });
shadow(clock).append(shown.root);
let left = SECONDS, ticking = 0;
new IntersectionObserver(([e]) => {
  clearInterval(ticking);
  if (e.isIntersecting && !calm) ticking = window.setInterval(() => shown.tick((left = left <= 0 ? SECONDS : left - 1)), 1000);
}).observe(clock);

const play = $("#play");
play.onclick = () => {
  let timer = 0;
  overlay((done) => {
    const c = countdownFor({ stay: done(() => (clearInterval(timer), tell("They stay on this page, and Router won’t move them next time."))) });
    let n = SECONDS;
    timer = window.setInterval(() => {
      if (!c.root.isConnected) return clearInterval(timer);
      c.tick(--n);
      if (n <= 0) done(() => (clearInterval(timer), tell("They’re on the French page now.")))();
    }, 1000);
    return c.root;
  }, play);
};

/* ── The plugin in its frame, and the four buttons above it ────────────────── */
const frame = $<HTMLIFrameElement>("#plugin");
const steps = [...document.querySelectorAll<HTMLButtonElement>("#tour button")];
const mark = (page: string) => steps.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.open === page)));
for (const b of steps)
  b.onclick = () => {
    mark(b.dataset.open!);
    frame.contentWindow!.postMessage({ open: b.dataset.open }, location.origin);
    // On a phone the plugin is under the four buttons, often out of sight.
    if (frame.getBoundingClientRect().top > innerHeight * 0.6) frame.scrollIntoView({ block: "center", behavior: calm ? "auto" : "smooth" });
  };
addEventListener("message", (e) => e.origin === location.origin && e.source === frame.contentWindow && typeof e.data?.router === "string" && mark(e.data.router));

// On a phone, a finger that scrolls the page would get stuck in the frame: it takes a tap to enter.
const shield = $<HTMLButtonElement>(".shield");
shield.onclick = () => { shield.hidden = true; frame.focus(); };
new IntersectionObserver(([e]) => { if (!e.isIntersecting) shield.hidden = false; }).observe(frame);
