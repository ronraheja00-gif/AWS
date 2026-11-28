// Records the horizontal demo video. Usage: node tools/video/direct.js <appUrl> <clipsDir(with durations.json)> <outDir>
const { chromium } = require("playwright");
const fs = require("fs"), path = require("path");
(async () => {
  const [appUrl, clips, out] = process.argv.slice(2);
  const dur = JSON.parse(fs.readFileSync(path.join(clips, "durations.json")));
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1920, height: 1080 }, recordVideo: { dir: out, size: { width: 1920, height: 1080 } } });
  // Make the (instant) mock API feel like the real AI call.
  await ctx.route("**/api/explain", async (r) => { await new Promise((x) => setTimeout(x, 1800)); r.continue(); });
  await ctx.route("**/api/ask", async (r) => { await new Promise((x) => setTimeout(x, 1200)); r.continue(); });
  await ctx.addInitScript(() => { try { localStorage.setItem("ks_ui", "en"); localStorage.setItem("ks_out", "hi"); } catch (_) {} });
  const page = await ctx.newPage();
  const t0 = Date.now();
  const marks = [];
  const sleep = (ms) => page.waitForTimeout(ms);
  await page.goto("file://" + path.resolve(__dirname, "stage.html"));
  await page.evaluate(() => overlay("hook"));
  await page.evaluate((u) => (document.getElementById("app").src = u), appUrl);
  await sleep(1500);
  const app = page.frame({ name: "app" });
  await app.waitForSelector("#explainBtn");

  // Run one scene: start its voice clip, run actions, then hold until the clip ends (+pad).
  async function scene(id, actions, pad = 700) {
    const start = Date.now();
    marks.push({ id, at: (start - t0) / 1000 });
    if (actions) await actions();
    const left = start + dur[id] * 1000 + pad - Date.now();
    if (left > 0) await sleep(left);
  }
  const scrollTo = (sel) => app.evaluate((s) => document.querySelector(s).scrollIntoView({ behavior: "smooth", block: "start" }), sel);
  const scrollTop = () => app.evaluate(() => window.scrollTo({ top: 0, behavior: "smooth" }));
  const tap = async (sel) => {  // visible tap ripple
    const el = await app.$(sel); await el.scrollIntoViewIfNeeded();
    await app.evaluate((s) => { const r = document.querySelector(s).getBoundingClientRect(); const d = document.createElement("div");
      d.style.cssText = `position:fixed;z-index:999;left:${r.left + r.width / 2 - 28}px;top:${r.top + r.height / 2 - 28}px;width:56px;height:56px;border-radius:50%;background:rgba(242,158,56,.55);border:3px solid #f29e38;pointer-events:none;transition:all .5s`;
      document.body.appendChild(d); setTimeout(() => { d.style.transform = "scale(1.8)"; d.style.opacity = 0; }, 30); setTimeout(() => d.remove(), 700); }, sel);
    await sleep(350); await el.evaluate((e) => e.click());
  };
  const P = (k, h, s) => page.evaluate(([a, b2, c]) => panel(a, b2, c), [k, h, s]);

  await sleep(500);
  await scene("hook", null, 400);
  await scene("problem", async () => {
    await page.evaluate(() => overlay("problem"));
    for (const [n, w] of [[1, 900], [2, 4200], [3, 4000]]) { await sleep(w); await page.evaluate((x) => stat(x), n); }
  }, 500);
  await scene("intro", async () => {
    await P("Meet", "Kagaz Saathi", "Your friend for official papers.<br>No app install. No login. 12 Indian languages.");
    await page.evaluate(() => overlay(null));
    await sleep(5200);
    await tap("#outLang");  // ripple only; a click on <select> does nothing visible
  });
  await scene("photo", async () => {
    await P("Step 1", "Take a photo", "Any notice, bill or letter.<br>Explained in simple words, in your language.");
    await app.locator(".sample-row").scrollIntoViewIfNeeded(); await sleep(1500);
    await tap(".sample[data-sample=electricity]");
    await app.waitForSelector("#result:not([hidden])");
    await sleep(3200); await tap("#listenBtn"); await sleep(1500); await app.evaluate(() => speechSynthesis.cancel());
  });
  await scene("details", async () => {
    await P("Know what to do", "Deadlines. Money.<br>Exact steps.", "Countdown + one-tap reminder.<br>Checklist of documents to carry.");
    await scrollTo("#dlCard"); await sleep(2600);
    await scrollTo("#amCard"); await sleep(3000);
    await scrollTo("#stepsCard"); await sleep(3000);
    await scrollTo("#docsCard"); await sleep(900); await tap("#dn0"); await sleep(500); await tap("#dn1");
  });
  await scene("scam", async () => {
    await P("Fraud shield", "Stops scams<br><span style='color:#f29e38'>before money moves</span>", "Red-flag check on every paper.<br>One tap to call the 1930 helpline.");
    await tap("#newBtn"); await sleep(400);
    await app.locator(".sample-row").scrollIntoViewIfNeeded(); await sleep(1600);
    await tap(".sample[data-sample=scam]");
    await app.waitForSelector("#result:not([hidden])");
    await sleep(9000); await tap(".banner .chip");
  }, 900);
  await scene("scholar", async () => {
    await P("For students", "Scholarship letter?<br>Fix it in time.", "Ask follow-up questions<br>by typing or by voice.");
    await tap("#newBtn");
    await app.evaluate(() => { localStorage.setItem("ks_out", "en"); document.getElementById("outLang").value = "en"; });
    await app.locator(".sample-row").scrollIntoViewIfNeeded(); await sleep(800);
    await tap(".sample[data-sample=scholarship]");
    await app.waitForSelector("#result:not([hidden])"); await sleep(2200);
    await scrollTo("#askCard"); await sleep(600);
    await app.type("#askInput", "Where do I submit this?", { delay: 55 });
    await app.evaluate(() => document.getElementById("askForm").requestSubmit());
  });
  await scene("share", async () => {
    await P("Family in the loop", "Share on WhatsApp", "So a son, daughter or neighbour<br>can help from anywhere.");
    await scrollTop(); await sleep(1400);
    await app.evaluate(() => { window.open = () => null; });  // don't actually leave to WhatsApp
    await tap("#shareBtn");
  });
  await scene("aws", async () => { await page.evaluate(() => overlay("aws")); }, 600);
  await scene("close", async () => { await page.evaluate(() => overlay("close")); }, 300);
  await scene("tagline", null, 2200);

  const video = page.video();
  await ctx.close(); await b.close();
  fs.writeFileSync(path.join(out, "marks.json"), JSON.stringify(marks, null, 1));
  console.log(await video.path());
  console.log(JSON.stringify(marks));
})();
