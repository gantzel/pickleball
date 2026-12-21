import puppeteer from "puppeteer-core";
import fs from "fs";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const B = "http://localhost:3000";
const b = await puppeteer.launch({ executablePath: process.env.CHROME_PATH, args: ["--no-sandbox"] });
const out = {};
async function session(email) {
  const ctx = await b.createBrowserContext();
  const p = await ctx.newPage(); await p.setViewport({ width: 1280, height: 900 });
  await p.setCookie({ name: "NEXT_LOCALE", value: "en", url: B });
  if (email) {
    await p.goto(B + "/login", { waitUntil: "networkidle0" });
    await p.type("#email", email); await p.type("#password", "demo-pickleball-2026");
    await p.keyboard.press("Enter"); await sleep(4000);
  }
  return p;
}
async function grab(p, path, shot) {
  await p.goto(B + path, { waitUntil: "networkidle0" });
  const txt = await p.evaluate(() => document.body.innerText);
  out[path] = txt;
  if (shot) await p.screenshot({ path: `/tmp/en/${shot}.png`, fullPage: true });
}
fs.mkdirSync("/tmp/en", { recursive: true });
let p = await session(null);
for (const [u, s] of [["/login", "login"], ["/opret", "signup"], ["/glemt-adgangskode", null], ["/privatliv", null], ["/kontakt", null]]) await grab(p, u, s);
p = await session("anna@demo.pbk.local");
for (const [u, s] of [["/", "home"], ["/traeninger", "trainings"], ["/traeninger?visning=liste", "trainings-list"], ["/udvikling", "progress"], ["/profil", "profile"], ["/notifikationer", null]]) await grab(p, u, s);
const link = await p.evaluate(() => [...document.querySelectorAll('a[href^="/traeninger/"]')].map((a) => a.getAttribute("href"))[0]);
await p.goto(B + "/traeninger?visning=liste", { waitUntil: "networkidle0" });
const sl = await p.evaluate(() => [...document.querySelectorAll('a[href^="/traeninger/"]')].map((a) => a.getAttribute("href")).filter((h) => /\/traeninger\/[0-9a-f-]{36}$/.test(h)));
if (sl[0]) await grab(p, sl[0], "session");
p = await session("admin@demo.pbk.local");
for (const [u, s] of [["/admin", "admin"], ["/admin/traeninger?visning=liste", "admin-trainings"], ["/admin/medlemmer", "admin-members"], ["/admin/niveauer", null], ["/admin/indstillinger", null], ["/admin/synk", null], ["/admin/log", null], ["/admin/traeninger/ny", null]]) await grab(p, u, s);
const as = await p.evaluate(() => [...document.querySelectorAll('a[href^="/admin/traeninger/"]')].map((a) => a.getAttribute("href")).filter((h) => /[0-9a-f-]{36}$/.test(h)));
if (as[0]) await grab(p, as[0], "admin-session");
const am = await (async () => { await p.goto(B + "/admin/medlemmer", { waitUntil: "networkidle0" }); return p.evaluate(() => [...document.querySelectorAll('a[href^="/admin/medlemmer/"]')].map((a) => a.getAttribute("href"))); })();
if (am[0]) await grab(p, am[0], null);
fs.writeFileSync("/tmp/en/text.json", JSON.stringify(out, null, 1));
await b.close();
