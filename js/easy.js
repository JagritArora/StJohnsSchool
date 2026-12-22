/* The simple layer over every signed-in page, built for people who don't use apps much.
   - Home answers first: the day in plain lines, then what is left to do, then big buttons.
   - The menu is always in view: words along the top on a computer, the bar at the foot on a phone.
   - "Ask" sits in the top bar, so nothing floats over what is being read.
   - Anything that isn't needed every day waits inside a row that opens in place (details.fold).
   Load after hub.js and demo.js, before the page's own script; js/case.js still loads last. */
(() => {
  const S = window.SJS; if (!S) return;
  document.body.classList.add("sv");
  const $ = (q, el = document) => el.querySelector(q), $$ = (q, el = document) => [...el.querySelectorAll(q)];
  const esc = (t) => S.esc(String(t ?? ""));
  const ic = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const CHEV = ic('<path d="M9 6l6 6-6 6"/>'), TICK = ic('<path d="M5 12.5l4.5 4.5L19 7.5"/>');
  S.easy = { ic, CHEV, TICK };

  // ---------- Home: the day in plain lines ----------
  // rows: [{ icon, tone, t (html), sub (html), go, bar (0–100: how far through) }]
  S.facts = (rows) => `<div class="sv-facts">${rows.filter(Boolean).map((x) => {
    const tag = x.go ? "button" : "div";
    return `<${tag}${x.go ? ` type="button" data-go="${x.go}"` : ""} class="sv-fact" style="--c:var(--${x.tone || "royal"})"><span class="sv-fi">${ic(x.icon)}</span><span class="sv-ft"><b>${x.t}</b>${x.sub ? `<span>${x.sub}</span>` : ""}${x.bar != null ? `<i class="sv-fb" aria-hidden="true"><i style="width:${Math.max(2, Math.min(100, x.bar)).toFixed(1)}%"></i></i>` : ""}</span>${x.go ? CHEV : ""}</${tag}>`;
  }).join("")}</div>`;

  // ---------- Home: what is left to do ----------
  // items: as for S.setNeeds. The first three show; the rest are one tap away.
  let all = false;
  S.todo = (box, items, { empty = "Nothing to do right now.", max = 3 } = {}) => {
    if (!box) return;
    box._todo = [items, { empty, max }];
    if (!items.length) { S.paint(box, `<div class="card sv-todo clear"><span class="sv-ok">${TICK}</span><div><h2>All done</h2><p>${empty}</p></div></div>`); return; }
    const row = (x) => `<button type="button" class="sv-do"${x.go ? ` data-go="${x.go}"` : ""}${x.attrs || ""} style="--c:var(--${{ red: "accent", warn: "gold" }[x.tone] || x.tone || "royal"})"><span class="sv-fi">${x.icon ? ic(x.icon) : esc(x.n)}</span><span class="sv-dt"><b>${x.t}</b><span>${x.when ? `<em>${x.when}</em>` : x.sub || ""}</span></span><span class="sv-da">${x.act || "Open"}</span></button>`;
    S.paint(box, `<div class="card sv-todo"><div class="card-h"><h2>To do</h2><span class="sv-n">${items.length}</span></div>${items.slice(0, all ? 99 : max).map(row).join("")}${items.length > max ? `<button type="button" class="sv-more" data-todo-all aria-expanded="${all}">${all ? "Show fewer" : `Show ${items.length - max} more`}</button>` : ""}</div>`);
  };
  document.addEventListener("click", (e) => { const b = e.target.closest("[data-todo-all]"); if (!b) return; all = !all; $$(".sv-todo").forEach((c) => { const box = c.parentElement; if (box._todo) S.todo(box, ...box._todo); }); });

  // ---------- Home: big buttons, and small ones for the rest ----------
  // tiles: [{ go, icon, tone, name, line (html), count, flag }]
  S.bigTiles = (tiles) => `<div class="sv-tiles" style="--n:${tiles.length}">${tiles.map((t) => `<button type="button" class="sv-tile${t.flag ? " flag" : ""}" data-go="${t.go}" style="--c:var(--${t.tone || "royal"})"><span class="sv-fi">${ic(t.icon)}</span>${t.count ? `<span class="count">${t.count}</span>` : ""}<b>${t.name}</b><span class="sv-tl">${t.line || ""}</span></button>`).join("")}</div>`;
  S.launch = (title, items) => !items.length ? "" : `<h2 class="sv-h">${title}</h2><div class="sv-apps">${items.map((t) => `<button type="button" class="sv-app" data-go="${t.go}"${t.attrs || ""} style="--c:var(--${t.tone || "slate"})"><span class="sv-fi">${ic(t.icon)}${t.count ? `<span class="count">${t.count}</span>` : ""}</span><b>${t.name}</b></button>`).join("")}</div>`;

  // ---------- Home: what is coming up ----------
  // Holidays, school dates, exam papers, notices and fees for this person, soonest first.
  const iso = (d) => S.iso(d);
  function upcoming(days) {
    const from = S.todayKey, to = iso(S.addDays(S.today, days)), out = [], par = !!S.me && !S.staff, st = S.staff || {};
    const add = (d, tone, t, sub, go) => { if (d >= from && d <= to && !out.some((x) => x.d === d && x.t === t)) out.push({ d, tone, t, sub, go }); };
    let last = null;
    Object.entries(S.HOLIDAYS || {}).filter(([k]) => k >= from).sort(([a], [b]) => (a < b ? -1 : 1)).forEach(([k, v]) => {
      if (last && last.t === v && (new Date(k) - new Date(last.to)) / 864e5 <= 3) { last.to = k; last.sub = `School closed until ${S.fmt(k, { day: "numeric", month: "short" })}`; return; }
      last = { d: k, to: k, tone: "slate", t: v, sub: "School closed" }; if (k <= to) out.push(last);
    });
    const G = par ? S.groupOf(S.me) : null, mine = par && S.examsFor ? S.examsFor(S.me) : [];
    mine.filter((e) => e.published).forEach((e) => { const p = (e.papers[G] || []).filter((x) => x.date >= from).sort((a, b) => (a.date < b.date ? -1 : 1))[0]; if (p) add(p.date, "accent", `${p.subj} paper`, e.name, "results/datesheets"); });
    (S.CALENDAR || []).filter(([, t]) => !par || !/\(X|XII\)/.test(t) || /^(X|XII)$/.test(S.me.cls)).forEach(([k, t]) => { if (!(par && mine.some((e) => t.startsWith(e.name)))) add(k, "royal", t, "", par ? "" : ""); });
    (par ? S.noticesFor(S.me) : S.state.notices || []).filter((n) => n.date && n.date > from).forEach((n) => { const h = (S.HOLIDAYS || {})[n.date]; if (!h) add(n.date, n.tag === "PTM" ? "gold" : "teal", n.title, "", par ? "homework/notices" : ""); });
    if (par) S.kidFees(S.kidKey).filter((f) => !f.paid).forEach((f) => add(f.due, "gold", `${f.q.split(" · ")[0]} fee due`, "", "fees"));
    else if (st.role === "teacher") (st.sections || []).forEach((k) => (S.secState(k).homework || []).filter((h) => h.by === st.name).forEach((h) => add(h.due, "gold", `Homework due: ${S.secName ? S.secName(k) : k}`, h.title, "homework")));
    else if (S.FEE_NOW) add(S.FEE_NOW.due, "gold", `${S.FEE_NOW.q} fees due`, "", "fees");
    return out.sort((a, b) => (a.d < b.d ? -1 : 1));
  }
  let nextAll = false;
  S.comingUp = () => {
    const box = $("#sv-next"); if (!box) return;
    const xs = upcoming(75), N = 3, par = !!S.me && !S.staff, cal = par || (S.staff || {}).role === "teacher";
    const inDays = (d) => { const n = Math.round((new Date(d + "T00:00") - S.today) / 864e5); return n === 0 ? "Today" : n === 1 ? "Tomorrow" : n < 14 ? `In ${n} days` : S.fmt(d, { weekday: "long" }); };
    S.paint(box, `<div class="card sv-next"><div class="card-h"><h2>Coming up</h2>${cal ? `<button type="button" class="link-btn right" data-wk-cal>Add to my calendar</button>` : ""}</div>${xs.length ? xs.slice(0, nextAll ? 20 : N).map((x) => `<${x.go ? `button type="button" data-go="${x.go}"` : "div"} class="sv-nx"><time datetime="${x.d}" style="--c:var(--${x.tone})"><b>${S.fmt(x.d, { day: "numeric" })}</b><span>${S.fmt(x.d, { month: "short" })}</span></time><span class="sv-dt"><b>${esc(x.t)}</b><span>${inDays(x.d)}${x.sub ? ` · ${esc(x.sub)}` : ""}</span></span></${x.go ? "button" : "div"}>`).join("") : `<p class="muted">Nothing planned in the next few weeks.</p>`}${xs.length > N ? `<button type="button" class="sv-more" data-next-all aria-expanded="${nextAll}">${nextAll ? "Show fewer" : `Show ${Math.min(20, xs.length) - N} more`}</button>` : ""}</div>`);
  };
  document.addEventListener("click", (e) => { if (e.target.closest("[data-next-all]")) { nextAll = !nextAll; S.comingUp(); } });

  // ---------- Rows that open in place ----------
  S.openFolds = (el) => { for (let d = el && el.closest("details.fold:not([open])"); d; d = d.parentElement && d.parentElement.closest("details.fold:not([open])")) d.open = true; };
  if (S.landed) { const plain = S.landed; S.landed = (el, ...a) => { if (el) S.openFolds(el); return plain(el, ...a); }; }
  // Something drawn while its row was shut is measured again once it opens.
  document.addEventListener("toggle", (e) => { const d = e.target; if (d.matches && d.matches("details.fold") && d.open) dispatchEvent(new Event("scroll")); }, true);

  // ---------- One plain result card ----------
  // The latest test, how it went in one word, and each subject. Other tests are one tap away.
  // o: { data (S.journeyClass), cls, only, foot (html), sel } — box._pick keeps the chosen test.
  S.resultCard = (box, me, o = {}) => {
    if (!box) return null;
    const { nodes, subs } = o.data || S.journey(me, o.only ? { only: o.only } : {});
    box._rc = [me, o];
    const got = nodes.filter((n) => n.overall != null), wait = nodes.find((n) => n.status === "pending" && n.overall == null) , next = nodes.find((n) => ["next", "on"].includes(n.status));
    const when = (n) => S.fmt(n.from, { day: "numeric", month: "long" });
    if (!got.length) { S.paint(box, `<div class="card sv-res none"><h2>No results yet</h2><p>${next ? `The first is ${esc(next.name)}, from ${when(next)}. ` : ""}Marks show here as soon as they are out.</p></div>`); return null; }
    const cur = got.find((n) => n.id === box._pick) || got.find((n) => n.id === o.sel) || got[got.length - 1], i = got.indexOf(cur), prev = got[i - 1];
    const w = S.word(cur.overall), d = prev ? cur.overall - prev.overall : null, rows = subs.filter((x) => cur.marks[x]).map((x) => ({ x, m: cur.marks[x], v: cur.pct[x] })).sort((a, b) => (b.v ?? -1) - (a.v ?? -1));
    const mk = rows.filter((r) => r.v != null), best = mk[0], low = mk[mk.length - 1];
    const tone = (v) => ({ a: "green", b: "teal", c: "gold", d: "accent" })[S.word(v).t];
    S.paint(box, `<div class="card sv-res">
      ${got.length > 1 ? `<div class="sv-pills" role="group" aria-label="Choose a test">${got.map((n) => `<button type="button" data-res="${n.id}" aria-pressed="${n === cur}"${n === cur ? ' class="on"' : ""}>${esc(n.short)}</button>`).join("")}</div>` : ""}
      <div class="sv-big">${S.ringHTML(cur.overall, { tone: `var(--${tone(cur.overall)})`, text: `${cur.overall}%` })}<div><h2>${esc(cur.name)}</h2><p class="sv-word" style="--c:var(--${tone(cur.overall)})">${o.cls ? "Class average: " : ""}${w.w}</p>${d == null ? "" : `<p class="sv-vs">${d === 0 ? `Same as ${esc(prev.name)}` : `<b class="${d > 0 ? "up" : "dn"}">${d > 0 ? "▲" : "▼"} ${Math.abs(d)}</b> ${d > 0 ? "more" : "less"} than ${esc(prev.name)}`}</p>`}</div></div>
      ${mk.length > 2 ? `<div class="sv-two"><p><span>Best in</span><b>${esc(best.x)}</b></p><p><span>${low.v >= 61 ? "Lowest in" : "Needs help in"}</span><b>${esc(low.x)}</b></p></div>` : ""}
      <div class="sv-subs">${rows.map((r) => `<div class="sv-sub"><span>${esc(r.x)}</span>${r.m.ab ? `<i></i><b>Absent</b>` : r.v == null ? `<i></i><b class="muted">Being marked</b>` : `<i style="--c:var(--${tone(r.v)})"><i style="width:${r.v}%"></i></i><b>${o.cls ? `${r.v}%` : `${r.m.v}<small>/${r.m.of}</small>`}</b>`}</div>`).join("")}</div>
      ${wait || next ? `<p class="sv-note">${wait ? `${esc(wait.name)}: marks are on the way. ` : ""}${next ? `Next: ${esc(next.name)}, ${next.status === "on" ? "on now" : `from ${when(next)}`}.` : ""}</p>` : ""}
      ${o.foot || ""}</div>`);
    const on = $(".sv-pills .on", box); if (on) on.parentElement.scrollLeft = on.offsetLeft - on.parentElement.clientWidth / 2 + on.clientWidth / 2;
    return cur;
  };
  document.addEventListener("click", (e) => { const b = e.target.closest("[data-res]"); if (!b) return; const box = b.closest(".sv-res").parentElement; box._pick = b.dataset.res; S.resultCard(box, ...box._rc); if (S.onJourneyPick) S.onJourneyPick(b.dataset.res); });

  // ---------- Around the page: the menu, the demo bar, the top bar, the page tabs ----------
  // S.NAV: [[page, name, icon]] in order; S.NAV_MORE: the rest, under "More".
  const nav = () => {
    const pb = $(".pbar"), items = S.NAV || []; if (!pb || !items.length) return;
    const more = S.NAV_MORE || [], b = ([k, l]) => `<button type="button" data-go="${k}">${esc(l)}<span class="count" data-count="${k}" hidden></span></button>`;
    $(".pbar-brand", pb).insertAdjacentHTML("afterend", `<nav class="sv-nav" aria-label="Pages">${items.map(b).join("")}${more.length ? `<details class="sv-mn"><summary>More</summary><div>${more.map(b).join("")}</div></details>` : ""}</nav>`);
    document.addEventListener("click", (e) => { const m = $(".sv-mn[open]"); if (m && (!m.contains(e.target) || e.target.closest("[data-go]"))) m.open = false; });
    document.addEventListener("keydown", (e) => { const m = $(".sv-mn[open]"); if (m && e.key === "Escape") { m.open = false; $("summary", m).focus(); } });
  };
  const ask = () => {
    const r = $(".pbar-r"), fab = $(".ai-fab"); if (!r || !fab) return;
    r.insertAdjacentHTML("afterbegin", `<button type="button" class="sv-ask" aria-label="${esc(fab.getAttribute("aria-label") || "Ask")}">${ic('<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3h11A2.5 2.5 0 0 1 20 5.5v8a2.5 2.5 0 0 1-2.5 2.5H10l-4.5 4v-4A1.5 1.5 0 0 1 4 14.5z"/><path d="M9.8 7.7a2.3 2.3 0 1 1 3.2 2.1c-.6.3-1 .8-1 1.4v.3M12 13.6v.01"/>')}<span>Ask</span></button>`);
    $(".sv-ask", r).addEventListener("click", (e) => { e.stopPropagation(); fab.click(); });
  };
  // The prototype bar: one thin row. Its links to the other views wait under ⋯.
  const demo = () => {
    const bar = $(".proto-bar"), ctl = bar && $(".demo-ctl", bar); if (!ctl) return;
    const links = $$("a", bar).map((a) => `<a href="${esc(a.getAttribute("href"))}"${a.target ? ` target="${a.target}"` : ""}>${esc(a.textContent)}</a>`).join("");
    const who = $(".dm-who", ctl), ph = $('[data-demo="phase"]', ctl).closest(".dm");
    bar.innerHTML = `<b>Demo</b>`; bar.classList.add("sv-demo"); bar.append(who, ph);
    bar.insertAdjacentHTML("beforeend", `<details class="sv-dm"><summary aria-label="More demo links">⋯</summary><div>${links}</div></details>`);
    document.addEventListener("click", (e) => { const m = $(".sv-dm[open]"); if (m && !m.contains(e.target)) m.open = false; });
  };
  // Tabs keep their words; a number shows only where something is waiting.
  const WAITS = /^(hs-hw|hs-nt|ms-chat|ms-forms|ms-ptm|ms-msgs|tb-)/;
  const badges = () => $$(".ptabs .hs-ring").forEach((r) => {
    const t = (r.firstElementChild || {}).textContent || "", n = /^\d+$/.test(t.trim()) && !r.classList.contains("clear") && (r.dataset.wait === "1" || WAITS.test(r.id)) && r.dataset.wait !== "0";
    if (r.classList.contains("n") !== n) r.classList.toggle("n", n);
  });
  // A page head keeps one main button; the ones used now and then wait under ⋯.
  const heads = () => $$(".topbar > .right").forEach((r) => {
    const xs = $$("[data-more], .up-btn", r); if (!xs.length) return;
    r.insertAdjacentHTML("beforeend", `<details class="sv-hm"><summary aria-label="More options">${ic('<path d="M5 12h.01M12 12h.01M19 12h.01" stroke-width="3"/>')}</summary><div></div></details>`);
    const m = r.lastElementChild; m.lastElementChild.append(...xs);
    const live = () => (m.hidden = !xs.some((b) => !b.hidden)); live(); xs.forEach((b) => new MutationObserver(live).observe(b, { attributes: true, attributeFilter: ["hidden"] }));
    m.addEventListener("click", (e) => { if (e.target.closest("div > button")) setTimeout(() => (m.open = false)); });
  });
  document.addEventListener("click", (e) => $$(".sv-hm[open]").forEach((m) => { if (!m.contains(e.target)) m.open = false; }));
  document.addEventListener("keydown", (e) => { const m = $(".sv-hm[open]"); if (m && e.key === "Escape") { m.open = false; $("summary", m).focus(); } });
  document.addEventListener("DOMContentLoaded", () => {
    nav(); demo(); ask(); heads(); badges();
    $$(".ptabs").forEach((p) => new MutationObserver(badges).observe(p, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ["class"] }));
    const v = (location.hash.slice(1) || S.HOME || "").split("/")[0]; $$(".sv-nav [data-go]").forEach((b) => b.classList.toggle("active", b.dataset.go.split("/")[0] === v));
    S.comingUp();
  });
  // The menu keeps up with the page being read.
  document.addEventListener("sjs:view", (e) => { const v = e.detail; setTimeout(() => { $$(".sv-nav [data-go], .bottom-nav [data-go]").forEach((b) => { const on = b.dataset.go.split("/")[0] === v; b.classList.toggle("active", on); on ? b.setAttribute("aria-current", "page") : b.removeAttribute("aria-current"); }); const m = $(".sv-mn"); if (m) m.classList.toggle("active", !!$("[data-go].active", m)); S.comingUp(); }, 0); });
})();
