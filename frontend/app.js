(() => {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const store = {
    get: (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (_) { return d; } },
    set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) { /* storage full / private mode */ } },
  };
  const state = {
    files: [], sample: null, result: null, shared: false, audio: null, speaking: false, tab: null,
    ui: store.get("ks_ui", "en"), out: store.get("ks_out", "en"), large: store.get("ks_large", false),
    history: store.get("ks_history", []), lastView: "home",
  };

  // ------------------------------------------------------------------ i18n
  const t = (k, ...a) => { const v = (I18N[state.ui] || I18N.en)[k] ?? I18N.en[k]; return typeof v === "function" ? v(...a) : v; };
  function applyI18n() {
    document.documentElement.lang = state.ui;
    document.querySelectorAll("[data-i18n]").forEach((el) => (el.textContent = t(el.dataset.i18n)));
    document.querySelectorAll("[data-i18n-html]").forEach((el) => (el.innerHTML = t(el.dataset.i18nHtml)));
    document.querySelectorAll("[data-i18n-ph]").forEach((el) => (el.placeholder = t(el.dataset.i18nPh)));
    $("uiLangBtn").textContent = state.ui === "en" ? "हिं" : "EN";
    if (state.result) render(state.result);
    renderHistoryCount();
  }
  $("uiLangBtn").onclick = () => { state.ui = state.ui === "en" ? "hi" : "en"; store.set("ks_ui", state.ui); applyI18n(); loadStats(); };

  // text size
  const applySize = () => document.documentElement.classList.toggle("large", state.large);
  $("sizeBtn").onclick = () => { state.large = !state.large; store.set("ks_large", state.large); applySize(); };

  // output language selectors
  for (const sel of [$("outLang"), $("reLang")]) OUT_LANGS.forEach(([c, n]) => sel.add(new Option(n, c)));
  $("outLang").value = state.out;
  $("outLang").onchange = (e) => { state.out = e.target.value; store.set("ks_out", state.out); };
  $("reLang").onchange = (e) => { state.out = e.target.value; store.set("ks_out", state.out); $("outLang").value = state.out; explain(true); };

  // ------------------------------------------------------------------ views
  function show(view) {
    for (const v of ["home", "loading", "result", "history"]) $(v).hidden = v !== view;
    $("navHome").classList.toggle("active", view !== "history"); $("historyBtn").classList.toggle("active", view === "history");
    if (view !== "loading" && view !== "history") state.lastView = view;
    window.scrollTo({ top: 0 });
  }
  let toastTimer;
  function toast(msg) { const el = $("toast"); el.textContent = msg; el.hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(() => (el.hidden = true), 1800); }
  let errTimer;
  function showError(msg) { const el = $("error"); el.textContent = msg; el.hidden = !msg; clearTimeout(errTimer); if (msg) errTimer = setTimeout(() => (el.hidden = true), 6000); }

  // ------------------------------------------------------------------ api
  async function api(path, body) {
    const res = await fetch("/api/" + path, body === undefined ? {} : { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
    let data = {};
    try { data = await res.json(); } catch (_) { /* non-JSON */ }
    if (!res.ok) throw new Error(data.error || t("errGeneric"));
    return data;
  }
  async function loadStats() {
    try { const s = await api("stats"); if (s.explained > 0) { $("counter").textContent = s.explained.toLocaleString("en-IN"); $("counterBox").hidden = false; } } catch (_) { /* optional */ }
  }

  // ------------------------------------------------------------------ files
  function compressImage(blob, maxDim = 1600, quality = 0.82) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const c = document.createElement("canvas");
        c.width = Math.round(img.width * scale); c.height = Math.round(img.height * scale);
        c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
        const thumb = document.createElement("canvas"); const ts = 200 / Math.max(c.width, c.height);
        thumb.width = c.width * ts; thumb.height = c.height * ts; thumb.getContext("2d").drawImage(c, 0, 0, thumb.width, thumb.height);
        URL.revokeObjectURL(img.src);
        resolve({ type: "image/jpeg", data: c.toDataURL("image/jpeg", quality).split(",")[1], preview: thumb.toDataURL("image/jpeg", 0.6) });
      };
      img.onerror = reject;
      img.src = URL.createObjectURL(blob);
    });
  }
  const readB64 = (f) => new Promise((r) => { const fr = new FileReader(); fr.onload = () => r(fr.result.split(",")[1]); fr.readAsDataURL(f); });

  async function addFiles(list, sample = null) {
    for (const f of list) {
      if (state.files.length >= 3) { toast(t("maxPages")); break; }
      if (f.type === "application/pdf") {
        if (f.size > 3_000_000) { showError(t("errPdf")); continue; }
        state.files.push({ type: f.type, data: await readB64(f), name: f.name });
      } else if (f.type.startsWith("image/")) {
        state.files.push(await compressImage(f));
      }
    }
    state.sample = sample;
    renderThumbs();
  }
  function renderThumbs() {
    const box = $("thumbs");
    box.innerHTML = state.files.map((f, i) => `<div class="thumb">${f.preview ? `<img src="${f.preview}" alt="">` : `<span class="pdf">PDF<br>${esc(f.name || "")}</span>`}
      <button class="rm" data-rm="${i}" aria-label="Remove">${icon("x")}</button></div>`).join("")
      + (state.files.length && state.files.length < 3 ? `<button class="add-more" id="addMore" aria-label="Add page">+</button>` : "");
    box.querySelectorAll("[data-rm]").forEach((b) => (b.onclick = (e) => { e.stopPropagation(); state.files.splice(+b.dataset.rm, 1); state.sample = null; renderThumbs(); }));
    const add = $("addMore"); if (add) add.onclick = (e) => { e.stopPropagation(); $("fileInput").click(); };
    $("drop").classList.toggle("has-files", state.files.length > 0);
    updateExplainBtn();
  }
  const updateExplainBtn = () => ($("explainBtn").disabled = !state.files.length && !$("pasteText").value.trim());

  const drop = $("drop");
  drop.onclick = () => { if (!state.files.length) $("fileInput").click(); };
  drop.onkeydown = (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); $("fileInput").click(); } };
  ["dragenter", "dragover"].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.add("over"); }));
  ["dragleave", "drop"].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.remove("over"); }));
  drop.addEventListener("drop", (e) => addFiles(e.dataTransfer.files));
  document.addEventListener("paste", (e) => {
    if ($("home").hidden || e.target.tagName === "TEXTAREA" || e.target.tagName === "INPUT") return;
    const imgs = [...(e.clipboardData?.files || [])].filter((f) => f.type.startsWith("image/") || f.type === "application/pdf");
    if (imgs.length) { e.preventDefault(); addFiles(imgs); }
  });
  $("fileInput").onchange = (e) => { addFiles(e.target.files); e.target.value = ""; };
  $("cameraInput").onchange = (e) => { addFiles(e.target.files); e.target.value = ""; };
  $("cameraBtn").onclick = () => $("cameraInput").click();
  $("galleryBtn").onclick = () => $("fileInput").click();
  $("pasteToggle").onclick = () => { const ta = $("pasteText"); ta.hidden = !ta.hidden; if (!ta.hidden) ta.focus(); };
  $("pasteText").oninput = updateExplainBtn;

  document.querySelectorAll("[data-sample]").forEach((b) => (b.onclick = async () => {
    const blob = await (await fetch(`samples/${b.dataset.sample}.jpg`)).blob();
    state.files = [];
    await addFiles([new File([blob], b.dataset.sample + ".jpg", { type: "image/jpeg" })], b.dataset.sample);
    explain();
  }));

  // ------------------------------------------------------------------ explain
  let loadTimer;
  async function explain(relang = false) {
    showError(""); stopSpeaking();
    const prev = state.lastView;
    let text = $("pasteText").value;
    // Re-explaining a paper we have no image for (opened from history / shared link): use its transcription.
    if (relang && !state.files.length && state.result) text = state.result.original_text || [state.result.title, state.result.summary].join("\n");
    show("loading");
    const msgs = t("loading"); let i = 0;
    $("loadingMsg").textContent = msgs[0];
    clearInterval(loadTimer); loadTimer = setInterval(() => ($("loadingMsg").textContent = msgs[++i % msgs.length]), 2200);
    try {
      const data = await api("explain", { language: state.out, files: state.files.map(({ type, data }) => ({ type, data })), text, sample: state.sample });
      data._id = Date.now().toString(36); data._at = Date.now();
      data._thumb = state.files.find((f) => f.preview)?.preview || null;
      state.result = data; state.shared = false; state.tab = null;
      saveHistory(data);
      render(data); show("result"); loadStats();
      if (state.autoDraft) { const k = state.autoDraft; state.autoDraft = null; setTimeout(() => { $("replyCard").scrollIntoView({ behavior: "smooth", block: "center" }); draftLetter(k); }, 500); }
    } catch (err) {
      showError(err.message); show(prev === "result" ? "result" : "home");
    } finally { clearInterval(loadTimer); }
  }
  $("explainBtn").onclick = () => explain();

  // ------------------------------------------------------------------ render
  const daysUntil = (d) => Math.ceil((new Date(d + "T23:59:59") - new Date()) / 86400000);
  const fmtDate = (d) => new Date(d + "T00:00:00").toLocaleDateString(state.ui === "hi" ? "hi-IN" : "en-IN", { day: "numeric", month: "short", year: "numeric" });

  function render(r) {
    $("result").dir = r.language === "ur" ? "rtl" : "ltr";
    $("reLang").value = r.language || state.out;
    $("sharedNote").hidden = !state.shared;

    // verdict
    const risk = ["low", "medium", "high"].includes(r.scam_risk) ? r.scam_risk : "low";
    $("verdict").className = "verdict " + risk;
    $("verdict").innerHTML = `<span class="v-dot"></span><span class="v-text">${t("verdict")[risk]}</span><span class="v-sub">${t("verdictSub")[risk]}</span>
      ${risk !== "low" ? `<a class="v-call" href="tel:1930">${icon("phone")}${t("call1930")}</a>` : ""}`;
    const oldFlags = document.querySelector(".flags"); if (oldFlags) oldFlags.remove();
    if (risk !== "low" && r.red_flags?.length) $("verdict").insertAdjacentHTML("afterend", `<ul class="flags">${r.red_flags.map((f) => `<li>${esc(f)}</li>`).join("")}</ul>`);

    $("rHeadline").textContent = r.headline || r.title;
    $("rIssued").textContent = [DOC_TYPES[r.doc_type] || DOC_TYPES.other, r.issued_by].filter(Boolean).join(" · ");
    $("rNext").textContent = r.next_step || (r.action_steps || [])[0] || "";
    $("nextBox").hidden = !$("rNext").textContent;
    $("rSummary").textContent = r.summary;

    // facts
    const facts = [];
    const dl = (r.deadlines || []).filter((d) => d.date).sort((a, b) => a.date.localeCompare(b.date))[0] || (r.deadlines || [])[0];
    if (dl) {
      const n = dl.date ? daysUntil(dl.date) : null;
      facts.push(`<div class="fact ${n !== null && n <= 7 && n >= 0 ? "hot" : ""}"><span class="micro">${t("deadline")}</span>
        <span class="fact-v">${esc(dl.date ? fmtDate(dl.date) : dl.text)}</span>
        ${dl.date && n >= 0 ? `<span class="countdown" data-until="${esc(dl.date)}"></span>` : ""}
        <span class="fact-s">${n !== null ? `<span class="days ${n <= 7 ? "soon" : ""}">${t("daysLeft", n)}</span> · ` : ""}${esc(dl.label)}</span>
        ${dl.date ? `<button class="remind" id="remindBtn">${t("remind")} →</button>` : ""}</div>`);
    }
    const am = (r.amounts || [])[0];
    if (am) facts.push(`<div class="fact"><span class="micro">${t("amount")}</span><span class="fact-v">${esc(am.value)}</span><span class="fact-s">${esc(am.label)}</span></div>`);
    facts.push(`<div class="fact"><span class="micro">${t("urgencyL")}</span><span class="fact-v" style="color:${r.urgency === "high" ? "var(--red)" : "inherit"}">${t("urgency")[r.urgency] || r.urgency}</span></div>`);
    $("facts").innerHTML = facts.join("");
    if ($("remindBtn")) $("remindBtn").onclick = () => addReminder(dl, r);

    // tabs
    const tabs = [];
    if (r.action_steps?.length) {
      const done = r._done || [];
      const nDone = r.action_steps.filter((_, i) => done.includes(i)).length;
      tabs.push(["steps", t("tSteps"), `<div class="progress-row"><span class="micro">${t("progress", nDone, r.action_steps.length)}</span><span class="pbar"><span style="width:${(100 * nDone) / r.action_steps.length}%"></span></span></div>
        <ol class="steps interactive">${r.action_steps.map((s, i) => `<li class="${done.includes(i) ? "done" : ""}" data-step="${i}" tabindex="0" role="checkbox" aria-checked="${done.includes(i)}"><span>${esc(s)}</span><span class="tick">✓</span></li>`).join("")}</ol>`]);
    }
    if (r.documents_needed?.length) tabs.push(["docs", t("tDocs"), `<ul class="check">${r.documents_needed.map((d) => `<li><label><input type="checkbox"><span>${esc(d)}</span></label></li>`).join("")}</ul>`]);
    if (r.key_points?.length || r.amounts?.length || r.deadlines?.length > 1)
      tabs.push(["points", t("tPoints"), `<ul class="plain">${(r.key_points || []).map((p) => `<li>${esc(p)}</li>`).join("")}</ul>
        ${(r.deadlines || []).length > 1 ? `<div class="amounts">${r.deadlines.map((d) => `<div class="amount"><span>${esc(d.label)}</span><b>${esc(d.date ? fmtDate(d.date) : d.text)}</b></div>`).join("")}</div>` : ""}
        ${(r.amounts || []).length ? `<div class="amounts">${r.amounts.map((a) => `<div class="amount"><span>${esc(a.label)}</span><b>${esc(a.value)}</b></div>`).join("")}</div>` : ""}`]);
    if (r.glossary?.length) tabs.push(["words", t("tWords"), `<dl class="gloss">${r.glossary.map((g) => `<dt>${esc(g.term)}</dt><dd>${esc(g.meaning)}</dd>`).join("")}</dl>`]);
    if (r.original_text) {
      const xr = XRay.xray(r.original_text, r.scam_risk);
      tabs.push(["xray", t("tXray"), `<div class="xray-legend"><span><i class="lg danger"></i>${xr.counts.danger} ${t("lgDanger")}</span><span><i class="lg check"></i>${xr.counts.check} ${t("lgCheck")}</span><span><i class="lg safe"></i>${xr.counts.safe} ${t("lgSafe")}</span></div>
        <p class="xray-text" id="xrayText">${xr.html}</p><p class="xray-why" id="xrayWhy">${t("xrHint")}</p>`]);
    }
    state.tabsHtml = tabs;
    if (!tabs.find((x) => x[0] === state.tab)) state.tab = tabs[0]?.[0];
    $("tabs").innerHTML = tabs.map(([id, label]) => `<button class="tab" role="tab" data-tab="${id}" aria-selected="${id === state.tab}">${esc(label)}</button>`).join("");
    $("tabs").querySelectorAll(".tab").forEach((b) => (b.onclick = () => { state.tab = b.dataset.tab; render(state.result); }));
    $("tabBody").innerHTML = (tabs.find((x) => x[0] === state.tab) || [])[2] || "";
    if ($("xrayText")) XRay.wireXray($("xrayText"), $("xrayWhy"));
    $("tabBody").querySelectorAll("[data-step]").forEach((li) => {
      const toggle = () => {
        const i = +li.dataset.step; const d = new Set(state.result._done || []);
        d.has(i) ? d.delete(i) : d.add(i); state.result._done = [...d];
        if (!state.shared) saveHistory(state.result);
        render(state.result);
        if (state.result._done.length === state.result.action_steps.length) toast(t("allDone"));
      };
      li.onclick = toggle; li.onkeydown = (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggle(); } };
    });
    tickCountdowns();
    renderReply(r);
    $("tabs").hidden = !tabs.length;

    // side: help + preview
    $("helpBox").innerHTML = `${r.contact ? `<span class="micro">${t("whereHelp")}</span><p>${esc(r.contact)}</p>` : ""}
      ${r.safety_advice ? `<p class="safe">${esc(r.safety_advice)}</p>` : ""}`;
    $("helpBox").hidden = !r.contact && !r.safety_advice;
    $("preview").innerHTML = state.files.filter((f) => f.preview).map((f) => `<img src="${f.preview}" alt="">`).join("") || (r._thumb ? `<img src="${r._thumb}" alt="">` : "");

    // ask
    $("askCard").hidden = state.shared;
    $("suggest").innerHTML = t("suggest").map((q) => `<button type="button">${esc(q)}</button>`).join("");
    $("suggest").querySelectorAll("button").forEach((c) => (c.onclick = () => { $("askInput").value = c.textContent; $("askForm").requestSubmit(); }));
    $("listenBtn").innerHTML = state.speaking ? `${icon("stop")}<span>${t("stop")}</span>` : `${icon("volume")}<span>${t("listen")}</span>`;
  }

  // ------------------------------------------------------------------ actions
  function addReminder(d, r) {
    const ymd = d.date.replace(/-/g, "");
    const next = new Date(d.date + "T00:00:00"); next.setDate(next.getDate() + 1);
    const ymd2 = `${next.getFullYear()}${String(next.getMonth() + 1).padStart(2, "0")}${String(next.getDate()).padStart(2, "0")}`;
    const title = `${d.label} — ${r.headline || r.title}`.slice(0, 120);
    const details = [r.next_step, "", ...(r.action_steps || []).map((s, i) => `${i + 1}. ${s}`), "", location.origin].join("\n");
    if (!/iPhone|iPad|Macintosh/.test(navigator.userAgent)) {
      window.open(`https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(title)}&dates=${ymd}/${ymd2}&details=${encodeURIComponent(details)}`, "_blank", "noopener");
      return;
    }
    const e = (s) => s.replace(/[\\,;]/g, (c) => "\\" + c).replace(/\n/g, "\\n");
    const ics = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//KagazSaathi//EN", "BEGIN:VEVENT", `UID:${Date.now()}@kagazsaathi`,
      `DTSTART;VALUE=DATE:${ymd}`, `DTEND;VALUE=DATE:${ymd2}`, `SUMMARY:${e(title)}`, `DESCRIPTION:${e(details)}`,
      "BEGIN:VALARM", "TRIGGER:-P2D", "ACTION:DISPLAY", `DESCRIPTION:${e(title)}`, "END:VALARM", "END:VEVENT", "END:VCALENDAR"].join("\r\n");
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([ics], { type: "text/calendar" })); a.download = "reminder.ics"; a.click();
  }

  const plainText = (r) => [r.headline || r.title, "", r.summary, "", `${t("nextStep")}: ${r.next_step}`, "",
    ...(r.deadlines || []).map((d) => `${t("deadline")}: ${d.date ? fmtDate(d.date) : d.text} — ${d.label}`),
    ...(r.amounts || []).map((a) => `${a.label}: ${a.value}`), "",
    ...(r.action_steps || []).map((s, i) => `${i + 1}. ${s}`),
    ...(r.scam_risk === "high" ? ["", `⚠ ${t("verdict").high}. ${t("verdictSub").high}. 1930`] : [])].join("\n").replace(/\n{3,}/g, "\n\n").trim();

  function stopSpeaking() {
    if (state.audio) { state.audio.pause(); state.audio = null; }
    if (window.speechSynthesis) speechSynthesis.cancel();
    state.speaking = false;
    $("listenBtn").classList.remove("on");
    $("listenBtn").innerHTML = `${icon("volume")}<span>${t("listen")}</span>`;
  }
  $("listenBtn").onclick = async () => {
    if (state.speaking) return stopSpeaking();
    const r = state.result; if (!r) return;
    state.speaking = true; $("listenBtn").classList.add("on");
    $("listenBtn").innerHTML = `${icon("stop")}<span>${t("stop")}</span>`;
    const text = [r.headline, r.summary, r.next_step, ...(r.action_steps || []).slice(0, 3)].filter(Boolean).join(". ");
    try {
      const out = await api("speak", { text, language: r.language });
      if (out.audio && state.speaking) {
        state.audio = new Audio("data:audio/mp3;base64," + out.audio); state.audio.onended = stopSpeaking; await state.audio.play(); return;
      }
    } catch (_) { /* fall back to device voice */ }
    if (!window.speechSynthesis || !state.speaking) return stopSpeaking();
    const u = new SpeechSynthesisUtterance(text); u.lang = SPEECH_LOCALES[r.language] || "en-IN";
    const v = speechSynthesis.getVoices().find((x) => x.lang === u.lang); if (v) u.voice = v;
    u.rate = 0.95; u.onend = stopSpeaking; speechSynthesis.speak(u);
  };

  $("shareBtn").onclick = async () => {
    const r = state.result; if (!r) return;
    let link = location.origin + location.pathname;
    try { const { id } = await api("share", { document: r }); link += "?s=" + id; } catch (_) { /* text only */ }
    const msg = `${r.scam_risk === "high" ? "⚠️ " + t("verdict").high + "\n" : ""}*${r.headline || r.title}*\n${r.summary}\n\n➡️ ${r.next_step}\n\n${link}`;
    window.open("https://wa.me/?text=" + encodeURIComponent(msg), "_blank", "noopener");
  };
  $("copyBtn").onclick = async () => { try { await navigator.clipboard.writeText(plainText(state.result)); toast(t("copied")); } catch (_) { showError(t("errGeneric")); } };
  $("printBtn").onclick = () => {
    const body = $("tabBody"); const keep = body.innerHTML;
    body.innerHTML = (state.tabsHtml || []).map(([, label, html]) => `<h3>${esc(label)}</h3>${html}`).join("");
    window.print(); body.innerHTML = keep;
  };
  const goHome = () => {
    stopSpeaking(); state.files = []; state.sample = null; state.result = null; state.shared = false;
    $("pasteText").value = ""; $("chat").innerHTML = ""; $("letterOut").hidden = true; renderThumbs();
    history.replaceState(null, "", location.pathname); show("home");
  };
  $("backBtn").onclick = goHome;

  // ------------------------------------------------------------------ write my reply (USP)
  const me = store.get("ks_me", {});
  [["meName", "name"], ["mePhone", "phone"], ["meAddr", "address"]].forEach(([id, k]) => {
    $(id).value = me[k] || "";
    $(id).oninput = () => { me[k] = $(id).value; store.set("ks_me", me); };
  });
  function replyKinds(r) {
    return r.scam_risk === "high" || r.scam_risk === "medium" ? ["scam_report", "information"]
      : r.doc_type === "scholarship" || r.doc_type === "education" ? ["correction", "more_time", "information", "other"]
      : ["more_time", "already_paid", "correction", "information", "other"];
  }
  function renderReply(r) {
    $("replyCard").hidden = state.shared;
    const kinds = replyKinds(r);
    $("replyKinds").innerHTML = kinds.map((k) => `<button class="kind ${state.draftKind === k ? "on" : ""}" data-kind="${k}">${esc(t("kinds")[k])}<span>→</span></button>`).join("");
    $("replyKinds").querySelectorAll("[data-kind]").forEach((b) => (b.onclick = () => draftLetter(b.dataset.kind)));
    if (state.letterFor !== r._id) { $("letterOut").hidden = true; state.draftKind = null; }
  }
  async function draftLetter(kind) {
    const r = state.result; if (!r) return;
    state.draftKind = kind; state.letterFor = r._id;
    $("replyKinds").querySelectorAll("[data-kind]").forEach((b) => b.classList.toggle("on", b.dataset.kind === kind));
    $("letterOut").hidden = false;
    const el = $("letterText"); el.classList.add("typing"); el.textContent = t("drafting");
    try {
      const { letter } = await api("draft", { kind, language: r.language || state.out, document: r, me, note: $("meNote").value });
      typewrite(el, letter, 6);
      $("letterOut").scrollIntoView({ behavior: "smooth", block: "nearest" });
    } catch (err) { el.classList.remove("typing"); el.textContent = err.message; }
  }
  $("lCopy").onclick = async () => { try { await navigator.clipboard.writeText($("letterText").innerText); toast(t("copied")); } catch (_) { /* ignore */ } };
  $("lShare").onclick = () => window.open("https://wa.me/?text=" + encodeURIComponent($("letterText").innerText), "_blank", "noopener");
  $("lMail").onclick = () => {
    const txt = $("letterText").innerText; const subj = (txt.match(/Subject:\s*(.+)/i) || [])[1] || "Letter";
    location.href = `mailto:?subject=${encodeURIComponent(subj)}&body=${encodeURIComponent(txt)}`;
  };
  $("lPrint").onclick = () => {
    const w = window.open("", "_blank"); if (!w) return;
    w.document.write(`<html><head><title>Letter</title><style>body{font:13pt/1.7 Georgia,serif;max-width:640px;margin:60px auto;white-space:pre-wrap}</style></head><body>${esc($("letterText").innerText)}</body></html>`);
    w.document.close(); w.focus(); w.print();
  };

  // live deadline countdown
  function tickCountdowns() {
    document.querySelectorAll(".countdown").forEach((el) => {
      const ms = new Date(el.dataset.until + "T23:59:59") - new Date(); if (ms <= 0) { el.textContent = ""; return; }
      const d = Math.floor(ms / 864e5), h = Math.floor((ms % 864e5) / 36e5), m = Math.floor((ms % 36e5) / 6e4), s2 = Math.floor((ms % 6e4) / 1e3);
      el.innerHTML = `<b>${d}</b>d <b>${String(h).padStart(2, "0")}</b>h <b>${String(m).padStart(2, "0")}</b>m <b>${String(s2).padStart(2, "0")}</b>s`;
    });
  }
  setInterval(tickCountdowns, 1000);

  // ------------------------------------------------------------------ ask
  function addMsg(text, who) { const d = document.createElement("div"); d.className = "msg " + who; d.textContent = text; $("chat").appendChild(d); return d; }
  $("askForm").onsubmit = async (e) => {
    e.preventDefault();
    const q = $("askInput").value.trim(); if (!q || !state.result) return;
    $("askInput").value = ""; $("suggest").hidden = true;
    addMsg(q, "me"); const p = addMsg("…", "bot typing");
    try { const { answer } = await api("ask", { question: q, language: state.result.language, document: state.result }); p.textContent = answer; }
    catch (err) { p.textContent = err.message; }
    p.classList.remove("typing"); p.scrollIntoView({ block: "nearest", behavior: "smooth" });
  };
  $("micBtn").onclick = () => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) return showError(t("errMic"));
    const rec = new SR(); rec.lang = SPEECH_LOCALES[state.result?.language || state.out] || "en-IN";
    $("micBtn").classList.add("live");
    rec.onresult = (ev) => { $("askInput").value = ev.results[0][0].transcript; $("askForm").requestSubmit(); };
    rec.onend = () => $("micBtn").classList.remove("live");
    rec.start();
  };

  // ------------------------------------------------------------------ history (this device only)
  function saveHistory(r) {
    const item = { ...r }; delete item.original_text;
    state.history = [item, ...state.history.filter((h) => h._id !== r._id)].slice(0, 20);
    store.set("ks_history", state.history);
    renderHistoryCount();
  }
  function renderHistoryCount() { const c = $("historyCount"); c.textContent = state.history.length; c.hidden = !state.history.length; }
  function renderHistory() {
    const up = [];
    state.history.forEach((h) => (h.deadlines || []).forEach((d) => { if (d.date && daysUntil(d.date) >= 0) up.push({ ...d, h }); }));
    up.sort((a, b) => a.date.localeCompare(b.date));
    $("upcoming").innerHTML = up.length ? `<div class="up"><span class="micro">${t("upcoming")}</span>${up.slice(0, 5).map((d) => {
      const n = daysUntil(d.date); return `<div><span>${esc(d.label)}</span><span class="${n <= 7 ? "soon" : ""}">${t("daysLeft", n)}</span></div>`; }).join("")}</div>` : "";
    $("historyList").innerHTML = state.history.length ? state.history.map((h, i) => `
      <div class="h-item" role="button" tabindex="0" data-open="${i}">
        <span class="h-n">${String(i + 1).padStart(2, "0")}</span>
        <span class="h-main"><b>${esc(h.headline || h.title)}</b><span class="h-meta"><span class="h-dot ${esc(h.scam_risk)}"></span><span class="micro">${new Date(h._at).toLocaleDateString("en-IN", { day: "numeric", month: "short" })} · ${esc(DOC_TYPES[h.doc_type] || "")}</span></span></span>
        <button class="h-del" data-del="${i}" title="${t("del")}">${icon("trash")}</button>
      </div>`).join("") : `<p class="empty">${t("noHistory")}</p>`;
    $("historyList").querySelectorAll("[data-open]").forEach((el) => (el.onclick = (e) => {
      if (e.target.closest("[data-del]")) return;
      stopSpeaking(); state.files = []; state.shared = false; state.result = state.history[+el.dataset.open]; state.tab = null;
      $("chat").innerHTML = ""; render(state.result); show("result");
    }));
    $("historyList").querySelectorAll("[data-del]").forEach((b) => (b.onclick = () => {
      state.history.splice(+b.dataset.del, 1); store.set("ks_history", state.history); renderHistoryCount(); renderHistory();
    }));
  }
  $("historyBtn").onclick = () => { renderHistory(); show("history"); };
  $("navHome").onclick = () => { if (!$("loading").hidden) return; if (state.result && !$("history").hidden) return show("result"); goHome(); };
  $("historyBack").onclick = () => show(state.lastView === "result" && state.result ? "result" : "home");

  // ------------------------------------------------------------------ shared link
  async function openShared(id) {
    show("loading"); $("loadingMsg").textContent = "…";
    try { state.result = await api("share/" + encodeURIComponent(id)); state.shared = true; render(state.result); show("result"); }
    catch (err) { showError(err.message); show("home"); }
  }

  $("uspTry").onclick = () => { state.autoDraft = "more_time"; document.querySelector('[data-sample="electricity"]').click(); };

  // ------------------------------------------------------------------ init
  $("listenBtn").innerHTML = `${icon("volume")}<span>${t("listen")}</span>`;
  paintIcons(); applySize(); applyI18n(); loadStats(); renderThumbs();
  const sid = new URLSearchParams(location.search).get("s");
  if (sid) openShared(sid);
})();
