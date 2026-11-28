// Records a captioned walkthrough of the app. Usage: node tools/record_demo.js <baseUrl> <outDir>
const { chromium } = require("playwright");
const W = 432, H = 768;
(async () => {
  const [base, out] = process.argv.slice(2);
  const b = await chromium.launch();
  // Render at 2x via CSS zoom so the recording is sharp (720x1280-ish) while the layout stays phone-sized.
  const ctx = await b.newContext({ viewport: { width: W * 2, height: H * 2 }, deviceScaleFactor: 1, hasTouch: true,
    recordVideo: { dir: out, size: { width: W * 2, height: H * 2 } } });
  await ctx.addInitScript(() => document.addEventListener("DOMContentLoaded", () => { document.documentElement.style.zoom = "2"; }));
  const p = await ctx.newPage();
  const wait = (ms) => p.waitForTimeout(ms);
  const card = async (html, ms) => {
    await p.setContent(`<html style="zoom:2"><body style="margin:0;height:50vh;display:grid;place-items:center;background:#0f5c4d;color:#fff;font-family:'Noto Sans',sans-serif;text-align:center;padding:28px;box-sizing:border-box">${html}</body>`);
    await wait(ms);
  };
  const cap = async (text) => p.evaluate((t) => {
    let d = document.getElementById("__cap");
    if (!d) { d = document.createElement("div"); d.id = "__cap";
      d.style.cssText = "position:fixed;left:10px;right:10px;bottom:14px;z-index:99;background:rgba(15,20,30,.88);color:#fff;font:600 17px/1.35 'Noto Sans',sans-serif;padding:12px 14px;border-radius:14px;text-align:center;box-shadow:0 4px 14px rgba(0,0,0,.3)";
      document.body.appendChild(d); }
    d.textContent = t;
  }, text);
  const scroll = async (sel) => { await p.locator(sel).scrollIntoViewIfNeeded(); await p.evaluate((s) => document.querySelector(s).scrollIntoView({ behavior: "smooth", block: "start" }), sel); };

  await card(`<div><div style="font-size:64px">📄</div><h1 style="font-size:34px;margin:8px 0">Kagaz Saathi</h1><p style="font-size:20px">कागज़ साथी</p><p style="font-size:18px;opacity:.9">Snap any official paper.<br>Understand it in your language.</p></div>`, 3500);
  await card(`<div style="font-size:21px;line-height:1.5"><p>Only <b>1 in 10</b> Indians speak English.</p><p>Yet bills, bank letters and govt notices are in difficult English.</p><p>People miss deadlines, lose scholarships…</p><p>…and fall for fake <b>"digital arrest"</b> notices.</p></div>`, 6500);

  await p.goto(base);
  await p.evaluate(() => { localStorage.setItem("ks_ui", "en"); localStorage.setItem("ks_out", "hi"); });
  await p.reload(); await wait(600);
  await cap("No app install, no login. Choose from 12 Indian languages.");
  await wait(3500);
  await cap("Take a photo of the paper - here, an electricity notice.");
  await p.locator(".sample-row").scrollIntoViewIfNeeded(); await wait(1800);
  await p.click(".sample[data-sample=electricity]");
  await p.waitForSelector("#result:not([hidden])"); await wait(400);
  await cap("In seconds: what it means, in simple Hindi - and it can read it aloud 🔊");
  await wait(4500);
  await scroll("#dlCard"); await cap("Deadline with a countdown + one-tap reminder. Money owed. Exact steps."); await wait(4500);
  await scroll("#stepsCard"); await wait(3000);
  await scroll("#docsCard"); await cap("A checklist of documents to carry - so one trip to the office is enough."); await p.click("#dn0"); await wait(900); await p.click("#dn1"); await wait(2500);

  await p.click("#newBtn"); await wait(500);
  await cap("Now a scary 'police' notice…"); await p.locator(".sample-row").scrollIntoViewIfNeeded(); await wait(1800);
  await p.click(".sample[data-sample=scam]");
  await p.waitForSelector("#result:not([hidden])"); await wait(300);
  await cap("🚨 STOP - it's a SCAM. It shows exactly why, and one tap calls the 1930 cyber-fraud helpline."); await wait(6500);

  await p.click("#newBtn"); await p.click("#uiLangBtn");
  await p.evaluate(() => { localStorage.setItem("ks_out", "en"); document.getElementById("outLang").value = "en"; });
  await cap("Students: a scholarship letter - what to fix, by when."); await p.locator(".sample-row").scrollIntoViewIfNeeded(); await wait(1800);
  await p.click(".sample[data-sample=scholarship]");
  await p.waitForSelector("#result:not([hidden])"); await wait(3500);
  await scroll("#askCard"); await cap("Ask follow-up questions - by typing or by voice 🎤");
  await p.type("#askInput", "Where do I submit this?", { delay: 60 }); await p.click("#askForm button[type=submit]"); await wait(3500);
  await scroll("#result"); await p.evaluate(() => window.scrollTo(0, 0));
  await cap("Share on WhatsApp so family can help 🟢"); await wait(3500);

  await card(`<div style="font-size:18px;line-height:1.5"><h2>Built on AWS · Free Tier</h2><p>CloudFront + S3 → API Gateway → Lambda</p><p><b>Amazon Bedrock (Nova Lite)</b><br>reads the photo, explains, translates & checks for fraud</p><p><b>Amazon Polly</b> speaks Hindi<br><b>DynamoDB</b> share links (auto-expire)</p><p>Photos are never stored.</p></div>`, 6500);
  await card(`<div><h1 style="font-size:30px">Kagaz Saathi</h1><p style="font-size:20px">Har kagaz, aapki bhasha mein.</p><p style="font-size:16px;opacity:.85">Every paper, in your language.</p></div>`, 3500);

  const v = p.video(); await ctx.close(); await b.close();
  console.log(await v.path());
})();
