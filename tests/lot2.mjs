// Tests du lot 2 (Hudhud 2.0) : révision intelligente (répétitions espacées), erreurs reproposées, migration.
// Lancer : node tests/lot2.mjs   (Playwright et Chromium doivent être installés)
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const server = http.createServer((req, res) => {
  const f = path.join(root, decodeURIComponent(req.url.split("?")[0]).replace(/\/$/, "/index.html"));
  if (!f.startsWith(root) || !fs.existsSync(f)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { "content-type": f.endsWith(".html") ? "text/html; charset=utf-8" : f.endsWith(".js") ? "text/javascript" : "application/octet-stream" });
  fs.createReadStream(f).pipe(res);
}).listen(0);
const URL0 = `http://127.0.0.1:${server.address().port}/index.html`;

let fails = 0;
const check = (name, ok, extra = "") => { console.log(`${ok ? "OK  " : "FAIL"} ${name}${extra ? " — " + extra : ""}`); if (!ok) fails++; };
const browser = await chromium.launch();
const errors = [];
async function openWith(seed, viewport = { width: 820, height: 1180 }) {
  const ctx = await browser.newContext({ viewport });
  const page = await ctx.newPage();
  page.on("pageerror", e => errors.push(String(e)));
  await page.addInitScript(o => { if (!sessionStorage.getItem("seeded")) { localStorage.clear(); if (o) localStorage.setItem("hudhud-v1", JSON.stringify(o)); sessionStorage.setItem("seeded", "1"); } }, seed);
  await page.goto(URL0);
  await page.waitForTimeout(500);
  return page;
}

// État d'avant Hudhud 2.0 : 12 étoiles, ا et A tracés, quiz : ث souvent raté (1 juste, 4 faux), ح bien su (6 justes)
const OLD = { stars: 12, seen: [0, 1, 2, 3, 4, 5], traced: ["ar:0", "up:A"], learned: [114], stickers: [], usage: {}, limit: 20, seenDe: [], seenNum: [], name: "Kind", arName: "طفل", day: null, learnDays: 4, lstats: { 3: [1, 4], 5: [6, 0] }, kstep: {}, breakEvery: 10 };
const page = await openWith(OLD);

// 1. Règles pures
const r = await page.evaluate(() => {
  const S = {}, d = "2026-12-12", out = [];
  const step = (res, day) => { const k = recordSkill(S, "x", res, day); out.push(k.lvl + "@" + k.due); };
  step("ok", d); step("ok", d);                    // nouveau : niveau 1, revient demain ; même jour : rien de plus
  step("ok", addDays(d, 1)); step("ok", addDays(d, 4)); step("ok", addDays(d, 11)); step("ok", addDays(d, 25)); step("ok", addDays(d, 55)); step("ok", addDays(d, 85));
  const T = {}; recordSkill(T, "y", "ok", d); recordSkill(T, "y", "ok", addDays(d, 1)); // niveau 2
  const e = { ...recordSkill(T, "y", "err", addDays(d, 4)) };
  const h = { ...recordSkill(T, "y", "help", addDays(d, 5)) };
  const many = {}; for (let i = 0; i < 30; i++) many["s" + i] = { a: 1, ok: 1, err: 0, help: 0, last: null, lvl: 1, due: addDays(d, -40 + i) };
  const order = {
    a: { a: 1, ok: 1, err: 0, help: 0, lvl: 2, due: "2026-12-10" }, b: { a: 1, ok: 1, err: 0, help: 0, lvl: 1, due: "2026-12-10" },
    c: { a: 5, ok: 1, err: 4, help: 0, lvl: 1, due: "2026-12-10" }, z: { a: 1, ok: 1, err: 0, help: 0, lvl: 0, due: "2026-12-01" },
    later: { a: 1, ok: 1, err: 0, help: 0, lvl: 0, due: "2026-12-13" } };
  return { out, e, h, picked: pickReviews(many, d).length, first: pickReviews(many, d)[0], order: pickReviews(order, d) };
});
check("niveaux et dates : 1, 3, 7, 14, 30 jours, puis 30", r.out.join(" ") === "1@2026-12-13 1@2026-12-13 2@2026-12-16 3@2026-12-23 4@2027-01-06 5@2027-02-05 5@2027-03-07 5@2027-04-06", r.out.join(" "));
check("erreur : un niveau de moins, revient le lendemain", r.e.lvl === 1 && r.e.due === "2026-12-17" && r.e.err === 1);
check("réussite après erreur : niveau gardé, revient le lendemain", r.h.lvl === 1 && r.h.due === "2026-12-18" && r.h.help === 1);
check("après 30 jours d'absence : 5 révisions au plus, la plus ancienne d'abord", r.picked === 5 && r.first === "s0");
check("ordre : plus ancienne, puis niveau bas, puis plus d'erreurs ; rien de pas encore dû", JSON.stringify(r.order) === '["z","c","b","a"]', JSON.stringify(r.order));

// 2. Migration non destructive
const m = await page.evaluate(() => ({ day: localDay(), stars: state.stars, traced: state.traced, learned: state.learned, lstats: state.lstats, schema: state.schema,
  sk: state.skills, b1: !!localStorage.getItem("hudhud-v1-vor-lot1"), b2: !!localStorage.getItem("hudhud-v1-vor-lot2") }));
check("étoiles, tracés, sourates et statistiques du quiz conservés", m.stars === 12 && JSON.stringify(m.traced) === '["ar:0","up:A"]' && JSON.stringify(m.learned) === "[114]" && JSON.stringify(m.lstats) === '{"3":[1,4],"5":[6,0]}');
check("tracés devenus des révisions (niveau 1, dues aujourd'hui)", m.sk["trace:ar:0"].lvl === 1 && m.sk["trace:ar:0"].due === m.day && m.sk["trace:up:A"].due === m.day);
check("quiz : ث raté devient prioritaire (niveau 0, 4 erreurs), ح su (niveau 1)", m.sk["quiz:ar:3"].lvl === 0 && m.sk["quiz:ar:3"].err === 4 && m.sk["quiz:ar:5"].lvl === 1 && m.schema === 3);
check("copie d'avant la mise à jour gardée", m.b1 && !m.b2);

// 3. Carte « Meine Wiederholungen »
const c = await page.evaluate(() => ({ hidden: $("reviews").hidden, chips: [...$("reviews").querySelectorAll(".rv")].map(b => b.dataset.id), head: $("reviews").querySelector(".mission-head span").textContent }));
check("carte affichée sur l'accueil, 4 révisions, ث en premier", !c.hidden && c.chips.length === 4 && c.chips[0] === "quiz:ar:3", JSON.stringify(c.chips));
check("compteur « 0 von 4 geschafft »", c.head === "0 von 4 geschafft", c.head);
await page.screenshot({ path: "/tmp/hudhud-lot2-home-ipad.png" });

// 4. Révision d'un tracé depuis la carte
const t = await page.evaluate(async () => {
  openReview("trace:ar:0"); await new Promise(r => setTimeout(r, 300)); setupPad(); await drawGuide();
  const key = curItem().key; pad.k.strokeStyle = "#ff5c93"; strokeLayer(pad.k, curItem(), W, W * 1.25); checkTrace();
  showTab("home");
  return { key, stars: state.stars, sk: state.skills["trace:ar:0"], praise: $("praise").textContent, head: $("reviews").querySelector(".mission-head span").textContent, day: localDay() };
});
check("le bouton ouvre la bonne lettre à écrire", t.key === "ar:0");
check("révision réussie : +2 étoiles, niveau 2, revient dans 3 jours", t.stars === 14 && t.sk.lvl === 2 && t.sk.due > t.day && /Gut wiederholt/.test(t.praise), `${t.stars} ${t.sk.lvl} ${t.sk.due} ${t.praise}`);
check("carte : 1 von 4", t.head === "1 von 4 geschafft", t.head);

// 5. Quiz de révision : erreur reproposée 2 questions plus tard
const q1 = await page.evaluate(() => { openReview("quiz:ar:3"); return { kind: quiz.kind, n: quiz.q.length, ans: quiz.q.map(x => x.ans), title: $("quiz").querySelector(".qtop span").textContent }; });
check("quiz de révision : seulement les lettres dues (ث puis ح)", q1.kind === "review" && JSON.stringify(q1.ans) === "[3,5]" && q1.title === "Frage 1 von 2", JSON.stringify(q1));
const pick = async ok => { await page.evaluate(ok => { const Q = quiz.q[quiz.at]; const b = [...$("opts").querySelectorAll("button")].find(b => ok ? +b.dataset.i === Q.ans : +b.dataset.i !== Q.ans); answer(b); }, ok); await page.waitForTimeout(ok ? 1500 : 2400); };
const before = await page.evaluate(() => state.stars);
await pick(false);
const q2 = await page.evaluate(() => ({ n: quiz.q.length, retry: quiz.q[2] && quiz.q[2].retry && quiz.q[2].ans, stars: state.stars, sk: state.skills["quiz:ar:3"], day: localDay() }));
check("erreur : pas d'étoile retirée, la question revient plus loin", q2.n === 3 && q2.retry === 3 && q2.stars === before, JSON.stringify({ n: q2.n, retry: q2.retry }));
check("erreur notée : ث revient demain", q2.sk.err === 5 && q2.sk.due > q2.day && q2.sk.lvl === 0);
await pick(true); await pick(true);
const q3 = await page.evaluate(() => ({ stars: state.stars, sk: state.skills["quiz:ar:3"], sk5: state.skills["quiz:ar:5"], btn: $("again") && $("again").textContent, score: $("quiz").querySelector(".score").textContent }));
check("ث réussi à la 2e chance : compté « avec aide », +1 étoile", q3.sk.help === 1 && q3.stars === before + 2, JSON.stringify(q3.sk));
check("ح réussi seul : niveau 2", q3.sk5.lvl === 2);
check("fin du quiz de révision : 2 / 3 et retour à l'accueil", q3.score === "2 / 3" && /Zurück/.test(q3.btn), q3.score + " " + q3.btn);

// 6. Quiz normal : 10 questions, une erreur ajoute une 11e question
const q4 = await page.evaluate(() => { startQuiz("letters"); return quiz.q.length; });
await pick(false);
const q5 = await page.evaluate(() => ({ n: quiz.q.length, title: $("quiz").querySelector(".qtop span").textContent, note: $("quiz").querySelector(".qprompt").textContent }));
check("quiz normal : l'erreur ajoute une question (10 → 11)", q4 === 10 && q5.n === 11 && q5.title === "Frage 2 von 11", JSON.stringify(q5.title));
const q6 = await page.evaluate(async () => { quiz.at = 3; renderQuiz(); return $("quiz").querySelector(".qprompt").textContent; });
check("la question reproposée affiche « Noch einmal »", /Noch einmal/.test(q6));

// 7. Écriture : une lettre réussie après erreur revient après 2 autres lettres
const w = await page.evaluate(async () => {
  const trace = async (set, i, err) => { goTrace(set, i); await new Promise(r => setTimeout(r, 200)); await drawGuide(); if (err) pad.hadError = true;
    pad.k.strokeStyle = "#ff5c93"; strokeLayer(pad.k, curItem(), W, W * 1.25); checkTrace(); };
  await trace("ar", 1, true); const help = state.skills["trace:ar:1"];
  await trace("ar", 2, false); $("traceNext").click(); const early = curItem().key;
  await trace("ar", 4, false); $("traceNext").click(); await new Promise(r => setTimeout(r, 200));
  return { help, early, back: curItem().key, bubble: $("praise").textContent };
});
check("ب réussi après erreur : « avec aide », revient demain", w.help.help === 1 && w.help.lvl === 0);
check("pas reproposé trop tôt", w.early !== "ar:1", w.early);
check("reproposé après 2 autres lettres, avec message", w.back === "ar:1" && /Noch einmal/.test(w.bubble), w.back + " " + w.bubble);

// 8. Rechargement : tout est gardé, la liste du jour ne change pas
const beforeReload = await page.evaluate(() => JSON.stringify({ s: state.skills, r: state.revDay, st: state.stars }));
await page.reload(); await page.waitForTimeout(400);
const afterReload = await page.evaluate(() => JSON.stringify({ s: state.skills, r: state.revDay, st: state.stars }));
check("après rechargement : révisions, liste du jour et étoiles identiques", beforeReload === afterReload);

// 9. Espace parents
const txt = await page.evaluate(() => { $("parentOverlay").hidden = false; parentHome(); return $("parentOverlay").textContent; });
check("espace parents : ligne « Révisions » et explication", /Révisions : \d+ prévues aujourd'hui/.test(txt) && /1, 3, 7, 14 puis 30 jours/.test(txt));

// 10. Restauration d'un ancien code : les révisions viennent du code, pas de l'appareil
const rest = await page.evaluate(() => {
  const old = { stars: 3, seen: [0], traced: ["ar:7"], learned: [], stickers: [], usage: {}, limit: 20, seenDe: [], seenNum: [], name: "", arName: "", day: null, learnDays: 0, lstats: {}, kstep: {}, breakEvery: 10 };
  $("restoreIn").value = "HUDHUD1:" + btoa(unescape(encodeURIComponent(JSON.stringify(old))));
  try { $("restore").click(); } catch (e) {}
  return JSON.parse(localStorage.getItem("hudhud-v1"));
});
await page.waitForTimeout(600);
check("restauration d'un code d'avant : révisions recréées depuis ce code", rest.stars === 3 && rest.skills["trace:ar:7"] && !rest.skills["trace:ar:0"] && rest.schema === 3, Object.keys(rest.skills || {}).join(","));

// 11. Données d'après le lot 1 (schéma 2) : copie gardée avant l'ajout des révisions
const LOT1 = { ...OLD, schema: 2, traceLog: { "ar:0": { n: 3, last: "2026-12-09", day: "2026-12-09", paid: 2 }, "up:A": { n: 1, last: null, day: null, paid: 0 } } };
const page2 = await openWith(LOT1, { width: 390, height: 844 });
const m2 = await page2.evaluate(() => ({ b2: JSON.parse(localStorage.getItem("hudhud-v1-vor-lot2") || "null"), sk: state.skills["trace:ar:0"], day: localDay(), chips: $("reviews").querySelectorAll(".rv").length }));
check("lot 1 → lot 2 : copie « vor-lot2 » gardée, ancienne date reprise", m2.b2 && m2.b2.schema === 2 && m2.sk.a === 3 && m2.sk.due === "2026-12-10", JSON.stringify(m2.sk));
await page2.screenshot({ path: "/tmp/hudhud-lot2-home-iphone.png" });

// 12. Nouvel enfant : pas de carte vide
const page3 = await openWith(null);
check("nouvel appareil sans données : carte visible avec un message (lot 3)", await page3.evaluate(() => !$("reviews").hidden && /Noch nichts zu wiederholen/.test($("reviews").textContent)));

check("aucune erreur JavaScript", errors.length === 0, errors.join(" | "));
await browser.close(); server.close();
console.log(fails ? `\n${fails} échec(s)` : "\nTous les tests passent.");
process.exit(fails ? 1 : 0);
