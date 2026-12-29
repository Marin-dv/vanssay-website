/**
 * Sample reviews for /google-reviews/framer/: a café that does not exist. The page says so.
 * No real customer's reviews here: those belong to their business and their authors.
 */
import type { Business, Review } from "@plugin/api/types";

const P = "/assets/google-reviews-2027/photos/";
const cup = { thumbnailUrl: P + "cup.webp", label: "A cup of raspberries" };
const light = { thumbnailUrl: P + "light.webp", label: "Raspberries in the afternoon light" };
const berries = { thumbnailUrl: P + "strawberries.webp", label: "Strawberries" };
const greens = { thumbnailUrl: P + "vegetables.webp", label: "Vegetables on a board" };

type Row = [name: string, rating: 1 | 2 | 3 | 4 | 5, text: string, more?: { media?: Review["media"]; reply?: string }];
const ROWS: Row[] = [
  ["Claire Martin", 5, "Best croissants in the neighbourhood, and the staff remember your order after two visits. The fruit cups are lovely too.", { media: [cup, light], reply: "Thank you Claire! See you on the terrace soon." }],
  ["Tom Becker", 5, "Great coffee, quiet enough to work for an hour. Fast wifi."],
  ["Mei Chen", 5, "The strawberry tart is worth the trip on its own.", { media: [berries] }],
  ["Sofia Rossi", 4, "Lovely brunch, generous portions. It gets busy after 11, so come early. We waited about twenty minutes for a table on Sunday, but the team was kind about it and brought water while we waited.", { media: [greens, cup, berries, light], reply: "Grazie Sofia, we have added two tables for weekend mornings since your visit." }],
  ["Léa Dubois", 5, "Pain au chocolat parfait, accueil adorable."],
  ["Priya Shah", 5, "Vegan options that actually taste good. The market salad is a must.", { media: [greens] }],
  ["Hannah Schulz", 5, "My daughter loves the hot chocolate, I love the terrace."],
  ["Amara Okafor", 5, "We ordered a birthday cake and it was beautiful and delicious. They even wrote the name in two languages.", { media: [berries, cup], reply: "It was a pleasure, Amara. Happy birthday again!" }],
  ["Marta Nowak", 4, "Nice spot, friendly team, a bit pricey."],
  ["Hugo Lefèvre", 5, "Mon endroit préféré pour le petit-déjeuner du samedi."],
  ["Grace Lee", 5, "Came for a coffee, stayed for two hours. Lovely light in the afternoon.", { media: [light] }],
  ["Daniel Kim", 3, "Good pastries but the latte was lukewarm.", { reply: "Sorry about that Daniel, the next one is on us." }],
  ["Yuki Tanaka", 5, "The matcha latte is the best I've had outside Japan."],
  ["Lucas Moreau", 4, "Good bread, good coffee. I would love a bigger savoury menu at lunch."],
  ["Ines Carvalho", 5, "The delivery arrived warm and ten minutes early. Impressive."],
  ["Oliver Grant", 5, "We book the back room for team breakfasts. Always ready on time."],
  ["Chloé Bernard", 5, "Service rapide et souriant, même le dimanche matin.", { reply: "Merci Chloé, à dimanche !" }],
  ["Mateo García", 4, "Very good sandwiches. The delivery fee is a little high."],
  ["Emma Wilson", 5, "Cosy, clean, great music. Five stars."],
  ["Ben Carter", 5, "Ordered twenty lunch boxes for an event. Easy to arrange and everyone asked where they came from.", { media: [greens] }],
  ["Aisha Rahman", 5, "Halal and vegetarian choices clearly marked. Thank you for that."],
  ["Paul Girard", 3, "Correct, sans plus. Un peu bruyant à midi."],
  ["Nora Lindqvist", 5, "Cinnamon buns like at home in Sweden. That says it all."],
  ["Samuel Adeyemi", 5, "Friendly staff who take the time to explain the allergens."],
  ["Julia Novak", 4, "Great cakes. Parking nearby is difficult."],
  ["Theo Marchand", 5, "Le meilleur flan du quartier, sans hésiter."],
  ["Noah Fischer", 2, "Waited too long and my order was wrong.", { reply: "Noah, we're sorry. Ask for Inès next time and she'll make it right." }],
  ["Victor Petit", 5, "Open early, which saves my mornings."],
  ["Elena Popescu", 5, "The cake delivery was on time and the box was beautifully packed.", { media: [berries] }],
  ["Jack Murphy", 5, "Best flat white in town."],
  ["Camille Roux", 5, "Une équipe adorable qui connaît ses produits."],
  ["Omar Haddad", 4, "Really tasty quiche. A few more tables would help."],
  ["Rachel Cohen", 5, "They saved my order when I was late. Little things like that matter."],
  ["Felix Braun", 5, "Sourdough with a proper crust. I buy two loaves every Friday."],
  ["Lina Haddou", 5, "Accueil chaleureux et pâtisseries très fraîches."],
  ["George Evans", 4, "Good value set menu at lunch."],
  ["Kate Morgan", 5, "Dog friendly, child friendly, and the scones are excellent."],
  ["Antoine Leroy", 5, "Commande en ligne simple, retrait en deux minutes."],
  ["Pedro Silva", 5, "Reminds me of the bakeries in Porto. I'll be back."],
  ["Anna Keller", 5, "The oat cookie is dangerous. I came back for three more.", { reply: "We hide the last ones for you, Anna." }],
];

const daysAgo = (d: number) => new Date(Date.now() - d * 86400000).toISOString();
const when = (i: number) => 2 + i * 6;

export const REVIEWS: Review[] = ROWS.map(([name, rating, text, more], i) => ({
  id: `s${i + 1}`,
  author: { name },
  rating,
  text,
  createdAt: daysAgo(when(i)),
  ...(more?.media ? { media: more.media } : {}),
  ...(more?.reply ? { reply: { text: more.reply, updatedAt: daysAgo(when(i) - 1) } } : {}),
}));

const average = REVIEWS.reduce((s, r) => s + r.rating, 0) / REVIEWS.length;

/** Its links go nowhere: the page catches them and explains (see `explain`). */
export const BUSINESS: Business = {
  id: "sample",
  name: "Sample café",
  address: "",
  source: "gbp",
  averageRating: Math.round(average * 10) / 10,
  totalReviewCount: REVIEWS.length,
  writeReviewUrl: "#write-a-review",
  mapsUrl: "#on-google",
  lastSyncedAt: null,
};

/** What the plugin gets when you search a business instead of signing in: five reviews, no photos, no replies. */
export const PUBLIC_FIVE: { business: Business; reviews: Review[] } = {
  business: { ...BUSINESS, source: "places" },
  reviews: REVIEWS.slice(0, 5).map(({ media: _m, reply: _r, ...r }) => r),
};

/** Catches the sample café's links, shadow roots included. */
export function explain(tell: (text: string) => void) {
  document.addEventListener(
    "click",
    (e) => {
      const a = e.composedPath().find((n): n is HTMLAnchorElement => n instanceof HTMLAnchorElement);
      const href = a?.getAttribute("href") ?? "";
      if (href !== "#write-a-review" && href !== "#on-google") return;
      e.preventDefault();
      tell(href === "#on-google" ? "Sample reviews. On your site, this opens your reviews on Google." : "Sample reviews. On your site, this opens your Google review form.");
    },
    true,
  );
}
