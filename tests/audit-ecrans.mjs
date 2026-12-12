// Audit des écrans (lot 3b) : taille des zones tactiles, taille et balisage de l'arabe, dans chaque monde, sur iPhone et iPad.
// Lancer : node tests/audit-ecrans.mjs [--strict]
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
  res.writeHead(200, { "content-type": f.endsWith(".html") ? "text/html; charset=utf-8" : "text/javascript" });
  fs.createReadStream(f).pipe(res);
}).listen(0);
const URL0 = `http://127.0.0.1:${server.address().port}/index.html`;
const SEED = { stars: 40, seen: [0, 1, 2, 3, 4, 5, 6, 7], traced: ["ar:0"], learned: [114], stickers: [], usage: {}, limit: 0, seenDe: ["A"], seenNum: [1], name: "Kind", arName: "طفل", day: null, learnDays: 3, lstats: { 2: [0, 2] }, kstep: {}, breakEvery: 0 };
const MIN_TAP = 44, MIN_AR = 18;
const browser = await chromium.launch();
const report = [];
for (const [dev, vp] of [["iPhone", { width: 375, height: 667 }], ["iPad", { width: 820, height: 1180 }]]) {
  const page = await (await browser.newContext({ viewport: vp, hasTouch: true })).newPage();
  await page.addInitScript(o => { if (!sessionStorage.getItem("s")) { localStorage.clear(); localStorage.setItem("hudhud-v1", JSON.stringify(o)); sessionStorage.setItem("s", "1"); } }, SEED);
  await page.goto(URL0); await page.waitForTimeout(500);
  for (const tab of ["home", "buchstaben", "vokale", "spuren", "woerter", "spiele", "koran", "abc", "zahlen", "spielplatz"]) {
    const found = await page.evaluate(async ({ tab, MIN_TAP, MIN_AR }) => {
      showTab(tab); await new Promise(r => setTimeout(r, 350));
      const vis = el => { const r = el.getBoundingClientRect(), s = getComputedStyle(el); return r.width > 0 && r.height > 0 && s.visibility !== "hidden" && !el.closest("[hidden]"); };
      const name = el => (el.id ? "#" + el.id : el.tagName.toLowerCase() + (el.className && typeof el.className === "string" ? "." + el.className.split(" ")[0] : "")) + " « " + (el.getAttribute("aria-label") || el.textContent).trim().slice(0, 30) + " »";
      const out = [];
      document.querySelectorAll("button, a[href], input, select, [role=tab]").forEach(el => {
        if (!vis(el)) return; const r = el.getBoundingClientRect();
        if (Math.min(r.width, r.height) < MIN_TAP) out.push({ kind: "petite zone tactile", what: name(el), val: `${Math.round(r.width)}×${Math.round(r.height)}` });
      });
      const ARABIC = /[؀-ۿ]/;
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      const seen = new Set();
      while (walker.nextNode()) {
        const t = walker.currentNode, el = t.parentElement;
        if (!el || !ARABIC.test(t.nodeValue) || !vis(el) || seen.has(el) || el.closest("script,style")) continue; seen.add(el);
        const fs = parseFloat(getComputedStyle(el).fontSize);
        if (fs < MIN_AR) out.push({ kind: "arabe petit", what: name(el), val: fs + " px" });
        if (!el.closest('[lang="ar"]')) out.push({ kind: "arabe sans lang=ar", what: name(el), val: "" });
      }
      return out;
    }, { tab, MIN_TAP, MIN_AR });
    found.forEach(f => report.push({ dev, tab, ...f }));
  }
}
const key = r => `${r.kind} | ${r.tab} | ${r.what}`;
const uniq = new Map(); report.forEach(r => { const k = key(r); if (!uniq.has(k)) uniq.set(k, { ...r, devs: new Set() }); uniq.get(k).devs.add(r.dev + " " + r.val); });
const rows = [...uniq.values()].sort((a, b) => a.kind.localeCompare(b.kind) || a.tab.localeCompare(b.tab));
rows.forEach(r => console.log(`${r.kind} | ${r.tab} | ${r.what} | ${[...r.devs].join(", ")}`));
const counts = {}; rows.forEach(r => counts[r.kind] = (counts[r.kind] || 0) + 1);
console.log("\nTotal :", JSON.stringify(counts));
await browser.close(); server.close();
if (process.argv.includes("--strict") && rows.length) process.exit(1);
