(() => {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const state = { files: [], sample: null, result: null, uiLang: "en", audio: null, speaking: false };

  // ------------------------------------------------------------------ i18n
  const t = (k, ...a) => {
    const v = (I18N[state.uiLang] || I18N.en)[k] ?? I18N.en[k];
    return typeof v === "function" ? v(...a) : v;
  };
  function applyI18n() {
    document.documentElement.lang = state.uiLang;
    document.querySelectorAll("[data-i18n]").forEach((el) => (el.textContent = t(el.dataset.i18n)));
    document.querySelectorAll("[data-i18n-ph]").forEach((el) => (el.placeholder = t(el.dataset.i18nPh)));
    $("uiLangBtn").textContent = state.uiLang === "en" ? "हिंदी" : "English";
    loadStats();
  }
  $("uiLangBtn").onclick = () => {
    state.uiLang = state.uiLang === "en" ? "hi" : "en";
    localStorage.setItem("ks_ui", state.uiLang);
    applyI18n();
    if (state.result) render(state.result);
  };

  const sel = $("outLang");
  OUT_LANGS.forEach(([code, name]) => sel.add(new Option(name, code)));
  sel.value = localStorage.getItem("ks_out") || "hi";
  sel.onchange = () => localStorage.setItem("ks_out", sel.value);
  state.uiLang = localStorage.getItem("ks_ui") || ((navigator.language || "").startsWith("hi") ? "hi" : "en");

  // ------------------------------------------------------------------ api
  async function api(path, body) {
    const res = await fetch("/api/" + path, body === undefined ? {} : {
      method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body),
    });
    let data = {};
    try { data = await res.json(); } catch (_) { /* ignore */ }
    if (!res.ok) throw new Error(data.error || t("errGeneric"));
    return data;
  }

  async function loadStats() {
    try {
      const s = await api("stats");
      if (s.explained > 0) { $("counter").textContent = t("counter", s.explained); $("counter").hidden = false; }
    } catch (_) { /* optional */ }
  }

  // ------------------------------------------------------------------ files
  function compressImage(file, maxDim = 1600, quality = 0.82) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const c = document.createElement("canvas");
        c.width = Math.round(img.width * scale); c.height = Math.round(img.height * scale);
        c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(img.src);
        resolve({ type: "image/jpeg", data: c.toDataURL("image/jpeg", quality).split(",")[1], preview: c.toDataURL("image/jpeg", 0.5) });
      };
      img.onerror = reject;
      img.src = URL.createObjectURL(file);
    });
  }
  const readAsB64 = (file) => new Promise((resolve) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result.split(",")[1]);
    r.readAsDataURL(file);
  });

  async function addFiles(list, sample = null) {
    for (const f of list) {
      if (state.files.length >= 3) break;
      if (f.type === "application/pdf") {
        if (f.size > 3_000_000) { showError("PDF too large (max 3 MB)"); continue; }
        state.files.push({ type: "application/pdf", data: await readAsB64(f), name: f.name });
      } else if (f.type.startsWith("image/")) {
        state.files.push(await compressImage(f));
      }
    }
    state.sample = sample;
    renderThumbs();
  }
  function renderThumbs() {
    const box = $("thumbs");
    box.innerHTML = "";
    state.files.forEach((f, i) => {
      const d = document.createElement("div");
      d.className = "thumb";
      d.innerHTML = f.preview ? `<img src="${f.preview}" alt="page ${i + 1}">` : `<span class="pdf">PDF<br>${esc(f.name || "")}</span>`;
      const x = document.createElement("button");
      x.textContent = "×"; x.setAttribute("aria-label", "remove");
      x.onclick = () => { state.files.splice(i, 1); state.sample = null; renderThumbs(); };
      d.appendChild(x);
      box.appendChild(d);
    });
    updateExplainBtn();
  }
  function updateExplainBtn() {
    $("explainBtn").disabled = !state.files.length && !$("pasteText").value.trim();
  }
  $("cameraInput").onchange = (e) => { addFiles(e.target.files); e.target.value = ""; };
  $("fileInput").onchange = (e) => { addFiles(e.target.files); e.target.value = ""; };
  $("pasteText").oninput = updateExplainBtn;

  document.querySelectorAll(".sample").forEach((b) => (b.onclick = async () => {
    const blob = await (await fetch(`samples/${b.dataset.sample}.jpg`)).blob();
    state.files = [];
    await addFiles([new File([blob], b.dataset.sample + ".jpg", { type: "image/jpeg" })], b.dataset.sample);
    explain();
  }));

  // ------------------------------------------------------------------ explain
  let loadingTimer;
  function setLoading(on) {
    $("loading").hidden = !on;
    $("explainBtn").disabled = on;
    clearInterval(loadingTimer);
    if (on) {
      const msgs = ["reading", "reading2", "reading3"]; let i = 0;
      $("loadingMsg").textContent = t(msgs[0]);
      loadingTimer = setInterval(() => ($("loadingMsg").textContent = t(msgs[++i % 3])), 2500);
    }
  }
  function showError(msg) {
    const e = $("error");
    e.textContent = "⚠️ " + msg; e.hidden = !msg;
  }

  async function explain() {
    showError("");
    stopSpeaking();
    setLoading(true);
    $("result").hidden = true;
    try {
      const data = await api("explain", {
        language: sel.value,
        files: state.files.map(({ type, data }) => ({ type, data })),
        text: $("pasteText").value,
        sample: state.sample,
      });
      state.result = data;
      render(data);
      $("inputCard").hidden = true; $("intro").hidden = true;
      $("result").hidden = false;
      window.scrollTo({ top: 0, behavior: "smooth" });
      loadStats();
    } catch (err) {
      showError(err.message);
    } finally {
      setLoading(false);
      updateExplainBtn();
    }
  }
  $("explainBtn").onclick = explain;

  // ------------------------------------------------------------------ render
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const listHtml = (arr) => arr.map((x) => `<li>${esc(typeof x === "object" ? JSON.stringify(x) : x)}</li>`).join("");
  const show = (id, cond) => ($(id).hidden = !cond);

  function render(r) {
    const rtl = r.language === "ur";
    $("result").dir = rtl ? "rtl" : "ltr";

    const banner = $("scamBanner");
    if (r.scam_risk === "high" || r.scam_risk === "medium") {
      banner.className = "banner " + r.scam_risk;
      banner.innerHTML = `<strong>${t(r.scam_risk === "high" ? "scamHigh" : "scamMed")}</strong>
        <ul>${listHtml(r.red_flags || [])}</ul><p>${t("scamHelp")}</p>
        <a class="chip strong" href="tel:1930">📞 1930</a>`;
      banner.hidden = false;
    } else banner.hidden = true;

    const u = $("urgency");
    u.className = "pill " + r.urgency; u.textContent = t("urgency")[r.urgency] || r.urgency;
    $("docType").textContent = DOC_TYPES[r.doc_type] || DOC_TYPES.other;
    $("rTitle").textContent = r.title;
    $("rIssued").textContent = r.issued_by;
    $("rSummary").textContent = r.summary;

    $("rKeyPoints").innerHTML = listHtml(r.key_points || []); show("kpCard", r.key_points?.length);

    $("rDeadlines").innerHTML = (r.deadlines || []).map((d, i) => {
      let left = "";
      if (d.date) {
        const days = Math.ceil((new Date(d.date + "T23:59:59") - new Date()) / 86400000);
        left = `<span class="days ${days <= 7 ? "soon" : ""}">${t("daysLeft", days)}</span>`;
      }
      return `<div class="deadline"><div><strong>${esc(d.text || d.date || "")}</strong> ${left}<p>${esc(d.label)}</p></div>
        ${d.date ? `<button class="chip" data-rem="${i}">🔔 ${t("addReminder")}</button>` : ""}</div>`;
    }).join("");
    $("rDeadlines").querySelectorAll("[data-rem]").forEach((b) => (b.onclick = () => addReminder(r.deadlines[+b.dataset.rem], r)));
    show("dlCard", r.deadlines?.length);

    $("rAmounts").innerHTML = (r.amounts || []).map((a) => `<div class="amount"><span>${esc(a.label)}</span><strong>${esc(a.value)}</strong></div>`).join("");
    show("amCard", r.amounts?.length);

    $("rSteps").innerHTML = listHtml(r.action_steps || []); show("stepsCard", r.action_steps?.length);

    $("rDocs").innerHTML = (r.documents_needed || []).map((d, i) =>
      `<li><label><input type="checkbox" id="dn${i}"> <span>${esc(d)}</span></label></li>`).join("");
    show("docsCard", r.documents_needed?.length);

    $("rContact").textContent = r.contact; $("rSafety").textContent = r.safety_advice ? "🛡️ " + r.safety_advice : "";
    show("contactCard", r.contact || r.safety_advice);

    $("rGlossary").innerHTML = (r.glossary || []).map((g) => `<dt>${esc(g.term)}</dt><dd>${esc(g.meaning)}</dd>`).join("");
    show("glossCard", r.glossary?.length);

    $("rOriginal").textContent = r.original_text || ""; show("origCard", r.original_text);
    show("askCard", !state.shared);
  }

  // ------------------------------------------------------------------ reminders (.ics + Google Calendar)
  function addReminder(d, r) {
    const ymd = d.date.replace(/-/g, "");
    const next = new Date(d.date); next.setDate(next.getDate() + 1);
    const ymd2 = next.toISOString().slice(0, 10).replace(/-/g, "");
    const title = `${d.label} - ${r.title}`.slice(0, 120);
    const details = [r.summary, "", ...(r.action_steps || []).map((s, i) => `${i + 1}. ${s}`)].join("\n");
    const isAndroidOrDesktop = !/iPhone|iPad/.test(navigator.userAgent);
    if (isAndroidOrDesktop) {
      const url = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(title)}&dates=${ymd}/${ymd2}&details=${encodeURIComponent(details)}`;
      window.open(url, "_blank", "noopener");
      return;
    }
    const icsEsc = (s) => s.replace(/[\\,;]/g, (c) => "\\" + c).replace(/\n/g, "\\n");
    const ics = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//KagazSaathi//EN", "BEGIN:VEVENT",
      `UID:${Date.now()}@kagazsaathi`, `DTSTART;VALUE=DATE:${ymd}`, `DTEND;VALUE=DATE:${ymd2}`,
      `SUMMARY:${icsEsc(title)}`, `DESCRIPTION:${icsEsc(details)}`,
      "BEGIN:VALARM", "TRIGGER:-P2D", "ACTION:DISPLAY", `DESCRIPTION:${icsEsc(title)}`, "END:VALARM",
      "END:VEVENT", "END:VCALENDAR"].join("\r\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([ics], { type: "text/calendar" }));
    a.download = "kagaz-saathi-reminder.ics"; a.click();
  }

  // ------------------------------------------------------------------ voice out (Polly for hi/en, browser TTS for others)
  function speechText(r) {
    return [r.title, r.summary, ...(r.action_steps || []).slice(0, 4), r.scam_risk === "high" ? r.safety_advice : ""]
      .filter(Boolean).join(". ");
  }
  function stopSpeaking() {
    if (state.audio) { state.audio.pause(); state.audio = null; }
    if (window.speechSynthesis) speechSynthesis.cancel();
    state.speaking = false;
    const lb = $("listenBtn"); if (lb) lb.innerHTML = `🔊 <span>${t("listen")}</span>`;
  }
  $("listenBtn").onclick = async () => {
    if (state.speaking) return stopSpeaking();
    const r = state.result; if (!r) return;
    state.speaking = true;
    $("listenBtn").innerHTML = `⏹️ <span>${t("stop")}</span>`;
    const text = speechText(r);
    try {
      const out = await api("speak", { text, language: r.language });
      if (out.audio) {
        state.audio = new Audio("data:audio/mp3;base64," + out.audio);
        state.audio.onended = stopSpeaking;
        await state.audio.play();
        return;
      }
    } catch (_) { /* fall back to browser voice */ }
    if (!window.speechSynthesis) return stopSpeaking();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = SPEECH_LOCALES[r.language] || "hi-IN";
    const v = speechSynthesis.getVoices().find((x) => x.lang === u.lang);
    if (v) u.voice = v;
    u.rate = 0.92; u.onend = stopSpeaking;
    speechSynthesis.speak(u);
  };

  // ------------------------------------------------------------------ share
  $("shareBtn").onclick = async () => {
    const r = state.result; if (!r) return;
    let link = location.origin + location.pathname;
    try { const { id } = await api("share", { document: r }); link += "?s=" + id; } catch (_) { /* share text only */ }
    const steps = (r.action_steps || []).slice(0, 3).map((s, i) => `${i + 1}. ${s}`).join("\n");
    const dl = (r.deadlines || []).map((d) => `⏰ ${d.text || d.date}: ${d.label}`).join("\n");
    const warn = r.scam_risk === "high" ? `⚠️ ${t("scamHigh")}\n` : "";
    const msg = `${warn}📄 *${r.title}*\n${r.summary}\n\n${dl}\n${steps}\n\n${link}`;
    window.open("https://wa.me/?text=" + encodeURIComponent(msg), "_blank", "noopener");
  };

  $("newBtn").onclick = () => {
    stopSpeaking();
    state.files = []; state.sample = null; state.result = null; state.shared = false;
    $("pasteText").value = ""; $("chat").innerHTML = "";
    renderThumbs();
    $("result").hidden = true; $("inputCard").hidden = false; $("intro").hidden = false;
    history.replaceState(null, "", location.pathname);
    window.scrollTo({ top: 0 });
  };

  // ------------------------------------------------------------------ ask follow-up (with voice input)
  function addMsg(text, who) {
    const d = document.createElement("div");
    d.className = "msg " + who; d.textContent = text;
    $("chat").appendChild(d); d.scrollIntoView({ block: "nearest", behavior: "smooth" });
    return d;
  }
  $("askForm").onsubmit = async (e) => {
    e.preventDefault();
    const q = $("askInput").value.trim(); if (!q || !state.result) return;
    $("askInput").value = "";
    addMsg(q, "me");
    const pending = addMsg("…", "bot");
    try {
      const { answer } = await api("ask", { question: q, language: state.result.language, document: state.result });
      pending.textContent = answer;
    } catch (err) { pending.textContent = "⚠️ " + err.message; }
  };
  $("micBtn").onclick = () => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) return alert(t("errMic"));
    const rec = new SR();
    rec.lang = SPEECH_LOCALES[state.result?.language || sel.value] || "hi-IN";
    $("micBtn").classList.add("live");
    rec.onresult = (ev) => { $("askInput").value = ev.results[0][0].transcript; $("askForm").requestSubmit(); };
    rec.onend = () => $("micBtn").classList.remove("live");
    rec.start();
  };

  // ------------------------------------------------------------------ shared link view
  async function openShared(id) {
    setLoading(true);
    try {
      const r = await api("share/" + encodeURIComponent(id));
      state.result = r; state.shared = true;
      render(r);
      $("inputCard").hidden = true; $("intro").hidden = true; $("result").hidden = false;
      const note = document.createElement("p"); note.className = "shared-note"; note.textContent = "📨 " + t("sharedView");
      $("result").prepend(note);
    } catch (err) { showError(err.message); } finally { setLoading(false); }
  }

  applyI18n();
  const sid = new URLSearchParams(location.search).get("s");
  if (sid) openShared(sid);
})();
