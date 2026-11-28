// Records the 1920x1080 demo of the full-screen site with editorial title cards.
// Usage: node tools/video/direct2.js <appUrl> <clipsDir(with durations.json)> <outDir>
const { chromium } = require("playwright");
const fs = require("fs"), path = require("path");
const ROOT = path.resolve(__dirname, "../..");
const img = (p) => "data:image/" + (p.endsWith(".png") ? "png" : "jpeg") + ";base64," + fs.readFileSync(path.join(ROOT, p)).toString("base64");

(async () => {
  const [appUrl, clips, out] = process.argv.slice(2);
  const dur = JSON.parse(fs.readFileSync(path.join(clips, "durations.json")));
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1920, height: 1080 }, recordVideo: { dir: out, size: { width: 1920, height: 1080 } } });
  await ctx.addInitScript(() => {
    localStorage.setItem("ks_out", JSON.stringify("en")); localStorage.setItem("ks_ui", JSON.stringify("en")); localStorage.removeItem("ks_history");
    document.addEventListener("DOMContentLoaded", () => {
      document.documentElement.style.zoom = "1.25";
      const st = document.createElement("style");
      st.textContent = `#__ov{position:fixed;inset:0;z-index:999;background:#fff;display:flex;flex-direction:column;justify-content:center;padding:0 9vw;opacity:0;transition:opacity .7s;pointer-events:none;font-family:Newsreader,Georgia,serif;color:#0b0b0b}
        #__ov.on{opacity:1}#__ov .k{font-size:13px;letter-spacing:.3em;text-transform:uppercase;color:#8a8a8a;display:flex;align-items:center;gap:18px;margin-bottom:26px}
        #__ov .k:before{content:"";width:28px;height:1px;background:currentColor}#__ov h1{font-weight:300;font-size:64px;line-height:1.06;letter-spacing:-.02em;margin:0 0 40px;max-width:1100px}
        #__ov em{color:#c8102e;font-style:italic;font-weight:400}#__ov .row{display:flex;gap:36px}#__ov .row img{width:300px;border:1px solid #e6e6e6;box-shadow:0 30px 60px -30px rgba(0,0,0,.35)}
        #__ov .stats{display:grid;grid-template-columns:repeat(3,1fr);border-top:1px solid #e6e6e6;border-bottom:1px solid #e6e6e6;max-width:1200px}
        #__ov .stats div{padding:34px 28px;border-left:1px solid #e6e6e6;opacity:0;transform:translateY(14px);transition:.7s}#__ov .stats div:first-child{border-left:0;padding-left:0}
        #__ov .stats div.in{opacity:1;transform:none}#__ov .stats b{display:block;font-weight:300;font-size:44px;line-height:1.1;margin-bottom:10px}#__ov .stats b.r{color:#c8102e}
        #__ov .stats span{font-size:16px;color:#3a3a3a;line-height:1.5}#__ov .arch{width:1160px;border:1px solid #e6e6e6}
        #tabs,#replyCard,#letterOut,.demo,.scale,.facts,.samples{scroll-margin-top:100px}.__flash{animation:__fl .7s}@keyframes __fl{0%{box-shadow:0 0 0 0 rgba(200,16,46,.6)}100%{box-shadow:0 0 0 18px rgba(200,16,46,0)}}`;
      document.head.appendChild(st);
      const ov = document.createElement("div"); ov.id = "__ov"; document.body.appendChild(ov);
    });
    window.__ov = (html) => { const o = document.getElementById("__ov"); if (html === null) { o.classList.remove("on"); return; } o.innerHTML = html; requestAnimationFrame(() => o.classList.add("on")); };
  });
  await ctx.route("**/api/explain", async (r) => { await new Promise((x) => setTimeout(x, 1500)); r.continue(); });
  await ctx.route("**/api/draft", async (r) => { await new Promise((x) => setTimeout(x, 800)); r.continue(); });

  const page = await ctx.newPage();
  const t0 = Date.now(); const marks = [];
  const PACE = +(process.env.PACE || 1);  // <1 = faster on-screen actions
  const sleep = (ms) => page.waitForTimeout(ms * PACE);
  await page.goto(appUrl);
  await page.waitForSelector("#explainBtn");
  await page.evaluate(() => document.fonts.ready);

  async function scene(id, actions, pad = 700) {
    const start = Date.now(); marks.push({ id, at: (start - t0) / 1000 });
    if (actions) await actions();
    const left = start + dur[id] * 1000 + pad - Date.now(); if (left > 0) await page.waitForTimeout(left);  // never paced: wait for the voice
  }
  const ov = (html) => page.evaluate((h) => window.__ov(h), html);
  const click = (sel) => page.evaluate((s) => { const e = document.querySelector(s); e.classList.add("__flash"); setTimeout(() => e.classList.remove("__flash"), 800); e.click(); }, sel);
  const scrollTo = (sel, block = "start") => page.evaluate(([s2, bl]) => document.querySelector(s2).scrollIntoView({ behavior: "smooth", block: bl }), [sel, block]);
  const scrollY = (y) => page.evaluate((v) => window.scrollTo({ top: v, behavior: "smooth" }), y);

  // ---- 1. hook
  await ov(`<p class="k">Kagaz Saathi · Campus to Cloud</p><h1>Official papers decide our lives.<br><em>Can we understand them?</em></h1>
    <div class="row"><img src="${img("frontend/samples/electricity.jpg")}"><img src="${img("frontend/samples/scholarship.jpg")}"><img src="${img("frontend/samples/scam.jpg")}"></div>`);
  await sleep(600);
  await scene("hook", null, 300);
  // ---- 2. problem
  await scene("problem", async () => {
    await ov(`<p class="k">The problem</p><h1>The cost of <em>not understanding</em>.</h1><div class="stats">
      <div><b>Missed dates</b><span>Power cuts, lost scholarships, agents paid to read your own letter.</span></div>
      <div><b class="r">₹22,845 cr</b><span>lost by Indians to cyber fraud in 2024 (MHA data in Parliament).</span></div>
      <div><b class="r">1,23,672</b><span>“digital arrest” scam cases in 2024.</span></div></div>`);
    for (const [i, w] of [[0, 700], [1, 6800], [2, 4200]]) { await sleep(w); await page.evaluate((n) => document.querySelectorAll("#__ov .stats div")[n].classList.add("in"), i); }
  }, 500);
  // ---- 3. intro: home + live demo
  await scene("intro", async () => {
    await ov(null); await sleep(3200);
    await scrollTo(".scale", "start"); await sleep(5200);
    await scrollTo(".demo", "start"); await sleep(2400);
    await page.evaluate(() => document.querySelectorAll(".demo-tab")[2].click());
  });
  // ---- 4. explain electricity
  await scene("explain", async () => {
    await scrollY(0); await sleep(900);
    await click('[data-sample="electricity"]');
    await page.waitForSelector("#result:not([hidden])"); await sleep(3200);
    await scrollTo(".facts", "center"); await sleep(2600);
    await page.evaluate(() => document.querySelector("#tabs .tab").click());
    await scrollTo("#tabs", "start"); await sleep(1200);
    await click("[data-step='0']"); await sleep(900); await click("[data-step='1']");
  });
  // ---- 5. USP 1: write my reply
  await scene("reply", async () => {
    await scrollTo("#replyCard", "start"); await sleep(4200);
    await click('#replyKinds [data-kind="more_time"]');
    await page.waitForFunction(() => !document.getElementById("letterText").classList.contains("typing"), null, { timeout: 60000 });
    await scrollTo("#letterOut", "start");
  });
  // ---- 6. USP 2: scam + x-ray
  await scene("scam", async () => {
    await click("#backBtn"); await sleep(500);
    await scrollTo(".samples", "center"); await sleep(700);
    await click('[data-sample="scam"]');
    await page.waitForSelector("#result:not([hidden])"); await sleep(3800);
    await page.evaluate(() => [...document.querySelectorAll("#tabs .tab")].find((t) => /x-ray/i.test(t.textContent)).click());
    await scrollTo("#tabs", "start"); await sleep(2000);
    for (const n of [0, 2, 3, 4]) { await page.evaluate((i) => { const m = document.querySelectorAll("#xrayText .xr")[i]; if (m) m.click(); }, n); await sleep(1500); }
    await scrollY(0); await sleep(1600);
    await page.evaluate(() => document.querySelector(".v-call").classList.add("__flash"));
    await sleep(1500);
    await scrollTo("#replyCard", "start"); await sleep(500);
    await click('#replyKinds [data-kind="scam_report"]');
  }, 900);
  // ---- 7. hindi
  await scene("hindi", async () => {
    await scrollY(0); await sleep(600);
    await page.evaluate(() => { const s = document.getElementById("reLang"); s.value = "hi"; s.dispatchEvent(new Event("change")); });
    await page.waitForSelector("#result:not([hidden])"); await sleep(3000);
    await page.evaluate(() => document.getElementById("listenBtn").classList.add("__flash"));
  });
  // ---- 8. AWS
  await scene("aws", async () => {
    await ov(`<p class="k">Built on AWS · Free Tier</p><h1 style="font-size:52px;margin-bottom:30px">Serverless, <em>end to end</em>.</h1><img class="arch" src="${img("deliverables/Architecture_Diagram.png")}">`);
  }, 600);
  // ---- 9. close
  await scene("close", async () => {
    await ov(`<p class="k">Kagaz Saathi</p><h1>More than a translator.<br><em>Cheaper</em> than an agent.</h1><p style="font-size:22px;color:#3a3a3a;max-width:900px;line-height:1.6">Plain words · Deadlines · Write my reply · Scam X-ray · 12 Indian languages</p>`);
  }, 300);
  await scene("tagline", async () => {
    await ov(`<div style="text-align:center"><svg viewBox="0 0 32 32" width="70" height="70"><path d="M7 5 L16 18 L25 5 L21 5 L16 12 L11 5 Z M14 20 L16 27 L18 20 Z" fill="#c8102e"/></svg>
      <h1 style="margin:24px auto 18px">हर कागज़, <em>आपकी भाषा में।</em></h1><p class="k" style="justify-content:center">dq7yka1tc1ogl.cloudfront.net</p></div>`);
  }, 2600);

  const video = page.video(); await ctx.close(); await b.close();
  fs.writeFileSync(path.join(out, "marks.json"), JSON.stringify(marks, null, 1));
  console.log(await video.path()); console.log(JSON.stringify(marks));
})();
