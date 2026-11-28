// E2E test of interactive features. Usage: node tools/feature_test.js <baseUrl> <outDir>
const { chromium, devices } = require("playwright");
(async () => {
  const [base, out] = process.argv.slice(2);
  const b = await chromium.launch(); const errors = [];
  for (const [name, opts] of [["desktop", { viewport: { width: 1440, height: 900 } }], ["mobile", { ...devices["Pixel 7"] }]]) {
    const ctx = await b.newContext(opts); const p = await ctx.newPage();
    p.on("pageerror", (e) => errors.push(name + ": " + e.message));
    await p.goto(base); await p.waitForTimeout(600);
    for (let y = 0; y < 9000; y += 500) { await p.mouse.wheel(0, 500); await p.waitForTimeout(120); }   // trigger reveals
    await p.waitForTimeout(3500);
    await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(300);
    await p.screenshot({ path: `${out}/${name}-home-full.png`, fullPage: true });
    // USP: try on a sample -> explanation + auto-drafted letter
    await p.click("#uspTry");
    await p.waitForSelector("#result:not([hidden])", { timeout: 60000 });
    await p.waitForFunction(() => !document.getElementById("letterOut").hidden && !document.getElementById("letterText").classList.contains("typing"), null, { timeout: 60000 });
    console.log(name, "letter starts:", JSON.stringify((await p.textContent("#letterText")).slice(0, 40)));
    await p.locator("#replyCard").screenshot({ path: `${out}/${name}-reply.png` });
    // steps toggle
    await p.click("[data-step='0']"); await p.click("[data-step='1']");
    console.log(name, "progress:", await p.textContent(".progress-row .micro"), "countdown:", await p.textContent(".countdown"));
    // scam + x-ray tab
    await p.click("#backBtn"); await p.click("[data-sample=scam]");
    await p.waitForSelector("#result:not([hidden])", { timeout: 60000 });
    await p.click(".tab:has-text('X-ray')");
    const marks = await p.locator("#xrayText .xr").count();
    await p.locator("#xrayText .xr.danger").first().click();
    console.log(name, "x-ray marks:", marks, "why:", (await p.textContent("#xrayWhy")).slice(0, 60));
    await p.screenshot({ path: `${out}/${name}-scam-xray.png`, fullPage: name === "mobile" });
    await p.click("#replyKinds [data-kind=scam_report]");
    await p.waitForFunction(() => !document.getElementById("letterText").classList.contains("typing"), null, { timeout: 60000 });
    console.log(name, "scam letter:", JSON.stringify((await p.textContent("#letterText")).slice(0, 50)));
    await ctx.close();
  }
  console.log("errors:", errors.length ? errors : "none"); await b.close();
})();
