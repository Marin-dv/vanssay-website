// @ts-nocheck
/** Stands in for Framer and for the plugin's server when the editor runs on /instagram. */
import { postsOf } from "./sample.ts";

// @framer/plugin
const font = { family: "Outfit", weight: 600, selector: "" };
export const framer = {
  getTextStyles: async () => [{ tag: "h2", font }, { tag: "p", font: { ...font, weight: 400 } }],
  getNodesWithType: async () => [],
};
export const useIsAllowedTo = () => true;
export const isFrameNode = () => false;
export const isComponentInstanceNode = () => false;

// the plugin's lib/api
export const getPoolByHandle = async () => ({ posts: postsOf({ n: 12 }), canResync: false });
export const describeError = () => "";
