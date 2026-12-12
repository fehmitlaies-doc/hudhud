// Tests du lot 3a (Hudhud 2.0) : bouton « Weiterlernen » et carte de révision toujours visible.
// Lancer : node tests/lot3.mjs   (Playwright et Chromium doivent être installés)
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


const BASE = { stars: 12, seen: [0, 1, 2], traced: [], learned: [], stickers: [], usage: {}, limit: 20, seenDe: [], seenNum: [], name: "Kind", arName: "", day: null, learnDays: 2, lstats: {}, kstep: {}, breakEvery: 10 };

// 1. Appareil neuf : la mission d'abord, carte visible avec un message
const p1 = await openWith(null);
const a = await p1.evaluate(() => ({ btn: $("weiter").textContent, card: $("reviews").textContent, hidden: $("reviews").hidden, task: missionTasks().find(x => (ensureDay()[x.k] || 0) < x.need) }));
check("appareil neuf : « Weiterlernen » propose la 1re tâche de la mission", /Weiterlernen/.test(a.btn) && a.btn.includes(a.task.txt), a.btn);
check("appareil neuf : carte de révision visible, avec un message", !a.hidden && /Noch nichts zu wiederholen/.test(a.card));
const tab = await p1.evaluate(() => { $("weiter").click(); return { home: $("home").hidden, panel: !$("p-" + missionTasks()[0].go).hidden }; });
check("le bouton ouvre la bonne activité", tab.home === true && tab.panel === true);

// 2. Des révisions dues : elles passent avant la mission
const p2 = await openWith({ ...BASE, traced: ["ar:0"], lstats: { 2: [0, 3] } });
const b = await p2.evaluate(() => ({ btn: $("weiter").innerHTML, first: todayReviews()[0] }));
check("révisions dues : le bouton propose d'abord la révision la plus urgente (ت)", /Wiederholen/.test(b.btn) && b.first === "quiz:ar:2" && b.btn.includes("ت"), b.btn);
const c = await p2.evaluate(async () => { $("weiter").click(); await new Promise(r => setTimeout(r, 100)); return { kind: quiz && quiz.kind, ans: quiz && quiz.q[0].ans }; });
check("le bouton lance la révision (quiz de révision sur ت)", c.kind === "review" && c.ans === 2, JSON.stringify(c));
const d = await p2.evaluate(() => { const day = localDay(); recordSkill(state.skills, "quiz:ar:2", "ok", day); showTab("home"); return $("weiter").innerHTML; });
check("révision faite : le bouton passe à la suivante (ا à écrire)", /Wiederholen/.test(d) && d.includes("ا") && d.includes("✏️"), d);

// 3. Tout est fait : fin claire, pas de session prolongée
const e = await p2.evaluate(() => {
  const day = localDay(); recordSkill(state.skills, "trace:ar:0", "ok", day);
  const D = ensureDay(); missionTasks().forEach(x => D[x.k] = x.need); D.done = true; save(); showTab("home");
  $("weiter").click();
  return { btn: $("weiter").textContent, home: !$("home").hidden, bubble: $("bubble").textContent, card: $("reviews").querySelector(".mission-head span").textContent };
});
check("tout fait : « Für heute alles geschafft », reste sur l'accueil", /Für heute alles geschafft/.test(e.btn) && e.home && /fertig/.test(e.bubble), e.btn);
check("carte : « Alles wiederholt! »", /Alles wiederholt/.test(e.card), e.card);

// 4. Des fiches, mais rien de dû aujourd'hui
const p3 = await openWith({ ...BASE, schema: 3, traceLog: {}, skills: { "trace:ar:0": { a: 1, ok: 1, err: 0, help: 0, last: "2026-12-01", lvl: 3, due: "2099-01-01" } } });
check("fiches sans révision due : « Heute gibt es nichts zu wiederholen »", await p3.evaluate(() => /Heute gibt es nichts zu wiederholen/.test($("reviews").textContent)));

// 5. Captures
const p4 = await openWith({ ...BASE, traced: ["ar:0", "ar:1"], lstats: { 2: [0, 3] } }, { width: 390, height: 844 });
await p4.screenshot({ path: "/tmp/hudhud-lot3-iphone.png" });
await p2.screenshot({ path: "/tmp/hudhud-lot3-ipad-fini.png" });

check("aucune erreur JavaScript", errors.length === 0, errors.join(" | "));
await browser.close(); server.close();
console.log(fails ? `\n${fails} échec(s)` : "\nTous les tests passent.");
process.exit(fails ? 1 : 0);
