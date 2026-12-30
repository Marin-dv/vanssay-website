/**
 * vanssay.net/all-reviews: the paid option of the Live Reviews Google component.
 * Sign in with Google → pick a business → check its reviews → pay → copy the code.
 * Server: products/reviews-framer/backend, routes/live.ts.
 *
 * Everything from the server is put on the page as text (h() never takes HTML).
 */
(function () {
  "use strict";
  if (window.top !== window) return; // never inside someone else's page

  const API = "https://api.vanssay.net/reviews-framer";
  const PRICE = "$50";
  const TOKEN = "vanssay.token"; // the site's one session key (assets/account.js)
  const SIGNIN = "vanssay.allReviews.signin";
  const PAYING = "vanssay.allReviews.paying";

  const box = (s) => ({
    get(k) { try { return s().getItem(k); } catch (e) { return null; } },
    set(k, v) { try { s().setItem(k, v); } catch (e) {} },
    del(k) { try { s().removeItem(k); } catch (e) {} },
  });
  const store = box(() => localStorage), tab = box(() => sessionStorage);

  const app = document.getElementById("app");
  const say = (t) => { document.getElementById("say").textContent = t; };
  let me = null; // GET /live/me
  let note = null; // { text, good } shown once, above the cards
  let timer = 0;

  // ---- Small helpers --------------------------------------------------------

  function h(tag, props, ...kids) {
    const el = tag === "svg" || tag === "path" ? document.createElementNS("http://www.w3.org/2000/svg", tag) : document.createElement(tag);
    for (const [k, v] of Object.entries(props || {})) {
      if (v == null || v === false) continue;
      if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
      else el.setAttribute(k, v === true ? "" : v);
    }
    el.append(...kids.flat(3).filter((x) => x != null && x !== false));
    return el;
  }
  const p = (...kids) => h("p", null, ...kids);
  const strong = (t) => h("strong", null, t);
  const a = (href, text, blank) => h("a", { href, ...(blank ? { target: "_blank", rel: "noopener" } : {}) }, text);
  const date = (iso) => new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
  const count = (n) => `${n.toLocaleString("en-US")} ${n === 1 ? "review" : "reviews"}`;
  const web = (u) => (/^https:\/\//.test(u || "") ? u : null);

  function starRow(rating) {
    const n = Math.round(rating);
    return h("span", { class: "stars", role: "img", "aria-label": `${rating} out of 5` },
      [1, 2, 3, 4, 5].map((i) => h("svg", { viewBox: "0 0 24 24", width: 18, height: 18, fill: "currentColor", class: i > n ? "off" : null }, h("path", { d: "M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01z" }))));
  }
  const googleMark = () => h("svg", { viewBox: "0 0 48 48", width: 20, height: 20, "aria-hidden": "true" },
    h("path", { fill: "#EA4335", d: "M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" }),
    h("path", { fill: "#4285F4", d: "M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" }),
    h("path", { fill: "#FBBC05", d: "M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" }),
    h("path", { fill: "#34A853", d: "M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" }));

  class Failure extends Error { constructor(status, code, message) { super(message); this.status = status; this.code = code; } }
  async function api(method, path, body) {
    const token = store.get(TOKEN);
    let r;
    try {
      r = await fetch(API + "/live" + path, {
        method,
        headers: { ...(token ? { authorization: "Bearer " + token } : {}), ...(body ? { "content-type": "application/json" } : {}) },
        body: body ? JSON.stringify(body) : undefined,
      });
    } catch (e) {
      throw new Failure(0, "offline", "We can't reach our server. Check your connection and try again.");
    }
    const d = await r.json().catch(() => ({}));
    if (r.status === 401) store.del(TOKEN);
    if (!r.ok) throw new Failure(r.status, d.code, r.status === 401 ? "You've been signed out. Sign in again." : d.error || "Something went wrong. Try again in a minute.");
    return d;
  }

  /** A button that waits for its work, and says what went wrong in place. */
  function button(label, cls, work, opts = {}) {
    const el = h("button", { type: "button", class: opts.link ? "link" : `btn ${cls || ""}`, "aria-label": opts.aria }, opts.icon, h("span", null, label));
    el.addEventListener("click", async () => {
      if (el.disabled) return;
      el.disabled = true;
      const text = el.lastChild;
      if (opts.busy) { text.textContent = opts.busy; say(opts.busy); }
      try { await work(el); } catch (err) {
        if (err.status === 401) { me = null; note = { text: err.message }; go(""); return; }
        note = { text: err.message };
        draw(true);
        return;
      }
      if (!opts.stay) { el.disabled = false; text.textContent = label; }
    });
    return el;
  }
  function copyButton(value, label, aria) {
    return button(label, "dark", async (el) => {
      try { await navigator.clipboard.writeText(value); } catch (e) { throw new Error("Your browser didn't let us copy. Select the text and copy it yourself."); }
      el.lastChild.textContent = "Copied"; say("Copied");
      await new Promise((r) => setTimeout(r, 1400));
    }, { aria });
  }

  // ---- Pieces of the page ---------------------------------------------------

  const STEPS = ["Sign in", "Pick your business", "Check your reviews", "Pay", "Paste the code"];
  function hero(step, title, lead, ...rest) {
    return h("div", { class: "hero" },
      step > 0 && h("ol", { class: "steps", "aria-label": "Steps" }, STEPS.map((s, i) => h("li", { class: i + 1 < step ? "done" : i + 1 === step ? "now" : null, "aria-current": i + 1 === step ? "step" : null }, h("i", null, String(i + 1)), h("span", null, s)))),
      h("h1", { tabindex: "-1" }, title), lead && h("p", { class: "lead" }, lead), rest);
  }
  const wait = (text) => h("section", { class: "card" }, h("div", { class: "wait" }, h("span", { class: "spin", "aria-hidden": "true" }), text));
  function who() {
    const back = location.hash && me.codes.length > 0;
    return h("div", { class: "who" },
      h("div", null, back ? h("button", { type: "button", class: "link", onclick: () => go("") }, "All your businesses") : h("span", null, "Signed in as " + me.email)),
      h("div", null,
        me.codes.some((c) => c.paid || c.ended) && h("button", { type: "button", class: "link", onclick: openPortal }, "Card, invoices and cancelling"),
        h("button", { type: "button", class: "link", onclick: signOut }, "Sign out")));
  }
  async function openPortal(e) {
    const el = e.currentTarget; el.disabled = true;
    try { location.assign((await api("POST", "/portal")).url); } catch (err) { note = { text: err.message }; draw(true); }
  }
  function signOut() { store.del(TOKEN); me = null; note = null; go(""); }

  // ---- Signing in -----------------------------------------------------------

  async function toGoogle(as) {
    const s = await api("POST", "/google/start", { as });
    tab.set(SIGNIN, JSON.stringify({ state: s.state, pollKey: s.pollKey, as, then: location.hash }));
    location.assign(s.url);
  }
  const googleButton = (cls) => button("Sign in with Google", cls || "white", () => toGoogle("owner"), { icon: googleMark(), busy: "Opening Google…", stay: true });

  const WHY = {
    denied: "You closed Google's screen before the end. Nothing was shared.",
    scope: "Google didn't give us your Business Profile. Sign in again and keep that box ticked.",
    email: "Google hasn't verified this account's email address yet. Verify it with Google, or use another account.",
  };
  /** Back from Google: #signin=…&ticket=… or #signin=…&error=… */
  async function comeBack(q) {
    history.replaceState(null, "", location.pathname);
    const started = JSON.parse(tab.get(SIGNIN) || "null");
    tab.del(SIGNIN);
    if (q.get("error")) { note = { text: WHY[q.get("error")] || "Google sign-in didn't finish. Try again in a minute." }; return started && started.as === "builder" ? "" : started ? started.then : ""; }
    if (!started || started.state !== q.get("signin")) { note = { text: "This sign-in was started in another tab. Sign in again here." }; return ""; }
    try {
      const r = await api("POST", "/google/finish", { state: started.state, pollKey: started.pollKey, ticket: q.get("ticket") });
      if (r.token) store.set(TOKEN, r.token);
    } catch (err) { note = { text: err.message }; return started.then; }
    if (started.as === "builder") return "#client";
    return started.then && started.then !== "#client" ? started.then : "#add";
  }

  function viewSignIn() {
    const top = hero(1, "Get all your Google reviews", "Sign in with the Google account that manages your business. You'll see your reviews before you pay anything.",
      h("div", { class: "row" }, googleButton()),
      h("p", { class: "fine" }, "Google will ask you to let Vanssay manage your Business Profile. It's the only permission Google has for this. We only read your reviews: we never post, reply or change anything."),
      me && h("p", { class: "fine" }, "You're signed in as " + me.email + ". ", h("button", { type: "button", class: "link", style: "color:#fff;padding:0", onclick: signOut }, "Sign out")));
    const [steps, ...text] = top.children;
    top.classList.add("split");
    top.replaceChildren(steps, h("div", null, text),
      h("a", { class: "demo", href: "https://live-reviews.framer.website/", target: "_blank", rel: "noopener" }, h("img", { src: "/assets/live-reviews/demo.jpg", alt: "Google reviews on a Framer page, shown by Live Reviews Google", width: 1488, height: 923 }), h("span", null, "See Live Reviews Google on a page")));
    return [
      top,
      h("div", { style: "height:14px" }),
      message(),
      h("div", { class: "two" },
        h("section", { class: "card" }, h("h2", null, "What you get"),
          p("One code for ", strong("Live Reviews Google"), ", the Framer component. Paste it and your site shows every review of your business, with customer photos and your replies."),
          p(`It's ${PRICE} a year for one business. `, a("/guides/all-google-reviews.html", "Read how it works"), ".")),
        h("section", { class: "card" }, h("h2", null, "Building the site for a client?"),
          p("You don't need their password. Sign in with your own Google account, and we'll give you a link to send them. For this we only ask Google for your email address."),
          h("div", { class: "row" }, me
            ? h("button", { type: "button", class: "btn", onclick: () => go("#client") }, "Get a link for my client")
            : button("Get a link for my client", "", () => toGoogle("builder"), { busy: "Opening Google…", stay: true })))),
    ];
  }

  // ---- Your businesses ------------------------------------------------------

  const find = (id) => me.codes.find((c) => c.id === id);
  function viewHome() {
    const item = (c) => {
      const open = (label, cls) => h("button", { type: "button", class: `btn small ${cls || ""}`, "aria-label": `${label}: ${c.name}`, onclick: () => go("#b=" + c.id) }, label);
      const again = () => button("Sign in with Google", "small dark", () => toGoogle("owner"), { stay: true });
      const [state, tone, line, act] =
        c.state === "no_business" ? ["No business", "warn", c.paid ? `Google was disconnected. This plan is paid until ${date(c.paidUntil)}: choose the business it's for.` : "Google was disconnected and this plan has ended.",
          c.paid && h("button", { type: "button", class: "btn small dark", onclick: () => go("#add=" + c.id) }, "Choose the business")]
        : c.state === "reconnect" ? ["Google access lost", "warn", "Your Google account no longer lets us read these reviews, so we deleted our copy. Sign in again to bring them back.", again()]
        : c.paid ? ["Active", "good", `${count(c.business.totalReviewCount)}.${c.paidUntil ? ` Paid until ${date(c.paidUntil)}.` : ""}`, open("Show the code", "dark")]
        : c.ended ? ["Ended", "warn", `${count(c.business.totalReviewCount)}. Pay again before ${date(c.keepUntil)} and your code stays the same.`, open("Pay again", "dark")]
        : ["Not paid yet", "", `${count(c.business.totalReviewCount)}. We keep it for you until ${date(c.keepUntil)}.`, open("Check and pay", "dark")];
      return h("li", null, h("div", { class: "t" }, h("h3", null, c.name, h("span", { class: "state " + tone }, state)), c.business && c.business.address && p(c.business.address), p(line)), act);
    };
    return [
      hero(0, me.codes.length === 1 ? "Your business" : "Your businesses", null,
        h("div", { class: "row" }, h("button", { type: "button", class: "btn white", onclick: () => go("#add") }, "Add a business"), h("button", { type: "button", class: "btn ghost", onclick: () => go("#client") }, "Links for clients"))),
      who(), message(),
      h("section", { class: "card" }, h("ul", { class: "list first" }, me.codes.map(item))),
      accounts(),
    ];
  }

  function accounts() {
    if (!me.connections.length) return null;
    return h("section", { class: "card" }, h("h2", null, "Connected Google accounts"),
      p("Disconnect one and we give up the access and delete the reviews we stored from it, straight away."),
      h("ul", { class: "list" }, me.connections.map((c) => h("li", null, h("div", { class: "t" }, h("h3", null, c.googleEmail || "Google account"), c.status !== "ok" && p("Google no longer lets us read this account. Sign in again to fix it.")),
        disconnectButton(c)))));
  }
  function disconnectButton(c) {
    const wrap = h("div", { class: "row", style: "margin:0" });
    const ask = () => wrap.replaceChildren(h("button", { type: "button", class: "btn small", "aria-label": "Disconnect " + c.googleEmail, onclick: sure }, "Disconnect"));
    const sure = () => {
      const paid = me.codes.filter((x) => x.paid && x.state !== "no_business").length;
      wrap.replaceChildren(h("span", { style: "font-size:16px" }, paid ? "Your site goes back to five reviews, and your plan keeps running. Disconnect?" : "Delete its reviews and disconnect?"),
        button("Yes, disconnect", "small dark", async () => { await api("POST", `/connections/${c.id}/disconnect`); await load(); note = { text: `${c.googleEmail} is disconnected and its reviews are deleted.${paid ? " To stop the yearly payment too, use “Card, invoices and cancelling”." : ""}`, good: true }; go(me.codes.length ? "" : location.hash); }, { stay: true }),
        h("button", { type: "button", class: "btn small", onclick: ask }, "Keep it"));
      wrap.children[1].focus();
    };
    ask();
    return wrap;
  }

  // ---- Picking a business ---------------------------------------------------

  function viewAdd(forCode) {
    const plan = forCode && find(forCode);
    if (!me.connections.length) return viewSignIn();
    const lists = me.connections.map((c) => {
      const body = h("div", null, h("div", { class: "wait", style: "margin-top:18px" }, h("span", { class: "spin", "aria-hidden": "true" }), "Asking Google for the list…"));
      const again = (text) => body.replaceChildren(p(text), h("div", { class: "row" }, googleButton("dark")));
      if (c.status !== "ok") again("Google no longer lets us read this account. Sign in again.");
      else api("GET", `/connections/${c.id}/locations`).then(({ locations }) => {
        if (!locations.length) return body.replaceChildren(p("This Google account doesn't manage any business. Sign in with the account that is an owner or manager of the business. You can check on ", a("https://business.google.com/locations", "your Business Profiles", true), "."));
        body.replaceChildren(h("ul", { class: "list" }, locations.map((l) => {
          const known = l.codeId && find(l.codeId);
          return h("li", null, h("div", { class: "t" }, h("h3", null, l.title), l.address && p(l.address), !l.verified && p("Google hasn't verified this business yet, so it doesn't share its reviews.")),
            l.verified && (known && !plan
              ? h("button", { type: "button", class: "btn small", "aria-label": "Open " + l.title, onclick: () => go("#b=" + known.id) }, "Already added")
              : !known && button("Choose", "small dark", async () => {
                  const r = await api("POST", "/businesses", { connectionId: c.id, location: l.name, ...(plan ? { codeId: plan.id } : {}) });
                  await load(); go("#b=" + r.id);
                }, { busy: "Getting the reviews…", stay: true, aria: "Choose " + l.title })));
        })));
      }, (err) => (err.code === "reconnect" ? again(err.message) : body.replaceChildren(p(err.message), h("div", { class: "row" }, h("button", { type: "button", class: "btn", onclick: () => draw() }, "Try again")))));
      return h("section", { class: "card" }, h("h2", null, c.googleEmail || "Google account"), body);
    });
    return [
      hero(2, plan ? "Which business is this plan for?" : "Pick your business", plan ? "Your plan is already paid. Pick the business and your code works again." : "Pick the one whose reviews you want on your site. More than one location? Each location has its own plan and its own code."),
      who(), message(), lists,
      h("section", { class: "card flat" }, h("h3", null, "Not in the list?"), p("Sign in with another Google account, or ", h("button", { type: "button", class: "link", style: "font-size:inherit;padding:0", onclick: () => go("#client") }, "send a link"), " to the person who manages it."),
        h("div", { class: "row" }, button("Use another Google account", "", () => toGoogle("owner"), { icon: googleMark(), busy: "Opening Google…", stay: true }))),
    ];
  }

  // ---- One business: check, pay, code ----------------------------------------

  function review(r) {
    const name = r.author.name || "A Google user";
    const letter = () => h("span", { class: "face", "aria-hidden": "true" }, name.trim()[0].toUpperCase());
    const face = web(r.author.photoUrl) ? h("img", { class: "face", src: r.author.photoUrl, alt: "", width: 40, height: 40, loading: "lazy", referrerpolicy: "no-referrer" }) : letter();
    if (face.tagName === "IMG") face.addEventListener("error", () => face.replaceWith(letter()));
    return h("article", { class: "rev" },
      h("header", null, face, h("div", null, h("div", { class: "by" }, name), h("div", { class: "on" }, starRow(r.rating), date(r.createdAt)))),
      r.text ? p(r.text) : h("p", { class: "none" }, "Stars only, no text."),
      r.media.length > 0 && h("div", { class: "photos" }, r.media.slice(0, 6).map((m) => h("img", { src: m.thumbnailUrl, alt: `Photo from ${name}`, width: 104, height: 78, loading: "lazy", referrerpolicy: "no-referrer" }))),
      r.reply && h("div", { class: "reply" }, h("strong", null, "Your reply"), p(r.reply.text)));
  }

  function viewBusiness(c) {
    if (c.state !== "ok") return viewHome();
    if (c.paid) return viewCode(c);
    const reviews = h("div", { class: "revs" }, h("div", { class: "wait" }, h("span", { class: "spin", "aria-hidden": "true" }), "Getting the latest reviews…"));
    const again = h("p", null);
    api("GET", `/codes/${c.id}/preview`).then((d) => {
      reviews.replaceChildren(...(d.reviews.length ? d.reviews.map(review) : [p("This business has no reviews yet. New ones will show up by themselves.")]));
      if (c.business.totalReviewCount > d.reviews.length && d.reviews.length) again.textContent = `These are the latest ${d.reviews.length}. Your site can show the others too.`;
    }, (err) => reviews.replaceChildren(p(err.message)));
    return [
      hero(3, "Are these your reviews?", "Have a look before you pay. If it's not the business you meant, pick another one."),
      who(), message(),
      h("div", { class: "check" },
        h("section", { class: "card" }, h("h2", null, c.name), c.business.address && p(c.business.address),
          h("div", { class: "score" }, c.business.totalReviewCount > 0 && [h("b", null, c.business.averageRating.toFixed(1)), starRow(c.business.averageRating)], h("span", null, count(c.business.totalReviewCount) + " on Google")), again, reviews),
        h("aside", { class: "pay" }, h("b", null, PRICE + " a year"), p("For all the reviews of this one business."),
          button(c.ended ? "Pay again" : "Yes, continue to payment", "white", async () => { const r = await api("POST", `/codes/${c.id}/checkout`); tab.set(PAYING, c.id); location.assign(r.url); }, { busy: "Opening the payment page…", stay: true }),
          h("ul", null, h("li", null, c.ended ? "Your code stays the same" : "You get your code right after"), h("li", null, "Renews every year until you cancel"), h("li", null, "Full refund during the first 7 days")),
          h("p", { style: "font-size:15px" }, "Payment by Stripe. By paying you accept our ", a("/terms.html", "terms"), "."),
          h("button", { type: "button", class: "link", onclick: () => go("#add") }, "Pick another business"),
          h("br"), button("Remove this business", "", async () => { await api("DELETE", `/codes/${c.id}`); await load(); note = { text: `${c.name} is removed and its reviews are deleted.`, good: true }; go(me.codes.length ? "" : "#add"); }, { stay: true, link: true }))),
    ];
  }

  function viewCode(c) {
    const just = tab.get(PAYING) === c.id;
    if (just) tab.del(PAYING);
    return [
      hero(5, just ? "It's paid. Here's your code." : c.name, just ? `Now show all the reviews of ${c.name} on your site.` : null),
      who(), message(),
      h("section", { class: "card" }, h("h2", null, "Your reviews code"),
        h("div", { class: "code" }, h("code", null, c.code), copyButton(c.code, "Copy the code")),
        p("It only opens the reviews, so it's fine that it sits in your published page. You'll find it again here, any time you sign in.")),
      h("section", { class: "card" }, h("h2", null, "Paste it in Framer"),
        h("ol", { class: "how" },
          h("li", null, "Select ", strong("Live Reviews Google"), " on your page and set ", strong("Source"), " to ", strong("All reviews"), "."),
          h("li", null, "Paste your code into ", strong("Reviews code"), ". Your own reviews show up on the canvas."),
          h("li", null, "Set ", strong("Max reviews"), " to the number you want."),
          h("li", null, "Publish your site.")),
        p(strong("We recommend a backup."), " Do the ", h("a", { href: "/guides/live-reviews-google.html" }, "free setup"), " too, and keep its API key and Place ID in the component. If our server is ever down, your site still shows five reviews straight from Google.")),
      h("section", { class: "card" }, h("h2", null, "This plan"),
        h("ul", null, h("li", null, c.name + (c.business.address ? ", " + c.business.address : "")),
          h("li", null, `${count(c.business.totalReviewCount)}, ${c.business.averageRating.toFixed(1)} out of 5${c.business.lastSyncedAt ? `. Last read from Google on ${date(c.business.lastSyncedAt)}` : ""}`),
          h("li", null, c.paidUntil ? `Paid until ${date(c.paidUntil)}` : "Paid")),
        h("div", { class: "row" }, h("button", { type: "button", class: "btn", onclick: openPortal }, "Card, invoices and cancelling"), h("button", { type: "button", class: "btn", onclick: () => go("#add") }, "Add another business"))),
    ];
  }

  /** Back from Stripe: its message to our server can take a few seconds. */
  async function confirmPayment() {
    history.replaceState(null, "", location.pathname);
    const id = tab.get(PAYING);
    app.replaceChildren(hero(4, "Payment received", "We're getting your code. This takes a few seconds."), h("div", { style: "height:14px" }), wait("Waiting for Stripe to confirm…"));
    for (let i = 0; i < 25; i++) {
      await load(true);
      const c = id ? find(id) : me.codes.find((x) => x.paid);
      if (!c || c.paid) return id && c ? "#b=" + c.id : "";
      await new Promise((r) => setTimeout(r, i < 5 ? 1200 : 2500));
    }
    note = { text: "Stripe is taking longer than usual to confirm. Reload this page in a few minutes. If your code still isn't here, write to support@vanssay.net: your payment is safe." };
    return "";
  }

  // ---- Links for clients ----------------------------------------------------

  function viewClient() {
    const links = me.invites.map((i) => h("li", { style: "display:block" },
      h("div", { class: "field", style: "margin-top:0" }, h("input", { readonly: true, value: i.url, "aria-label": "Link for your client", onfocus: (e) => e.target.select() }), copyButton(i.url, "Copy the link"),
        button("Cancel it", "", async () => { await api("DELETE", "/invites/" + i.id); await load(); draw(true); }, { stay: true, aria: "Cancel this link" })),
      p(`Works once, until ${date(i.expiresAt)}.`)));
    const others = me.connections.filter((c) => c.googleEmail !== me.email);
    // Someone may be signing in right now: look again every few seconds.
    clearTimeout(timer);
    const seen = JSON.stringify([me.connections, me.invites]);
    const look = async () => {
      if (location.hash !== "#client" || !me) return;
      if (!document.hidden) { try { await load(); } catch (e) {} }
      if (me && location.hash === "#client") { if (JSON.stringify([me.connections, me.invites]) !== seen) draw(true); else timer = setTimeout(look, 8000); }
    };
    if (me.invites.length) timer = setTimeout(look, 8000);
    return [
      hero(0, "Your client signs in, you do the rest", "Send this link to the person who manages the business on Google. They sign in on their own computer. You never see their password."),
      who(), message(),
      others.length > 0 && h("section", { class: "card" }, h("h2", null, "They've signed in"),
        h("ul", null, others.map((c) => h("li", null, c.googleEmail))),
        h("div", { class: "row" }, h("button", { type: "button", class: "btn dark", onclick: () => go("#add") }, "Pick the business"))),
      h("section", { class: "card" }, h("h2", null, links.length ? "Your links" : "Make a link"),
        links.length ? h("ul", { class: "list" }, links) : p("It works once and lasts 7 days. Send it however you like."),
        links.length > 0 && p("When your client has signed in, their account shows up on this page."),
        h("div", { class: "row" }, button(links.length ? "Make another link" : "Make a link", links.length ? "" : "dark", async () => { await api("POST", "/invites"); await load(); draw(true); }, { stay: true }))),
      h("section", { class: "card" }, h("h2", null, "What your client sees"),
        p("A page with your email address on it, so they know who's asking, and a Google sign-in button. Google tells them the access is for Vanssay. They can take it back at any time in their Google account."),
        p("You'll see their Google email address and the businesses it manages, to pick the right one. Then you check the reviews, pay and get the code.")),
    ];
  }

  // ---- Drawing --------------------------------------------------------------

  function message() {
    if (!note) return null;
    const el = h("div", { class: "msg" + (note.good ? " good" : ""), role: "alert" }, note.text);
    note = null;
    return el;
  }
  async function load(fresh) { me = await api("GET", "/me" + (fresh ? "?fresh=1" : "")); }

  function draw(keep) {
    clearTimeout(timer);
    const [at, id] = location.hash.slice(1).split("=");
    const y = window.scrollY;
    const view = !me ? viewSignIn()
      : at === "client" ? viewClient()
      : at === "add" ? viewAdd(id)
      : at === "b" && find(id) ? viewBusiness(find(id))
      : me.codes.length ? viewHome()
      : me.connections.length ? viewAdd()
      : viewSignIn();
    app.replaceChildren(...view.flat(2).filter(Boolean));
    if (keep) return window.scrollTo(0, y);
    window.scrollTo(0, 0);
    if (drawn) app.querySelector("h1").focus({ preventScroll: true });
    drawn = true;
  }
  let drawn = false;
  function go(hash) {
    if (location.hash === hash || (!hash && !location.hash)) return draw();
    if (hash) location.hash = hash; // hashchange draws
    else { history.pushState(null, "", location.pathname); draw(); }
  }
  window.addEventListener("hashchange", () => draw());
  window.addEventListener("popstate", () => draw());
  // Back from Google or Stripe with the browser's Back button: buttons left waiting start over.
  window.addEventListener("pageshow", (e) => { if (e.persisted) location.reload(); });

  (async () => {
    const q = new URLSearchParams(location.hash.slice(1));
    let to = null;
    if (q.get("signin")) to = await comeBack(q);
    if (store.get(TOKEN)) {
      try {
        if (new URLSearchParams(location.search).get("paid")) to = await confirmPayment();
        else await load();
      } catch (err) { me = null; note = { text: err.message }; }
    }
    if (location.search) history.replaceState(null, "", location.pathname + location.hash);
    if (to) history.replaceState(null, "", location.pathname + to);
    draw();
  })();
})();
