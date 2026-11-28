// node tools/render.js <html> <out.png|out.pdf> [width height]
const { chromium } = require("playwright");
(async () => {
  const [src, out, w = 1400, h = 780] = process.argv.slice(2);
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: +w, height: +h }, deviceScaleFactor: 2 });
  await p.goto("file://" + require("path").resolve(src));
  await p.waitForTimeout(300);
  if (out.endsWith(".pdf")) await p.pdf({ path: out, format: "A4", printBackground: true, margin: { top: "14mm", bottom: "14mm", left: "14mm", right: "14mm" } });
  else await p.screenshot({ path: out });
  await b.close();
})();
