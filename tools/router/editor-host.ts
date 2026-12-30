/** Stands in for Framer when the plugin runs on /router: a small site to read colours, fonts and pages from. */
const none = async () => [];
export const isFrameNode = () => true;
export const framer = {
  isAllowedTo: () => true,
  subscribeToIsAllowedTo: () => () => {},
  getNodesWithType: none,
  getCustomCode: async () => ({}),
  setCustomCode: async () => {},
  getTextStyles: async () => [{ font: { family: "Inter Tight" } }],
  getColorStyles: async () => [{ name: "Brand", light: "#2f4bf5" }, { name: "Yellow", light: "#ffd21f" }, { name: "Ink", light: "#0b1248" }],
  getCanvasRoot: async () => ({ id: "root" }),
  getChildren: async () => [{ isPrimaryBreakpoint: true, backgroundColor: "#ffffff" }],
};
