/**
 * router-editor.html: the plugin itself (@plugin = products/router/plugin/src) in its own
 * demo mode, with the demo's rules. /router shows it in a frame. Nothing leaves the page.
 */
import { render } from "preact";
import { useState } from "preact/hooks";
import { Dashboard } from "@plugin/screens/Dashboard";
import { LOOKS, READY_WORDS } from "@plugin/lib/bannerStyle";
import type { ConfigPatch, RouterConfig } from "@plugin/lib/types";
import "@plugin/styles/app.css";

// DEMO_CONFIG of the plugin's App.tsx.
const rule = (id: string, countries: string[], destination: RouterConfig["rules"][0]["destination"], more: object = {}): RouterConfig["rules"][0] =>
  ({ id, enabled: true, label: "", behavior: "redirect", match: { mode: "blacklist", countries }, target: { type: "internal", value: "" }, destination, ...more });
const DEMO: RouterConfig = {
  id: "demo", label: "Demo site", siteToken: null, enabled: true, webhookUrl: null, updatedAt: null,
  rules: [
    rule("demo-1", ["FR", "BE", "CH"], { kind: "prefix", value: "/fr" }),
    rule("demo-2", ["DE", "AT"], { kind: "prefix", value: "/de" }, { behavior: "banner", match: { mode: "blacklist", countries: ["DE", "AT"], languages: ["de"] } }),
    rule("demo-3", ["JP"], { kind: "domain", value: "https://acme.jp" }),
  ],
  banner: { ...LOOKS[0].v, title: "Continue in German?", body: "This site also speaks your language.", translations: { de: READY_WORDS.de } },
  behavior: { memory: true, manualStay: true, delaySeconds: 5, preserveParams: true },
};

// A rule that opens scrolls itself into view. Inside a frame, that would move the page around it too.
Element.prototype.scrollIntoView = function () {
  const box = this.closest("main");
  if (!box) return;
  const a = this.getBoundingClientRect(), b = box.getBoundingClientRect();
  if (a.top < b.top || a.height > b.height) box.scrollBy({ top: a.top - b.top - 12, behavior: "smooth" });
  else if (a.bottom > b.bottom) box.scrollBy({ top: a.bottom - b.bottom + 12, behavior: "smooth" });
};

function Demo() {
  const [config, setConfig] = useState(DEMO);
  return <Dashboard demo plan="ultra" email="" config={config} onLogout={() => {}} onSave={async (patch: ConfigPatch) => setConfig((c) => ({ ...c, ...patch }))} />;
}
render(<Demo />, document.getElementById("root")!);

// The page's four buttons change the screen here, and follow it when the plugin's own menu does.
const nav = (page: string) => document.querySelector<HTMLButtonElement>(`.nav[title="${page}"]`);
const current = () => document.querySelector(".nav[aria-current]")?.getAttribute("title") ?? "";
const open = (page: string) => {
  nav(page)?.click();
  // Rules opens on a rule, so that its sentence can be edited at once.
  if (page === "Rules") requestAnimationFrame(() => document.querySelector(".rule.open") ?? document.querySelector<HTMLButtonElement>(".rule-open")?.click());
};
const parent = window.parent;
window.addEventListener("message", (e) => e.origin === location.origin && typeof e.data?.open === "string" && open(e.data.open));
new MutationObserver(() => parent.postMessage({ router: current() }, location.origin)).observe(document.querySelector(".rail")!, { subtree: true, attributeFilter: ["aria-current"] });
requestAnimationFrame(() => open(decodeURIComponent(location.hash.slice(1)) || "Rules"));
