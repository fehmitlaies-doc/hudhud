// Tests du lot 1 (Hudhud 2.0) : récompenses de l'écriture, migration des données, Runner.
// Lancer : node tests/lot1.mjs   (Playwright et Chromium doivent être installés)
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
const ctx = await browser.newContext({ viewport: { width: 820, height: 1180 } });
const page = await ctx.newPage();
const errors = [];
page.on("pageerror", e => errors.push(String(e)));

// État au format actuel (avant le lot 1) : 12 étoiles, la lettre ا déjà tracée, une sourate apprise
const OLD = { stars: 12, seen: [0, 1, 2], traced: ["ar:0"], learned: [114], stickers: [], usage: {}, limit: 20, seenDe: [], seenNum: [], name: "Kind", arName: "طفل", day: null, learnDays: 4, lstats: {}, kstep: {}, breakEvery: 10 };
await page.addInitScript(o => { if (!sessionStorage.getItem("seeded")) { localStorage.clear(); localStorage.setItem("hudhud-v1", JSON.stringify(o)); sessionStorage.setItem("seeded", "1"); } }, OLD);
await page.goto(URL0);
await page.waitForTimeout(500);

// 1. Règles pures
const rules = await page.evaluate(() => {
  const log = {}, d1 = "2026-12-11", d2 = "2026-12-12", d5 = "2026-12-15";
  const seq = [recordTrace(log, "x", d1), recordTrace(log, "x", d1), recordTrace(log, "x", d1), recordTrace(log, "x", d1), recordTrace(log, "x", d1),
    recordTrace(log, "x", d2), recordTrace(log, "x", d5, true)].map(r => r.stars);
  const migrated = traceReward({ n: 1, last: null }, d1, true).stars;
  return { seq, migrated };
});
check("barème : 1re fois 3, puis 1, 1, 1, puis 0 le même jour, 1 le lendemain hors révision, 2 quand la révision est due (lot 2)", JSON.stringify(rules.seq) === "[3,1,1,1,0,1,2]", JSON.stringify(rules.seq));
check("lettre tracée avant la mise à jour : la prochaine réussite donne 2 (révision)", rules.migrated === 2);

// 2. Migration non destructive
const mig = await page.evaluate(() => ({ stars: state.stars, traced: state.traced, learned: state.learned, schema: state.schema, log: state.traceLog,
  backup: JSON.parse(localStorage.getItem("hudhud-v1-vor-lot1") || "null"), shown: $("starCount").textContent }));
check("étoiles conservées (12)", mig.stars === 12 && mig.shown === "12");
check("acquis conservés (tracés, sourates)", JSON.stringify(mig.traced) === '["ar:0"]' && JSON.stringify(mig.learned) === "[114]");
check("journal créé pour la lettre déjà tracée", mig.log["ar:0"] && mig.log["ar:0"].n === 1 && mig.schema >= 2);
check("copie de sauvegarde d'avant la mise à jour", mig.backup && mig.backup.stars === 12 && !mig.backup.schema);

// 3. Écriture réelle sur le tableau (lettre ا, déjà connue)
const traceOnce = () => page.evaluate(async () => {
  showTab("spuren"); goTrace("ar", 0); await new Promise(r => setTimeout(r, 300)); setupPad(); await drawGuide();
  pad.k.strokeStyle = "#ff5c93"; strokeLayer(pad.k, curItem(), W, W * 1.25); checkTrace();
  return state.stars;
});
const s1 = await traceOnce();
check("lettre déjà connue écrite correctement : récompense (12 → 14)", s1 === 14, "étoiles " + s1);
const s1b = await page.evaluate(() => { checkTrace(); checkTrace(); return state.stars; });
check("double validation de la même tentative : pas de crédit en plus", s1b === 14);
const s2 = await traceOnce();
check("nouvelle tentative validée le même jour : +1", s2 === 15, "étoiles " + s2);
// Erreur : trait hors de la lettre
const s3 = await page.evaluate(async () => {
  await drawGuide(); const k = pad.k; k.strokeStyle = "#ff5c93"; k.lineWidth = pad.px / 4; k.beginPath(); k.moveTo(0, 0); k.lineTo(pad.px, 0); k.stroke(); checkTrace(); return { stars: state.stars, err: pad.hadError };
});
check("une erreur ne retire jamais d'étoiles", s3.stars === 15 && s3.err === true);
await page.reload(); await page.waitForTimeout(400);
const s4 = await page.evaluate(() => ({ stars: state.stars, n: state.traceLog["ar:0"].n }));
check("après rechargement : étoiles et tentatives conservées, rien de plus", s4.stars === 15 && s4.n === 3, JSON.stringify(s4));
const s5 = await traceOnce(); const s6 = await traceOnce(); const s7 = await traceOnce();
check("limite : 3 répétitions payées par lettre et par jour, puis éloge sans étoile", s5 === 16 && s6 === 17 && s7 === 17, [s5, s6, s7].join(","));
const s8 = await page.evaluate(async () => { goTrace("ar", 1); await new Promise(r => setTimeout(r, 200)); await drawGuide(); pad.k.strokeStyle = "#ff5c93"; strokeLayer(pad.k, curItem(), W, W * 1.25); checkTrace(); return state.stars; });
check("nouvelle lettre (ب) : 3 étoiles", s8 === 20, "étoiles " + s8);
const praise = await page.evaluate(() => $("praise").textContent);
check("le message affiche la récompense", /\+3 ⭐/.test(praise), praise);

// 4. Runner : longueurs et chemin toujours possible
const sim = await page.evaluate(() => {
  state.stars = 50; buyGame("runner"); const { R, spawnRow } = game.test; game.stop();
  const objs = [], lens = []; let rows = 0;
  for (let run = 0; run < 40; run++) {
    R.objs = []; R.deco = []; R.plan = newRunPlan(); R.dist = 0;
    for (R.time = 60; R.time > 0; ) {
      const before = R.objs.length; spawnRow();
      R.objs.slice(before).forEach(o => { if (o.kind === "train" || o.kind === "bridge") objs.push({ run, kind: o.kind, lane: o.lane, a: R.dist + o.d, len: o.len }); if (o.kind === "train") lens.push(o.len); });
      const step = 6.5 + Math.random() * 3 - Math.min(2, (60 - R.time) * 0.03);
      R.objs.forEach(o => o.d -= step); R.dist += step; R.time -= step / R.speed; R.speed = Math.min(9, 5.5 + (60 - R.time) * 0.06); rows++;
    }
  }
  // Recherche d'un chemin : changer de voie prend ~2,5 unités et la voie d'arrivée doit être libre pendant ce temps
  let impossible = 0, tripleBlocked = 0;
  for (let run = 0; run < 40; run++) {
    const T = objs.filter(o => o.run === run && o.kind === "train"), end = Math.max(...T.map(o => o.a + o.len), 0) + 5, STEP = 0.1, SW = 2.5;
    const blocked = (l, x) => T.some(o => o.lane === l && x >= o.a - 0.45 && x <= o.a + o.len + 0.35);
    let reach = new Set([-1, 0, 1]);
    for (let x = 0; x < end; x += STEP) {
      if ([-1, 0, 1].every(l => blocked(l, x))) tripleBlocked++;
      const nxt = new Set();
      reach.forEach(l => { if (!blocked(l, x)) nxt.add(l); });
      [...nxt].forEach(l => [l - 1, l + 1].forEach(m => { if (m >= -1 && m <= 1) { let ok = true; for (let y = x; y <= x + SW; y += STEP) if (blocked(m, y) || (y < x + SW / 2 && blocked(l, y))) { ok = false; break; } if (ok) nxt.add(m); } }));
      reach = nxt; if (!reach.size) { impossible++; break; }
    }
  }
  const bridgesOnTrains = objs.filter(b => b.kind === "bridge").filter(b => objs.some(t => t.kind === "train" && t.run === b.run && t.lane === b.lane && t.a < b.a + b.len && t.a + t.len > b.a)).length;
  return { rows, trains: lens.length, bridges: objs.filter(o => o.kind === "bridge").length, minLen: Math.min(...lens), maxLen: Math.max(...lens), impossible, tripleBlocked, bridgesOnTrains };
});
check("Runner : trains de 1,5 à 3,75 fois l'ancienne longueur (2,4)", sim.minLen >= 3.6 - 1e-9 && sim.maxLen <= 9 + 1e-9, `min ${sim.minLen.toFixed(1)}, max ${sim.maxLen.toFixed(1)}, ${sim.trains} trains`);
check("Runner : des ponts apparaissent", sim.bridges > 10, sim.bridges + " ponts");
check("Runner : jamais 3 voies bloquées en même temps", sim.tripleBlocked === 0);
check("Runner : toujours un chemin possible (40 parties simulées)", sim.impossible === 0, `${sim.rows} rangées`);
check("Runner : aucun train sous un pont", sim.bridgesOnTrains === 0);

// 5. Le Runner tourne vraiment (images), sans erreur
await page.evaluate(() => { closeGame && closeGame(); state.stars = 50; save(); });
await page.reload(); await page.waitForTimeout(300);
await page.evaluate(() => { showTab("spielplatz"); buyGame("runner"); });
await page.waitForTimeout(1500);
await page.mouse.click(410, 500); // passer l'intro
await page.waitForTimeout(9000);
await page.screenshot({ path: "/tmp/hudhud-runner-ipad.png" });
const alive = await page.evaluate(() => !!(game && game.test && game.test.R.running !== undefined));
check("Runner lancé sur écran iPad", alive);
check("aucune erreur JavaScript", errors.length === 0, errors.join(" | "));

await browser.close(); server.close();
console.log(fails ? `\n${fails} échec(s)` : "\nTous les tests passent.");
process.exit(fails ? 1 : 0);
