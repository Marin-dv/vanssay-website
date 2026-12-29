// @ts-nocheck
/**
 * instagram-editor.html: the plugin's own editor screen (@plugin = the Framer
 * plugin's src), on the sample feed. /instagram shows it in a frame.
 * Framer and the server are replaced by editor-host.ts: nothing leaves the page.
 */
import * as React from "react";
import { createRoot } from "react-dom/client";
import { Builder } from "@plugin/screens/Builder.tsx";
import { HEADER_FOR, STYLE_DEFAULTS } from "@plugin/lib/settings.ts";
import "@plugin/styles/global.css";
import "@plugin/styles/components.css";
import { PROFILE, postsOf } from "./sample.ts";

const tell = (text) => window.parent.dispatchEvent(new CustomEvent("editor-says", { detail: text }));
// The sample account does not exist: its links explain themselves instead.
window.open = () => (tell("Sample feed. On your site, this opens your Instagram."), null);
document.addEventListener("click", (e) => {
  if (!e.target.closest?.("a[href*='instagram.com']")) return;
  e.preventDefault();
  window.open();
}, true);

const preview = { profile: PROFILE, posts: postsOf({ n: 12 }), maxAfterInsert: 18 };
const fresh = () => ({ layout: "grid", style: { ...STYLE_DEFAULTS, tileRatio: 0.8, hoverVideo: true, hoverInfo: "logo", headerStyle: HEADER_FOR.grid, columns: 4 }, mode: "auto", pinnedIds: [], pinnedPosts: [], hiddenIds: [] });

function Editor() {
  const [draft, setDraft] = React.useState(fresh);
  return (
    <Builder preview={preview} draft={draft} task="insert" domain={null}
      account={{ maxPosts: 12, canCurate: true, framerOnly: false }}
      onChange={(next) => setDraft((d) => ({ ...d, ...next }))}
      onSubmit={() => tell("In Framer, this button adds the feed to your page.")}
      onSeePlans={() => {}}
      back={{ label: "Reset settings", onClick: () => setDraft(fresh()) }} />
  );
}
createRoot(document.getElementById("root")).render(<Editor />);

// On a phone only the feed and the layouts are shown (see the page's CSS), at phone width.
if (innerWidth < 720) {
  const phone = () => { const b = [...document.querySelectorAll(".builder-bar button")].find((x) => x.textContent.trim() === "Phone"); b ? b.click() : setTimeout(phone, 50); };
  phone();
}
