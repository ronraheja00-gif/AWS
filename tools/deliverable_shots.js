// Screenshots used in README / Idea Brief. Usage: node tools/deliverable_shots.js <baseUrl> <outDir>
const { chromium, devices } = require("playwright");
(async () => {
  const [base, out] = process.argv.slice(2);
  const b = await chromium.launch();
  const shot = async (ctxOpts, lang, sample, file, full = false) => {
    const ctx = await b.newContext(ctxOpts); const p = await ctx.newPage();
    await p.addInitScript((l) => localStorage.setItem("ks_out", JSON.stringify(l)), lang);
    await p.goto(base); await p.waitForTimeout(400);
    if (sample) { await p.click(`[data-sample=${sample}]`); await p.waitForSelector("#result:not([hidden])", { timeout: 90000 }); await p.waitForTimeout(400); }
    await p.screenshot({ path: `${out}/${file}.png`, fullPage: full }); await ctx.close();
  };
  const mob = { ...devices["Pixel 7"] }, desk = { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 };
  await shot(mob, "en", null, "1-home");
  await shot(mob, "hi", "electricity", "2-electricity-hindi");
  await shot(mob, "hi", "electricity", "2-electricity-hindi-full", true);
  await shot(mob, "hi", "scam", "3-scam-hindi");
  await shot(mob, "en", "scholarship", "4-scholarship-english");
  await shot(desk, "en", null, "desktop-home");
  await shot(desk, "en", "scam", "desktop-scam");
  await shot(desk, "en", "electricity", "desktop-result");
  await b.close();
})();
