// End-to-end UI check + screenshots (mobile + desktop). Usage: node tools/screenshots.js <baseUrl> <outDir>
const { chromium, devices } = require("playwright");
(async () => {
  const [base, out] = process.argv.slice(2);
  const b = await chromium.launch();
  const errors = [];
  for (const [name, opts] of [["mobile", { ...devices["Pixel 7"] }], ["desktop", { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 }]]) {
    const ctx = await b.newContext(opts);
    const p = await ctx.newPage();
    p.on("pageerror", (e) => errors.push(name + ": " + e.message));
    p.on("console", (m) => m.type() === "error" && !/fonts\.g/.test(m.text()) && errors.push(name + " console: " + m.text()));
    await p.goto(base); await p.waitForTimeout(500);
    await p.screenshot({ path: `${out}/${name}-1-home.png` });
    await p.click("[data-sample=electricity]");
    await p.waitForSelector("#result:not([hidden])", { timeout: 90000 }); await p.waitForTimeout(400);
    await p.screenshot({ path: `${out}/${name}-2-result.png`, fullPage: name === "mobile" });
    await p.click("#backBtn");
    await p.click("[data-sample=scam]");
    await p.waitForSelector("#result:not([hidden])", { timeout: 90000 }); await p.waitForTimeout(400);
    await p.screenshot({ path: `${out}/${name}-3-scam.png` });
    // tabs + ask
    await p.click(".tab:nth-child(2)").catch(() => {});
    await p.fill("#askInput", "Is this real?"); await p.click("#askForm button[type=submit]");
    await p.waitForFunction(() => !document.querySelector(".msg.typing"), null, { timeout: 90000 });
    // re-explain in another language
    await p.selectOption("#reLang", "hi");
    await p.waitForSelector("#result:not([hidden])", { timeout: 90000 }); await p.waitForTimeout(400);
    await p.screenshot({ path: `${out}/${name}-4-hindi.png` });
    // history
    await p.click("#historyBtn"); await p.waitForTimeout(300);
    await p.screenshot({ path: `${out}/${name}-5-history.png` });
    console.log(name, "history items:", await p.locator(".h-item").count());
    await ctx.close();
  }
  console.log("errors:", errors.length ? errors : "none");
  await b.close();
})();
