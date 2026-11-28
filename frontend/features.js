// Interactive features: Scam X-ray engine, live jargon demo, typewriter letter, count-up, scroll reveal.
(() => {
  "use strict";
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  // ---------------------------------------------------------------- Scam X-ray (runs fully on the device)
  const OFFICIAL_DOMAINS = [/\.gov\.in$/, /\.nic\.in$/, /^gov\.in$/, /(^|\.)rbi\.org\.in$/, /(^|\.)npci\.org\.in$/, /(^|\.)onlinesbi\.sbi$/, /(^|\.)sbi\.co\.in$/,
    /(^|\.)irctc\.co\.in$/, /(^|\.)india\.gov\.in$/, /(^|\.)epfindia\.gov\.in$/, /(^|\.)uidai\.gov\.in$/, /(^|\.)incometax\.gov\.in$/, /(^|\.)cybercrime\.gov\.in$/];
  const HELPLINES = { "1930": "National Cyber Crime Helpline", "1912": "Electricity complaint helpline", "112": "National emergency number",
    "14567": "Elder line (senior citizens)", "1098": "Childline", "181": "Women helpline", "1800": "Toll-free number" };
  const TRIGGERS = /\b(digital arrest|arrest(ed)?|within \d+\s?(hours?|hrs|minutes?|mins)|immediately|urgent(ly)?|blocked|suspended|OTP|PIN|do not inform|money laundering|KYC (expired|update))\b/gi;
  const RE = new RegExp([
    "(?<upi>[a-z0-9._-]{2,}@[a-z]{2,}(?:\\.[a-z]{2,})*)",
    "(?<url>(?:https?:\\/\\/)?(?:www\\.)?[a-z0-9-]+(?:\\.[a-z0-9-]+)*\\.(?:in|com|org|net|co|info|xyz|online|site|top|live|sbi|gov)(?:\\/[^\\s,)]*)?)",
    "(?<phone>(?:\\+91[\\s-]?)?[6-9][0-9X]{4}[\\s-]?[0-9X]{5}|\\b1800[\\s-]?\\d{3}[\\s-]?\\d{4}\\b|\\b(?:1930|1912|112|14567|1098|181)\\b)",
    "(?<money>(?:Rs\\.?|₹|INR)\\s?[\\d,]+(?:\\.\\d+)?(?:\\/-)?)",
  ].join("|"), "gi");

  function classify(kind, raw, ctx) {
    const v = raw.trim();
    if (kind === "upi") {
      if (/\.[a-z]{2,}$/i.test(v.split("@")[1] || "")) {   // e-mail address
        const dom = v.split("@")[1].toLowerCase();
        if (OFFICIAL_DOMAINS.some((r) => r.test(dom))) return ["safe", "Official government e-mail domain."];
        return ["check", "Personal / unknown e-mail. Government offices use official domains like .gov.in or .nic.in."];
      }
      return ctx.risky ? ["danger", "Personal UPI ID. Government offices, police and banks never ask you to pay to a personal UPI ID."]
                       : ["check", "UPI ID. Only pay after confirming it on the official website or at the office."];
    }
    if (kind === "url") {
      const host = v.replace(/^https?:\/\//i, "").replace(/^www\./i, "").split("/")[0].toLowerCase();
      if (OFFICIAL_DOMAINS.some((r) => r.test(host))) return ["safe", `Official website (${host}).`];
      if (/gov|sbi|rbi|kyc|police|cyber|uidai|aadhaar|electric|bijli|refund|verify/i.test(host))
        return ["danger", `Look-alike website (${host}). It uses official-sounding words but is not an official domain.`];
      return ["check", `Unknown website (${host}). Open official sites by typing the address yourself, not from a message.`];
    }
    if (kind === "phone") {
      const digits = v.replace(/\D/g, "");
      const key = Object.keys(HELPLINES).find((k) => digits === k || (k === "1800" && digits.startsWith("1800")));
      if (key) return ["safe", `${HELPLINES[key]}. A known official helpline.`];
      return ctx.risky ? ["danger", "Personal mobile number. Real police and offices do not run cases over WhatsApp or private mobiles."]
                       : ["check", "Mobile number. Verify it on the official website before calling."];
    }
    if (kind === "money") return ["money", ctx.risky ? "Amount demanded. Do not pay." : "Amount mentioned in the paper."];
    return ["danger", "Pressure tactic. Scammers create panic so you act without thinking."];
  }

  function xray(text, risk = "low") {
    const ctx = { risky: risk === "high" || risk === "medium" };
    const found = [];
    // pass 1: entities
    let out = "", last = 0;
    const src = String(text || "");
    for (const m of src.matchAll(RE)) {
      const kind = Object.keys(m.groups).find((k) => m.groups[k]);
      const [cls, why] = classify(kind, m[0], ctx);
      out += markTriggers(src.slice(last, m.index), found);
      out += `<mark class="xr ${cls}" tabindex="0" data-why="${esc(why)}">${esc(m[0])}</mark>`;
      found.push(cls); last = m.index + m[0].length;
    }
    out += markTriggers(src.slice(last), found);
    const counts = { danger: found.filter((c) => c === "danger").length, check: found.filter((c) => c === "check").length, safe: found.filter((c) => c === "safe").length };
    return { html: out, counts };
  }
  function markTriggers(chunk, found) {
    return esc(chunk).replace(TRIGGERS, (w) => { found.push("danger"); return `<mark class="xr danger" tabindex="0" data-why="Pressure tactic. Scammers create panic so you act without thinking.">${w}</mark>`; });
  }
  function wireXray(textEl, whyEl) {
    const pick = (mk) => {
      textEl.querySelectorAll(".xr.on").forEach((x) => x.classList.remove("on"));
      mk.classList.add("on");
      whyEl.innerHTML = `<b>${esc(mk.textContent)}</b> — ${esc(mk.dataset.why)}`;
      whyEl.className = "xray-why show " + [...mk.classList].find((c) => ["danger", "check", "safe", "money"].includes(c));
    };
    textEl.onclick = (e) => { const mk = e.target.closest(".xr"); if (mk) pick(mk); };
    textEl.onkeydown = (e) => { const mk = e.target.closest(".xr"); if (mk && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); pick(mk); } };
    textEl.onmouseover = (e) => { const mk = e.target.closest(".xr"); if (mk && matchMedia("(hover: hover)").matches) pick(mk); };
    return pick;
  }
  window.XRay = { xray, wireXray };

  // ---------------------------------------------------------------- home: live jargon -> plain demo
  const DEMO = [
    ["Original", "Arrears amounting to Rs. 2,340/- are outstanding against the above consumer number. You are hereby informed to clear the arrears on or before 12/12/2026, failing which the supply will be disconnected without further notice u/s 56(1).", "Legal English · 44 words"],
    ["English", "Pay ₹2,340 by 12 December, or your electricity will be cut.", "Plain English · 11 words"],
    ["हिंदी", "12 दिसंबर तक ₹2,340 भरें, वरना बिजली कट जाएगी।", "Hindi"],
    ["தமிழ்", "டிசம்பர் 12க்குள் ₹2,340 கட்டுங்கள், இல்லையெனில் மின்சாரம் துண்டிக்கப்படும்.", "Tamil"],
    ["বাংলা", "১২ ডিসেম্বরের মধ্যে ₹২,৩৪০ জমা দিন, নইলে বিদ্যুৎ সংযোগ কেটে দেওয়া হবে।", "Bengali"],
  ];
  function initDemo() {
    const tabs = document.getElementById("demoTabs"), txt = document.getElementById("demoText"), meta = document.getElementById("demoMeta"), bar = document.getElementById("demoBar");
    if (!tabs) return;
    let i = 0, timer, auto = true;
    tabs.innerHTML = DEMO.map(([l], k) => `<button class="demo-tab" role="tab" data-k="${k}">${esc(l)}</button>`).join("");
    const go = (k) => {
      i = k;
      tabs.querySelectorAll(".demo-tab").forEach((b, n) => b.setAttribute("aria-selected", n === k));
      txt.classList.remove("in"); void txt.offsetWidth;
      txt.textContent = DEMO[k][1]; txt.classList.toggle("jargon", k === 0); txt.classList.add("in");
      meta.textContent = DEMO[k][2];
      bar.style.transition = "none"; bar.style.width = "0"; void bar.offsetWidth;
      if (auto) { bar.style.transition = "width 3.2s linear"; bar.style.width = "100%"; }
    };
    const loop = () => { clearTimeout(timer); if (auto) timer = setTimeout(() => { go((i + 1) % DEMO.length); loop(); }, 3200); };
    tabs.onclick = (e) => { const b = e.target.closest(".demo-tab"); if (!b) return; auto = false; clearTimeout(timer); go(+b.dataset.k); };
    go(0); loop();
  }

  // ---------------------------------------------------------------- home: typewriter letter
  const USP_LETTER = "To,\nThe Assistant Engineer,\nNagar Vidyut Vitaran Nigam Ltd.\n\nSubject: Request to pay electricity dues in instalments — Consumer No. 170234998812\n\nRespected Sir/Madam,\n\nI received your notice regarding arrears of Rs. 2,340, payable by 12/12/2026. Due to a temporary financial difficulty, I request permission to pay in two instalments, and that my supply is not disconnected in the meantime.\n\nYours faithfully,\nRamesh Kale";
  function typewrite(el, text, speed = 14, done) {
    let n = 0; el.textContent = ""; el.classList.add("typing");
    const step = () => {
      n = Math.min(text.length, n + (text[n] === "\n" ? 1 : 2));
      el.textContent = text.slice(0, n);
      if (n < text.length) el._tw = setTimeout(step, speed); else { el.classList.remove("typing"); done && done(); }
    };
    clearTimeout(el._tw); step();
  }
  window.typewrite = typewrite;

  // ---------------------------------------------------------------- reveal + count-up
  function initReveal() {
    const els = document.querySelectorAll(".reveal");
    if (!("IntersectionObserver" in window)) { els.forEach((e) => e.classList.add("in")); return; }
    const io = new IntersectionObserver((entries) => entries.forEach((en) => {
      if (!en.isIntersecting) return;
      en.target.classList.add("in"); io.unobserve(en.target);
      if (en.target.querySelector("#uspLetter")) typewrite(document.getElementById("uspLetter"), USP_LETTER, 12);
    }), { threshold: 0.18 });
    els.forEach((e) => io.observe(e));
  }
  function countUp(el, to, ms = 1400) {
    const t0 = performance.now(); const f = (t) => { const p = Math.min(1, (t - t0) / ms); el.textContent = Math.round(to * (1 - Math.pow(1 - p, 3))).toLocaleString("en-IN"); if (p < 1) requestAnimationFrame(f); }; requestAnimationFrame(f);
  }
  window.countUp = countUp;

  function initXrayDemo() {
    const el = document.getElementById("xrayDemo"); if (!el) return;
    const text = "URGENT: DIGITAL ARREST WARRANT. Your Aadhar is linked with money laundering. Deposit Rs 49,999 to UPI verify.case@ybl within 2 hours or visit www.cyber-police-verify.in. Contact Inspector on WhatsApp +91 98XXX XXX21. Do not inform family. Genuine help: report at cybercrime.gov.in or call 1930.";
    el.innerHTML = xray(text, "high").html;
    const pick = wireXray(el, document.getElementById("xrayDemoWhy"));
    const first = el.querySelector(".xr.danger"); if (first) pick(first);
  }

  document.addEventListener("DOMContentLoaded", () => {
    initDemo(); initReveal(); initXrayDemo();
    document.querySelectorAll("[data-count]").forEach((el) => countUp(el, +el.dataset.count));
  });
})();
