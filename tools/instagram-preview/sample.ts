// @ts-nocheck
/** The sample feed shown on /instagram and /instagram-preview: the cover's photos. */
export const DIR = "/assets/instagram-preview/";
const SAMPLE = [
  ["First hour on the lake. Nobody else out, and the water like glass.", 412, 18],
  ["Strawberry season, finally.", 286, 9],
  ["Two hours up, five minutes of courage to stand here.", 638, 31],
  ["Tonight's soup starts like this.", 174, 6],
  ["The valley, before the buses arrive.", 521, 22],
  ["Breakfast, most days in July.", 203, 7],
  ["The road we took by mistake. Best part of the trip.", 447, 26],
  ["You hear this one long before you see it.", 592, 28],
  ["Camp at 3,000 metres. Coffee took forty minutes.", 709, 44],
  ["The last of the raspberries, last light of the day.", 318, 12],
  ["Fog all morning. We walked anyway.", 265, 10],
  ["He carried nothing and complained the whole way.", 934, 87],
];
export const PROFILE = {
  handle: "yourbrand", fullName: "Your Brand", avatarUrl: DIR + "avatar.webp",
  bio: "Your own words, from your profile.", externalUrl: "", verified: false,
  postsCount: 318, followers: 12136, following: 240,
};
const DAY = 864e5;
/** `n` posts, starting from photo `from`. `shapes` = photos of mixed shapes. */
export const postsOf = ({ n, from = 0, shapes, plain }) =>
  Array.from({ length: n }, (_, k) => {
    const i = (k + from) % SAMPLE.length, [caption, likes, comments] = SAMPLE[i];
    const src = (j) => `${DIR}${shapes ? "m" : ""}${(j % SAMPLE.length) + 1}.webp`;
    const slides = !plain && k % 5 === 2 ? [i, i + 4, i + 7].map((j) => ({ mediaUrl: src(j) })) : undefined;
    return {
      id: `${from}-${i}`, type: slides ? "carousel" : "image", carousel: slides, mediaUrl: src(i),
      permalink: "https://www.instagram.com/yourbrand/", caption, likes, comments,
      timestamp: new Date(Date.now() - (1 + k * 3) * DAY).toISOString(),
    };
  });
