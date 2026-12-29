/**
 * google-reviews-editor.html: the plugin's own editor (@plugin = products/reviews-framer/plugin/src)
 * on the sample reviews. /google-reviews/framer/ shows it in a frame. Nothing leaves the page.
 */
import { render } from "preact";
import { useState } from "preact/hooks";
import { Editor } from "@plugin/components/Editor";
import { DEFAULT_CONFIG, type WidgetConfig } from "@plugin/widget/config";
import "@plugin/styles/app.css";
import { BUSINESS, REVIEWS, explain } from "./sample";

const START: WidgetConfig = { ...DEFAULT_CONFIG, accent: "#FBBC04", layout: "slider" };

function Page() {
  const [config, setConfig] = useState(START);
  // Pro: every setting can be tried, the Vanssay link included.
  return <Editor business={BUSINESS} reviews={REVIEWS} config={config} onChange={setConfig} plan="pro" />;
}
render(<Page />, document.getElementById("root")!);

const toast = document.getElementById("toast")!;
let timer = 0;
explain((text) => {
  toast.textContent = text;
  toast.classList.add("on");
  clearTimeout(timer);
  timer = window.setTimeout(() => toast.classList.remove("on"), 3200);
});

// On a phone the frame shows the layouts and the widget at phone width (see the page's CSS).
if (innerWidth < 720) requestAnimationFrame(() => [...document.querySelectorAll<HTMLButtonElement>(".preview-tools button")].find((b) => b.textContent === "Mobile")?.click());
