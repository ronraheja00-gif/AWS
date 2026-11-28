// End-to-end UI check + screenshots for the deliverables. Usage: node tools/screenshots.js <baseUrl> <outDir>
const { chromium, devices } = require("playwright");
(async () => {
  const [base, out] = process.argv.slice(2);
  const b = await chromium.launch();
  const ctx = await b.newContext({ ...devices["Pixel 7"], locale: "hi-IN" });
  const p = await ctx.newPage();
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.goto(base);
  await p.evaluate(() => localStorage.setItem("ks_ui", "en"));
  await p.reload();
  await p.screenshot({ path: `${out}/1-home.png` });

  for (const [sample, lang, ui, file] of [["electricity", "hi", "hi", "2-electricity-hindi"], ["scam", "hi", "hi", "3-scam-hindi"], ["scholarship", "en", "en", "4-scholarship-english"]]) {
    await p.evaluate(([l, u]) => { localStorage.setItem("ks_out", l); localStorage.setItem("ks_ui", u); }, [lang, ui]);
    await p.goto(base);
    await p.click(`.sample[data-sample=${sample}]`);
    await p.waitForSelector("#result:not([hidden])", { timeout: 60000 });
    await p.waitForTimeout(400);
    await p.screenshot({ path: `${out}/${file}.png` });
    await p.screenshot({ path: `${out}/${file}-full.png`, fullPage: true });
  }
  // follow-up question
  await p.fill("#askInput", "Where do I submit this?");
  await p.click("#askForm button[type=submit]");
  await p.waitForFunction(() => document.querySelector(".msg.bot") && document.querySelector(".msg.bot").textContent !== "…", null, { timeout: 60000 });
  await p.locator("#askCard").screenshot({ path: `${out}/5-ask.png` });
  // shared link
  const id = await p.evaluate(async () => (await (await fetch("/api/share", { method: "POST", body: JSON.stringify({ document: { title: "Shared test", summary: "ok", language: "en", urgency: "low", scam_risk: "low" } }) })).json()).id);
  await p.goto(`${base}/?s=${id}`);
  await p.waitForSelector(".shared-note");
  console.log("shared view ok; page errors:", errors.length ? errors : "none");
  await b.close();
})();
