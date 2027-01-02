/* Claude Mini Monitor V2 dashboard.
 * It consumes only same-origin messages from bridge.js and local V2 modules.
 */
(() => {
  "use strict";
  const api = window.ClaudeMiniV2;
  if (!api?.usage || !api?.stream || !api?.estimator || !api?.history || !api?.thresholds) {
    console.error("[CMU V2] Core modules are missing.");
    return;
  }
  if (document.getElementById("cmu-v2-panel")) return;

  const SOURCE = "claude-mini-monitor-v2";
  const ORIGIN = location.origin;
  const DAY = 86400000;
  const lifecycle = new AbortController();
  const lifecycleSignal = lifecycle.signal;
  const $ = (selector, root = panel) => root.querySelector(selector);
  const safeRead = (key, fallback) => {
    try { const value = localStorage.getItem(key); return value ? JSON.parse(value) : fallback; }
    catch { return fallback; }
  };
  const safeWrite = (key, value) => {
    try { localStorage.setItem(key, JSON.stringify(value)); return true; }
    catch { return false; }
  };
  const hash = value => {
    let h = 0x811c9dc5;
    for (const c of String(value)) { h ^= c.charCodeAt(0); h = Math.imul(h, 0x01000193); }
    return (h >>> 0).toString(16);
  };
  const estimate = api.estimator.createEstimator();
  estimate.importState(safeRead("cmu_v2_estimator_state", []));
  const history = api.history.createHistoryStore(localStorage);
  const storedOfficialRecord = history.snapshot().filter(item => item?.type === "official").sort((a,b) => a.at - b.at).slice(-1)[0] || null;
  const storedOfficial = storedOfficialRecord ? {
    source: storedOfficialRecord.source,
    receivedAt: storedOfficialRecord.at,
    isOfficial: true,
    session: storedOfficialRecord.session,
    weekly: storedOfficialRecord.weekly,
    models: storedOfficialRecord.models || {},
    extra: storedOfficialRecord.extra || null
  } : null;
  let thresholds = api.thresholds.normalizeThresholds(safeRead("cmu_v2_thresholds", null));
  let thresholdEngine = api.thresholds.createThresholdEngine({ thresholds });
  let autoStopEnabled = safeRead("cmu_v2_autostop", false) === true;
  let official = safeRead("cmu_v2_last_official_r3", storedOfficial) || storedOfficial;
  let mode = "Memuat monitor";
  let lastEstimateSignature = "";
  let currentRoute = location.pathname;
  let routeChangedAt = 0;
  let baseline = document.querySelectorAll('[data-testid="user-message"],[data-testid="assistant-message"],[data-testid="human-message"],[data-testid="ai-message"],[data-testid="message-human"],[data-testid="message-assistant"],.font-claude-response,.\\!font-user-message,.font-user-message,[data-cds="UserMessage"]').length > 0;
  let maxRowIndex = -1;
  let maxDomIndex = -1;
  const trackedNodes = new Set();
  const evidence = { T0: null, T1: null, T2: null, T3: null };
  const log = [];
  let currentView = ["chart", "history", "settings", "diagnostics"].includes(safeRead("cmu_v2_current_view", "chart")) ? safeRead("cmu_v2_current_view", "chart") : "chart";
  let miniDockMode = safeRead("cmu_v2_mini_dock_r3", true) !== false;
  let dashboardHidden = false;
  const ESTIMATE_DISPLAY_SCALE = 10000;
  let minimized = false;
  let compact = safeRead("cmu_v2_compact", false) === true;
  let maximized = false;
  const savedPanelState = safeRead("cmu_v2_panel_state", null);
  let savedNormalSize = null;

  const style = document.createElement("style");
  style.id = "cmu-v2-style";
  style.textContent = `
    #cmu-v2-panel{position:fixed;z-index:2147483647;right:14px;bottom:14px;width:min(390px,calc(100vw - 16px));min-width:0;min-height:0;max-width:calc(100vw - 16px);max-height:min(78vh,680px);resize:both;overflow:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;background:#151923;color:#f5f6f8;border:1px solid #394151;border-radius:14px;box-shadow:0 12px 38px #0008;font:13px/1.45 system-ui,-apple-system,Arial,sans-serif}
    #cmu-v2-panel *{box-sizing:border-box}#cmu-v2-panel button,#cmu-v2-panel input{font:inherit}
    #cmu-v2-panel button{cursor:pointer;border:1px solid #485164;background:#252d3b;color:#f5f6f8;border-radius:8px;padding:6px 9px;min-height:34px;touch-action:manipulation}
    #cmu-v2-panel button:active{transform:scale(.98)}#cmu-v2-panel .v2-head{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:7px;padding:10px 12px;background:#202735;position:sticky;top:0;z-index:2;cursor:move}
    #cmu-v2-panel .v2-head strong{font-size:14px}#cmu-v2-panel .v2-controls{display:flex;gap:4px;flex-wrap:wrap;justify-content:flex-end}
    #cmu-v2-panel .v2-body{padding:10px;display:grid;gap:9px}#cmu-v2-panel .v2-status{color:#b6c2d6;font-size:11px;overflow-wrap:anywhere}
    #cmu-v2-panel .v2-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
    #cmu-v2-panel .v2-card{min-width:0;overflow-wrap:anywhere}
    @media(max-width:600px){
      #cmu-v2-panel{left:auto!important;right:8px!important;bottom:calc(8px + env(safe-area-inset-bottom))!important;top:auto!important;width:min(310px,calc(100vw - 16px))!important;max-width:calc(100vw - 16px)!important;max-height:min(62vh,520px)!important;max-height:min(62dvh,520px)!important;min-height:0!important;height:auto!important;resize:none!important;border-radius:14px}
      #cmu-v2-panel .v2-head{cursor:default;padding:9px}
      #cmu-v2-panel .v2-head strong{font-size:12px}
      #cmu-v2-panel .v2-controls{gap:3px}
      #cmu-v2-panel .v2-controls button{min-width:30px;padding:5px 7px}
      #cmu-v2-panel .v2-body{padding:8px;gap:8px}
      #cmu-v2-panel .v2-grid{gap:6px}
      #cmu-v2-panel .v2-card{padding:8px}
      #cmu-v2-panel .v2-number{font-size:21px}
      #cmu-v2-panel .v2-tabs{display:none!important}
      #cmu-v2-panel .v2-tabs button{padding:6px 8px;white-space:nowrap}
    }
    #cmu-v2-panel .v2-card{background:#202735;border:1px solid #364154;border-radius:10px;padding:10px;min-width:0}
    #cmu-v2-panel .v2-label{color:#aeb9cb;font-size:11px}#cmu-v2-panel .v2-number{font-size:23px;font-weight:750;letter-spacing:-.4px;margin-top:2px}
    #cmu-v2-panel .v2-sub{color:#aeb9cb;font-size:10px;word-break:break-word}
    #cmu-v2-panel .v2-tabs{display:flex;gap:5px;overflow:auto;padding-bottom:2px}
    #cmu-v2-panel .v2-tabs button[aria-selected=true]{background:#40516d;border-color:#8ba5d0}
    #cmu-v2-panel .v2-view{display:grid;gap:8px}
    #cmu-v2-panel .v2-nav{display:flex;gap:5px;overflow-x:auto;padding:0 0 2px;scrollbar-width:thin}
    #cmu-v2-panel .v2-nav button{flex:0 0 auto;padding:5px 8px;min-height:30px;font-size:11px}
    #cmu-v2-panel .v2-nav button[aria-selected=true]{background:#40516d;border-color:#8ba5d0}#cmu-v2-panel .v2-row{display:flex;justify-content:space-between;gap:10px;border-bottom:1px solid #343d4d;padding:6px 0}
    #cmu-v2-panel .v2-muted{color:#aeb9cb}#cmu-v2-panel .v2-empty{padding:14px;border:1px dashed #4b5669;border-radius:9px;color:#b6c2d6;text-align:center}
    #cmu-v2-panel .v2-bar{height:7px;background:#3a4353;border-radius:9px;overflow:hidden;margin-top:6px}#cmu-v2-panel .v2-fill{height:100%;width:0;background:#79b9a0}
    #cmu-v2-panel .v2-setting{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:6px 0}
    #cmu-v2-panel input[type=number]{width:65px;background:#10151d;color:white;border:1px solid #566176;border-radius:6px;padding:5px}
    #cmu-v2-panel .v2-log{font:10px/1.45 ui-monospace,monospace;white-space:pre-wrap;word-break:break-word;background:#10151d;padding:8px;border-radius:8px;max-height:190px;overflow:auto}
    #cmu-v2-panel .v2-toast{position:sticky;bottom:0;background:#34445e;padding:8px;border-radius:8px;display:none}
    #cmu-v2-panel[data-minimized=true] .v2-body{display:none}
    #cmu-v2-panel .v2-fill.estimate{background:#e9b95b}
    #cmu-v2-mini-dock{position:fixed;z-index:2147483646;left:50%;top:auto;bottom:84px;transform:translateX(-50%);width:max-content;max-width:calc(100vw - 16px);display:flex;align-items:center;justify-content:space-between;gap:clamp(8px,3vw,16px);padding:7px 11px;border:1px solid #60718b;border-radius:12px;background:rgba(24,33,48,.97);color:#f6f8fc;box-shadow:0 5px 22px #0009;font:12px/1.25 system-ui,-apple-system,Arial,sans-serif;touch-action:manipulation;white-space:nowrap}
    #cmu-v2-mini-dock[hidden]{display:none!important}
    #cmu-v2-mini-dock .v2-mini-cell{display:flex;flex-direction:column;gap:2px;align-items:center;min-width:50px}
    #cmu-v2-mini-dock small{font-size:9px;color:#b9c6d9;letter-spacing:.2px}
    #cmu-v2-mini-dock b{font-size:13px;font-weight:800;font-variant-numeric:tabular-nums}
    #cmu-v2-mini-dock .v2-mini-est b{color:#f0ca7b}
    @media(max-width:380px){#cmu-v2-mini-dock{gap:6px;padding:7px 8px}#cmu-v2-mini-dock .v2-mini-cell{min-width:45px}#cmu-v2-mini-dock b{font-size:12px}}
    #cmu-v2-panel[data-compact=true]{width:min(265px,calc(100vw - 20px))}
    #cmu-v2-panel[data-compact=true] .v2-grid{grid-template-columns:1fr 1fr}
  `;
  document.head.appendChild(style);

  const panel = document.createElement("section");
  panel.id = "cmu-v2-panel";
  panel.innerHTML = `
    <div class="v2-head">
      <strong>Claude Mini Monitor V2</strong>
      <div class="v2-controls">
        <button data-action="dock" title="Kecilkan ke atas kolom chat">⌄</button>
        <button data-action="maximize" title="Maksimalkan / pulihkan">□</button>
        <button data-action="close" title="Sembunyikan monitor">×</button>
      </div>
    </div>
    <div class="v2-body">
      <div class="v2-status" data-slot="status">Menunggu metadata kuota resmi…</div>
      <nav class="v2-nav" data-slot="nav" aria-label="Menu monitor">
        <button data-action="view" data-view="chart" aria-selected="true">Kuota</button>
        <button data-action="view" data-view="history" aria-selected="false">Riwayat</button>
        <button data-action="view" data-view="settings" aria-selected="false">Pengaturan</button>
        <button data-action="view" data-view="diagnostics" aria-selected="false">Bukti</button>
      </nav>
      <main data-slot="view"></main>
      <div class="v2-toast" data-slot="toast"></div>
    </div>`;
  document.body.appendChild(panel);
  panel.dataset.minimized = "false";
  panel.dataset.compact = String(compact);

  const miniDock = document.createElement("button");
  miniDock.id = "cmu-v2-mini-dock";
  miniDock.type = "button";
  miniDock.title = "Ketuk untuk membuka grafik Claude Mini Monitor";
  miniDock.setAttribute("aria-label", "Buka grafik Claude Mini Monitor");
  miniDock.innerHTML = '<span class="v2-mini-cell"><small>5 JAM</small><b id="cmu-v2-mini-five">—%</b></span><span class="v2-mini-cell"><small>1 MINGGU</small><b id="cmu-v2-mini-week">—%</b></span><span class="v2-mini-cell v2-mini-est"><small>ESTIMASI</small><b id="cmu-v2-mini-est">~0 tok</b></span>';
  document.body.appendChild(miniDock);

  function updateMiniDock() {
    const five = official?.session;
    const week = official?.weekly;
    const total = estimate.getTotals(7 * DAY);
    const fiveNode = miniDock.querySelector("#cmu-v2-mini-five");
    const weekNode = miniDock.querySelector("#cmu-v2-mini-week");
    const estimateNode = miniDock.querySelector("#cmu-v2-mini-est");
    if (fiveNode) fiveNode.textContent = percent(five);
    if (weekNode) weekNode.textContent = percent(week);
    if (estimateNode) estimateNode.textContent = "~" + total.estimatedTokens.toLocaleString("id-ID") + " tok";
  }
  function syncMiniDockPosition() {
    if (!miniDock.isConnected || miniDock.hidden) return;
    const selectors = [
      '[data-testid="chat-input"]',
      '[data-testid="chat-input"] [contenteditable="true"]',
      'div[contenteditable="true"].ProseMirror',
      'div[contenteditable="true"][role="textbox"]'
    ];
    let composer = null;
    for (const selector of selectors) {
      const node = document.querySelector(selector);
      if (node && !panel.contains(node) && node.getBoundingClientRect().height > 0) {
        composer = node.closest('[data-testid="chat-input"]') || node.closest("form") || node;
        break;
      }
    }
    if (composer) {
      const rect = composer.getBoundingClientRect();
      const top = Math.max(6, Math.min(innerHeight - miniDock.offsetHeight - 6, rect.top - miniDock.offsetHeight - 7));
      miniDock.style.top = top + "px";
      miniDock.style.bottom = "auto";
    } else {
      miniDock.style.top = "auto";
      miniDock.style.bottom = "calc(82px + env(safe-area-inset-bottom))";
    }
  }
  function openFullPanel() {
    dashboardHidden = false;
    miniDockMode = false;
    safeWrite("cmu_v2_mini_dock_r3", false);
    miniDock.hidden = true;
    panel.style.display = "";
    panel.dataset.minimized = "false";
    renderCurrentView();
    savePanelState();
  }
  function showMiniDock() {
    dashboardHidden = false;
    miniDockMode = true;
    safeWrite("cmu_v2_mini_dock_r3", true);
    panel.style.display = "none";
    miniDock.hidden = false;
    updateMiniDock();
    syncMiniDockPosition();
  }
  miniDock.addEventListener("click", openFullPanel, { signal: lifecycleSignal });
  if (miniDockMode) {
    panel.style.display = "none";
    miniDock.hidden = false;
  } else {
    miniDock.hidden = true;
  }
  updateMiniDock();
  syncMiniDockPosition();
  window.addEventListener("resize", syncMiniDockPosition, { passive: true, signal: lifecycleSignal });
  window.addEventListener("scroll", syncMiniDockPosition, { passive: true, capture: true, signal: lifecycleSignal });
  window.visualViewport?.addEventListener("resize", syncMiniDockPosition, { passive: true, signal: lifecycleSignal });
  window.visualViewport?.addEventListener("scroll", syncMiniDockPosition, { passive: true, signal: lifecycleSignal });
  const miniDockPositionTimer = setInterval(syncMiniDockPosition, 1200);

  function savePanelState() {
    const rect = panel.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    safeWrite("cmu_v2_panel_state", {
      left: Math.max(0, Math.min(innerWidth - rect.width, rect.left)),
      top: Math.max(0, Math.min(innerHeight - Math.min(rect.height, 64), rect.top)),
      width: rect.width,
      height: rect.height
    });
  }
  // Restore custom desktop placement only. On phones, always use the centered bottom-sheet layout.
  if (innerWidth > 600 && savedPanelState && Number.isFinite(savedPanelState.left) && Number.isFinite(savedPanelState.top)) {
    panel.style.left = Math.max(0, Math.min(innerWidth - 180, savedPanelState.left)) + "px";
    panel.style.top = Math.max(0, Math.min(innerHeight - 64, savedPanelState.top)) + "px";
    panel.style.right = "auto";
    panel.style.bottom = "auto";
    if (Number.isFinite(savedPanelState.width)) panel.style.width = Math.max(260, Math.min(innerWidth - 12, savedPanelState.width)) + "px";
    if (Number.isFinite(savedPanelState.height)) panel.style.height = Math.max(180, Math.min(innerHeight * 0.84, savedPanelState.height)) + "px";
  }
  let panelResizeObserver = null;
  if (typeof ResizeObserver === "function") {
    panelResizeObserver = new ResizeObserver(() => { if (!maximized) savePanelState(); });
    panelResizeObserver.observe(panel);
  }

  function addLog(label, detail) {
    const at = new Date().toLocaleTimeString();
    log.unshift("[" + at + "] " + escapeHtml(label) + (detail ? " · " + detail : ""));
    if (log.length > 60) log.length = 60;
    renderCurrentView();
  }
  function toast(message) {
    const box = $('[data-slot="toast"]');
    box.textContent = message;
    box.style.display = "block";
    clearTimeout(toast.timer);
    toast.timer = setTimeout(() => { box.style.display = "none"; }, 4500);
  }
  function percent(value) {
    return value && Number.isFinite(Number(value.percent)) ? Math.round(Number(value.percent)) + "%" : "—%";
  }
  function resetText(value) {
    if (!value?.resetAt) return "Reset: belum tersedia";
    const left = value.resetAt - Date.now();
    if (left <= 0) return "Menunggu pembacaan setelah reset";
    const minutes = Math.ceil(left / 60000);
    const days = Math.floor(minutes / 1440);
    const hours = Math.floor((minutes % 1440) / 60);
    const mins = minutes % 60;
    return "Reset dalam " + (days ? days + "h " + hours + "j" : hours ? hours + "j " + mins + "m" : mins + "m");
  }
  function renderSummary() {
    const view = $('[data-slot="view"]');
    const total7 = estimate.getTotals(7 * DAY);
    const total5 = estimate.getTotals(5 * 60 * 60 * 1000);
    const draft = estimate.getDraft();
    const session = official?.session;
    const weekly = official?.weekly;
    view.innerHTML = `
      <div class="v2-grid">
        <section class="v2-card"><div class="v2-label">Kuota resmi · 5 jam</div><div class="v2-number" data-slot="five">${percent(session)}</div><div class="v2-sub" data-slot="five-reset">${resetText(session)}</div></section>
        <section class="v2-card"><div class="v2-label">Kuota resmi · 7 hari</div><div class="v2-number" data-slot="weekly">${percent(weekly)}</div><div class="v2-sub" data-slot="weekly-reset">${resetText(weekly)}</div></section>
        <section class="v2-card"><div class="v2-label">Estimasi teks · 7 hari</div><div class="v2-number">${total7.estimatedTokens.toLocaleString("id-ID")}</div><div class="v2-sub">${total7.chars.toLocaleString("id-ID")} karakter · ${total7.messages} pesan · bukan angka resmi</div></section>
        <section class="v2-card"><div class="v2-label">Draft yang sedang diketik</div><div class="v2-number">${draft.estimatedTokens.toLocaleString("id-ID")}</div><div class="v2-sub">${draft.chars.toLocaleString("id-ID")} karakter · belum masuk riwayat</div></section>
      </div>
      <section class="v2-card"><div class="v2-label">Estimasi penggunaan 5 jam terakhir</div><strong>${total5.estimatedTokens.toLocaleString("id-ID")} token</strong><div class="v2-sub">${total5.messages} pesan terpantau · estimasi karakter ÷ 4</div></section>
      <section class="v2-card"><div class="v2-label">Sumber kuota resmi</div><strong>${escapeHtml(official?.source || "Belum tersedia")}</strong><div class="v2-sub">${official ? "Diterima " + new Date(official.receivedAt).toLocaleTimeString() : "Tidak mengganti kuota resmi dengan estimasi."}</div></section>`;
  }
  function drawBars(values) {
    if (!values.length) return '<div class="v2-empty">Belum ada sampel riwayat untuk digambar.</div>';
    const max = Math.max(1, ...values.map(x => x.value));
    return values.slice(-18).map(x => `
      <div class="v2-row"><span class="v2-muted">${x.label}</span><div style="width:65%;text-align:right"><strong>${x.value.toLocaleString("id-ID")}${x.unit}</strong><div class="v2-bar"><div class="v2-fill" style="width:${Math.max(1,Math.min(100,x.value/max*100))}%"></div></div></div></div>`).join("");
  }
  function paceForecast(metric) {
    const current = official?.[metric];
    if (!current || !Number.isFinite(Number(current.resetAt))) return "Belum ada sampel resmi untuk proyeksi.";
    const samples = history.snapshot().filter(item =>
      item?.type === "official" && item[metric] &&
      Number(item[metric].resetAt) === Number(current.resetAt) &&
      Number.isFinite(Number(item[metric].percent))
    ).sort((a, b) => a.at - b.at);
    if (samples.length < 2) return "Belum cukup sampel resmi (minimal 2 pembacaan pada siklus reset yang sama).";
    const first = samples[0], last = samples[samples.length - 1];
    const hours = (last.at - first.at) / 3600000;
    const delta = Number(last[metric].percent) - Number(first[metric].percent);
    if (hours < 1 / 6 || delta <= 0) return "Belum cukup perubahan data untuk menghitung laju.";
    const rate = delta / hours;
    const remainingHours = Math.max(0, (100 - Number(current.percent)) / rate);
    const resetHours = Math.max(0, (Number(current.resetAt) - Date.now()) / 3600000);
    const estimateText = Number.isFinite(remainingHours)
      ? "Perkiraan mencapai 100% dalam " + remainingHours.toFixed(1) + " jam"
      : "Laju penggunaan belum dapat diproyeksikan.";
    return estimateText + (remainingHours < resetHours
      ? " pada laju yang sama, sebelum reset."
      : " pada laju yang sama, setelah waktu reset.") + " Ini proyeksi lokal, bukan prediksi resmi Claude.";
  }

  function renderChart() {
    const view = $('[data-slot="view"]');
    const session = official?.session || null;
    const weekly = official?.weekly || null;
    const total7 = estimate.getTotals(7 * DAY);
    const estimatePercent = Math.max(0, Math.min(100, Math.round(total7.estimatedTokens / ESTIMATE_DISPLAY_SCALE * 100)));
    const meter = (title, value, fillPercent, detail, estimateMode) => {
      const valid = Number.isFinite(fillPercent);
      const safePercent = valid ? Math.max(0, Math.min(100, Math.round(fillPercent))) : 0;
      return '<section class="v2-card"><div class="v2-label">' + title + '</div>' +
        '<div class="v2-number">' + value + '</div>' +
        '<div class="v2-bar"><div class="v2-fill ' + (estimateMode ? 'estimate' : '') + '" style="width:' + safePercent + '%"></div></div>' +
        '<div class="v2-sub">' + detail + '</div></section>';
    };
    const modelMeters = Object.entries(official?.models || {}).map(([name, value]) =>
      meter('Batas mingguan · ' + escapeHtml(name), percent(value),
        Number.isFinite(Number(value?.percent)) ? Number(value.percent) : NaN,
        escapeHtml(resetText(value)), false)
    ).join('');
    const extra = official?.extra;
    const extraCard = extra && Number.isFinite(Number(extra.usedCredits)) && Number(extra.monthlyLimit) > 0
      ? '<section class="v2-card"><div class="v2-label">Kredit tambahan · data resmi API</div><div class="v2-number">' +
        escapeHtml(Number(extra.usedCredits).toFixed(2)) + ' / ' + escapeHtml(Number(extra.monthlyLimit).toFixed(2)) +
        ' ' + escapeHtml(extra.currency || 'USD') + '</div><div class="v2-bar"><div class="v2-fill" style="width:' +
        Math.max(0, Math.min(100, Number(extra.percent) || 0)) + '%"></div></div><div class="v2-sub">' +
        (extra.isEnabled ? 'Aktif' : 'Status aktif tidak dilaporkan API') + '</div></section>' : '';
    const officialDetail = official
      ? 'Data resmi · ' + escapeHtml(official.source || 'Claude') + ' · diterima ' + new Date(official.receivedAt || official.at || Date.now()).toLocaleString()
      : 'Belum ada metadata resmi diterima dari Claude.';
    const pace = '<section class="v2-card"><div class="v2-label">Proyeksi laju penggunaan (perkiraan)</div>' +
      '<div class="v2-sub"><strong>5 jam:</strong> ' + escapeHtml(paceForecast("session")) + '</div>' +
      '<div class="v2-sub"><strong>7 hari:</strong> ' + escapeHtml(paceForecast("weekly")) + '</div>' +
      '<div class="v2-sub">Hanya dihitung dari minimal dua sampel resmi pada siklus reset yang sama.</div></section>';
    view.innerHTML = '<div class="v2-view">' +
      meter('Kuota resmi · 5 jam', percent(session), Number.isFinite(Number(session?.percent)) ? Number(session.percent) : NaN, session ? escapeHtml(resetText(session)) : 'Menunggu data resmi 5 jam.', false) +
      meter('Kuota resmi · 1 minggu', percent(weekly), Number.isFinite(Number(weekly?.percent)) ? Number(weekly.percent) : NaN, weekly ? escapeHtml(resetText(weekly)) : 'Menunggu data resmi mingguan.', false) +
      meter('Estimasi teks · 7 hari', estimatePercent + '%', estimatePercent, '≈ ' + total7.estimatedTokens.toLocaleString('id-ID') + ' token · skala tampilan 10.000 token, bukan batas/kuota Claude.', true) +
      modelMeters + extraCard + pace +
      '<section class="v2-card"><div class="v2-label">Sumber kuota resmi</div><strong>' + escapeHtml(official?.source || 'Belum tersedia') + '</strong><div class="v2-sub">' + officialDetail + '</div>' +
      '<div class="v2-sub">Refresh API hanya membaca data resmi yang tersedia. Pada akun Free yang /usage-nya kosong, kirim pesan baru agar stream metadata dapat ditangkap.</div></section></div>';
    updateMiniDock();
  }
  function renderHistory() {
    const view = $('[data-slot="view"]');
    const rows = history.getRange(Date.now() - 7 * DAY, Date.now()).slice(-40).reverse();
    const content = rows.length ? rows.map(item => {
      const label = item.type === "official" ? "Resmi · " + item.source : "Estimasi · visible text";
      const val = item.type === "official"
        ? "5j " + (item.session?.percent ?? "—") + "% · 7d " + (item.weekly?.percent ?? "—") + "%"
        : "≈ " + item.estimatedTokens + " token";
      return '<div class="v2-row"><span><strong>' + escapeHtml(label) + '</strong><br><span class="v2-muted">' +
        escapeHtml(new Date(item.at).toLocaleString()) + '</span></span><strong>' + escapeHtml(val) + '</strong></div>';
    }).join("") : '<div class="v2-empty">Riwayat masih kosong.</div>';
    view.innerHTML = '<section class="v2-card"><div class="v2-label">Riwayat lokal · 7 hari terakhir</div>' + content +
      '<button data-action="export-history">Ekspor JSON</button> <button data-action="export-csv">Ekspor CSV</button> ' +
      '<button data-action="clear-history">Hapus riwayat</button></section>' +
      '<div class="v2-sub">Riwayat hanya menyimpan angka, waktu, dan sumber. Teks prompt/balasan tidak disimpan.</div>';
  }
  function renderSettings() {
    const view = $('[data-slot="view"]');
    view.innerHTML = `
      <section class="v2-card">
        <strong>Ambang notifikasi resmi</strong>
        ${thresholds.map(t => '<div class="v2-setting"><label>' + t.label + '</label><input type="number" min="1" max="100" data-threshold="' + t.id + '" value="' + t.percent + '"></div>').join("")}
        <button data-action="save-thresholds">Simpan ambang</button>
      </section>
      <section class="v2-card">
        <strong>Auto Stop</strong>
        <div class="v2-sub">BELUM TERINTEGRASI — saat ini belum ada antrean prompt yang dimiliki monitor untuk dihentikan.</div>
        <div class="v2-sub">Tidak akan menghentikan balasan Claude yang sedang berjalan atau mengaku berhasil sebelum ada mekanisme yang terbukti.</div>
        <button data-action="autostop-info">Periksa kesiapan Auto Stop</button>
        <div class="v2-setting"><span>Notifikasi browser</span><span>${window.Notification ? Notification.permission : "tidak didukung"}</span></div>
        <button data-action="enable-notifications">Aktifkan notifikasi</button>
      </section>
      <section class="v2-card">
        <strong>Tampilan</strong>
        <div class="v2-setting"><span>Mode ringkas</span><button data-action="compact">${compact ? "Aktif" : "Nonaktif"}</button></div>
        <div class="v2-setting"><span>Panel</span><button data-action="minimize">${minimized ? "Buka panel" : "Minimalkan"}</button></div>
      </section>`;
  }
  function renderDiagnostics() {
    const view = $('[data-slot="view"]');
    const entries = Object.entries(evidence).map(([k,v]) => '<div class="v2-row"><span><strong>' + k + '</strong></span><span>' + (v ? escapeHtml(new Date(v.at).toLocaleTimeString() + " · " + (v.detail || "")) : "Belum ada") + '</span></div>').join("");
    view.innerHTML = `
      <section class="v2-card"><strong>Bukti siklus pemantauan</strong>${entries}</section>
      <section class="v2-card"><strong>Status pemasangan</strong><div class="v2-sub">${mode}</div><div class="v2-sub">Bookmarklet dipasang setelah halaman aktif; request lama tidak dapat diputar ulang.</div><button data-action="refresh-usage">Refresh data resmi API</button></section>
      <section class="v2-card"><strong>Log teknis</strong><div class="v2-log">${log.map(escapeHtml).join("\n") || "Belum ada log."}</div><button data-action="copy-log">Salin bukti</button> <button data-action="clear-log">Hapus bukti</button></section>`;
  }
  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, c => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[c]));
  }
  function renderCurrentView() {
    if (!panel.isConnected) return;
    const nav = $('[data-slot="nav"]');
    nav?.querySelectorAll("button[data-view]").forEach(button => {
      button.setAttribute("aria-selected", String(button.dataset.view === currentView));
    });
    if (currentView === "history") renderHistory();
    else if (currentView === "settings") renderSettings();
    else if (currentView === "diagnostics") renderDiagnostics();
    else renderChart();
    updateMiniDock();
  }

  function saveThresholds() {
    const next = [];
    for (const item of thresholds) {
      const input = $('[data-threshold="' + item.id + '"]');
      const value = Number(input?.value);
      if (!Number.isFinite(value) || value < 1 || value > 100) {
        toast("Ambang harus antara 1 dan 100.");
        return;
      }
      next.push({ ...item, percent: Math.round(value) });
    }
    thresholds = api.thresholds.normalizeThresholds(next);
    thresholdEngine = api.thresholds.createThresholdEngine({ thresholds });
    safeWrite("cmu_v2_thresholds", thresholds);
    toast("Ambang notifikasi disimpan.");
    if (official) evaluateOfficial(official);
  }

  function notifyThreshold(alert) {
    const message = alert.label + ": " + alert.metric + " mencapai " + alert.actualPercent + "%.";
    toast(message);
    if (window.Notification?.permission === "granted") {
      try { new Notification("Claude Mini Monitor", { body: message }); } catch {}
    }
  }
  function evaluateOfficial(snapshot) {
    for (const alert of thresholdEngine.evaluate(snapshot)) notifyThreshold(alert);
  }
  function setEvidence(key, detail) {
    evidence[key] = { at: Date.now(), detail: String(detail || "") };
    addLog(key, detail);
    if (currentView === "diagnostics") renderDiagnostics();
  }

  function messageRoots() {
    const selector = [
      '[data-testid="user-message"]',
      '[data-testid="assistant-message"]',
      '[data-testid="human-message"]',
      '[data-testid="ai-message"]',
      '[data-testid="message-human"]',
      '[data-testid="message-assistant"]',
      '.font-claude-response',
      '.\\!font-user-message',
      '.font-user-message',
      '[data-cds="UserMessage"]'
    ].join(",");
    let nodes = [];
    try { nodes = Array.from(document.querySelectorAll(selector)); } catch {}
    return nodes.filter(node => !nodes.some(other => other !== node && other.contains(node)));
  }
  function roleOf(node) {
    return node.matches('[data-testid="assistant-message"],[data-testid="ai-message"],[data-testid="message-assistant"],.font-claude-response,.font-claude-message') ||
      Boolean(node.closest('.font-claude-response,.font-claude-message,[data-testid="assistant-message"]')) ? "assistant" : "user";
  }
  function textOf(node) {
    const content = node.querySelector('.standard-markdown,.progressive-markdown,.markdown,.prose') || node;
    const copy = content.cloneNode(true);
    copy.querySelectorAll('button,svg,[aria-hidden="true"],.sr-only').forEach(x => x.remove());
    return String(copy.innerText || copy.textContent || "").replace(/\s+/g, " ").trim();
  }
  function messageKey(node, role) {
    const row = node.closest('[data-testid="transcript-row"][data-index]');
    if (row) return "c" + hash(currentRoute) + "|" + role + "|row:" + row.dataset.index + ":" + (row.dataset.rsIndex || "");
    const id = node.getAttribute("data-message-id") || node.getAttribute("data-id") || node.id;
    if (id) return "c" + hash(currentRoute) + "|" + role + "|id:" + id;
    if (!node.dataset.cmuV2Id) node.dataset.cmuV2Id = "m" + hash(currentRoute + "|" + Date.now() + "|" + Math.random());
    return "c" + hash(currentRoute) + "|" + role + "|dom:" + node.dataset.cmuV2Id;
  }
  function scanTranscript() {
    const route = location.pathname;
    if (route !== currentRoute) {
      currentRoute = route;
      baseline = true;
      routeChangedAt = Date.now();
      maxRowIndex = -1;
      maxDomIndex = -1;
      trackedNodes.clear();
      addLog("Navigasi chat", "membangun baseline percakapan baru");
    }
    const nodes = messageRoots();
    if (baseline && routeChangedAt && Date.now() - routeChangedAt < 1500) return;
    nodes.forEach((node, index) => {
      const role = roleOf(node);
      const content = textOf(node);
      const key = messageKey(node, role);
      const row = node.closest('[data-testid="transcript-row"][data-index]');
      const rowIndex = row ? Number.parseInt(row.dataset.index, 10) : null;
      if (baseline && !trackedNodes.has(key)) {
        if (content) {
          trackedNodes.add(key);
          if (Number.isFinite(rowIndex)) maxRowIndex = Math.max(maxRowIndex, rowIndex);
          maxDomIndex = Math.max(maxDomIndex, index);
        }
        return;
      }
      if (!content) return;
      if (!trackedNodes.has(key)) {
        const isNew = Number.isFinite(rowIndex) ? rowIndex > maxRowIndex : index > maxDomIndex;
        trackedNodes.add(key);
        if (isNew) {
          const result = estimate.observeMessage(key, role, content, Date.now());
          if (result.changed) onEstimateChanged();
        }
      } else {
        const result = estimate.observeMessage(key, role, content, Date.now());
        if (result.changed) onEstimateChanged();
      }
      if (Number.isFinite(rowIndex)) maxRowIndex = Math.max(maxRowIndex, rowIndex);
      maxDomIndex = Math.max(maxDomIndex, index);
    });
    if (baseline && (nodes.length || (routeChangedAt && Date.now() - routeChangedAt >= 1500))) { baseline = false; routeChangedAt = 0; }
  }
  function editorNode() {
    const selectors = [
      '[data-testid="chat-input"] [contenteditable="true"]',
      'div[contenteditable="true"].ProseMirror',
      'div[contenteditable="true"][role="textbox"]'
    ];
    for (const selector of selectors) {
      const item = document.querySelector(selector);
      if (item && item.offsetParent !== null) return item;
    }
    return null;
  }
  let lastDraftChars = -1;
  function scanDraft() {
    const editor = editorNode();
    const draft = estimate.setDraft(editor ? (editor.innerText || editor.textContent || "") : "");
    if (draft.chars !== lastDraftChars) {
      lastDraftChars = draft.chars;
      if (currentView === "summary") renderSummary();
    }
  }
  function onEstimateChanged() {
    const totals = estimate.getTotals(7 * DAY);
    const signature = totals.chars + ":" + totals.messages;
    safeWrite("cmu_v2_estimator_state", estimate.exportState());
    if (signature !== lastEstimateSignature) {
      lastEstimateSignature = signature;
      history.recordEstimate(totals, Date.now());
    }
    renderCurrentView();
    updateMiniDock();
  }

  const handleBridgeMessage = event => {
    if (event.source !== window || event.origin !== ORIGIN) return;
    const data = event.data;
    if (!data || data.source !== SOURCE || typeof data.type !== "string") return;
    const payload = data.payload || {};
    if (data.type === "bridge-ready") {
      mode = "Bookmarklet aktif · fetch " + (payload.fetchHook ? "OK" : "gagal");
      addLog("Bridge siap", mode + " · pemasangan terlambat");
    } else if (data.type === "request-start") {
      setEvidence("T0", "PerformAction terdeteksi");
    } else if (data.type === "stream-activity") {
      if (!evidence.T1) setEvidence("T1", payload.route + " · aktivitas stream");
    } else if (data.type === "official-usage") {
      official = {
        ...(official || {}),
        ...payload,
        session: payload.session || official?.session || null,
        weekly: payload.weekly || official?.weekly || null,
        models: payload.source === "usage-api"
          ? (payload.models || {})
          : { ...(official?.models || {}), ...(payload.models || {}) },
        extra: payload.source === "usage-api"
          ? (payload.extra || null)
          : (payload.extra ?? official?.extra ?? null),
        receivedAt: payload.receivedAt || Date.now()
      };
      history.recordOfficial(official);
      safeWrite("cmu_v2_last_official_r3", official);
      setEvidence("T2", payload.source + " · metadata kuota resmi");
      evaluateOfficial(official);
      renderCurrentView();
      $('[data-slot="status"]').textContent = "Data resmi diterima dari " + payload.source;
    } else if (data.type === "reply-end") {
      setEvidence("T3", payload.source || "balasan selesai");
    } else if (data.type === "transport-end") {
      addLog("Transport berakhir", payload.route || payload.source || "");
    } else if (data.type === "usage-empty") {
      if (!official) $('[data-slot="status"]').textContent = "API /usage kosong; menunggu metadata resmi dari balasan Claude.";
      else $('[data-slot="status"]').textContent = "Kuota resmi terakhir tetap ditampilkan; menunggu pembaruan Claude.";
      addLog("API usage kosong", "Tidak dibuat angka 0%; snapshot sebelumnya tetap dipakai.");
    } else if (data.type === "diagnostic") {
      addLog("Diagnostik", payload.code + (payload.detail ? ": " + payload.detail : ""));
      $('[data-slot="status"]').textContent = "Diagnostik: " + payload.code;
    } else if (data.type === "reply-start") {
      addLog("Balasan dimulai", payload.conversationId || "");
    }
    if (currentView === "diagnostics") renderDiagnostics();
  };
  window.addEventListener("message", handleBridgeMessage, { signal: lifecycleSignal });

  const handlePanelClick = event => {
    const button = event.target.closest("[data-action]");
    if (!button) return;
    const action = button.dataset.action;
    if (action === "view") {
      const nextView = button.dataset.view;
      if (["chart", "history", "settings", "diagnostics"].includes(nextView)) {
        currentView = nextView;
        safeWrite("cmu_v2_current_view", currentView);
        renderCurrentView();
      }
    } else if (action === "refresh-usage") {
      const refresh = window.__cmuV2Bridge?.refreshUsage;
      if (typeof refresh !== "function") toast("Refresh API belum tersedia; refresh halaman lalu jalankan bookmarklet lagi.");
      else {
        toast("Meminta pembacaan API resmi…");
        Promise.resolve(refresh()).then(ok => toast(ok ? "Snapshot API diterima." : "API kosong/tidak tersedia; tunggu metadata dari balasan Claude."))
          .catch(() => toast("Refresh API gagal; data terakhir tetap disimpan."));
      }
    } else if (action === "dock" || action === "minimize") {
      showMiniDock();
    } else if (action === "close") {
      savePanelState();
      panel.style.display = "none";
      miniDock.hidden = true;
      dashboardHidden = true;
      window.__cmuV2Dashboard.hidden = true;
    } else if (action === "maximize") {
      maximized = !maximized;
      if (maximized) {
        const rect = panel.getBoundingClientRect();
        savedNormalSize = { left: rect.left, top: rect.top, width: rect.width, height: rect.height };
        panel.style.left = "4vw"; panel.style.top = "5vh";
        panel.style.right = "auto"; panel.style.bottom = "auto";
        panel.style.width = "92vw"; panel.style.height = "88vh"; panel.style.maxHeight = "88vh";
      } else {
        const state = savedNormalSize || savedPanelState;
        panel.style.width = state?.width ? state.width + "px" : "min(370px,calc(100vw - 20px))";
        panel.style.height = state?.height ? state.height + "px" : "";
        panel.style.left = state?.left !== undefined ? state.left + "px" : "";
        panel.style.top = state?.top !== undefined ? state.top + "px" : "";
        panel.style.right = state?.left !== undefined ? "auto" : "14px";
        panel.style.bottom = state?.top !== undefined ? "auto" : "14px";
        panel.style.maxHeight = "84vh";
        savePanelState();
      }
    } else if (action === "save-thresholds") saveThresholds();
    else if (action === "autostop-info") toast("Belum aktif: antrean prompt otomatis milik monitor belum tersedia.");
    else if (action === "enable-notifications") {
      if (!window.Notification) toast("Browser ini tidak mendukung notifikasi.");
      else if (Notification.permission === "granted") toast("Notifikasi sudah diizinkan.");
      else if (Notification.permission === "denied") toast("Izin notifikasi diblokir di pengaturan browser.");
      else Notification.requestPermission().then(result => toast(result === "granted" ? "Notifikasi diizinkan." : "Izin notifikasi belum diberikan."));
    } else if (action === "compact") {
      compact = !compact;
      panel.dataset.compact = String(compact);
      safeWrite("cmu_v2_compact", compact);
      renderCurrentView();
      toast(compact ? "Mode ringkas aktif." : "Mode ringkas nonaktif.");
    } else if (action === "clear-log") {
      log.length = 0;
      for (const key of Object.keys(evidence)) evidence[key] = null;
      renderCurrentView();
      toast("Log dan bukti V2 dihapus.");
    }
    else if (action === "clear-history") {
      if (confirm("Hapus seluruh riwayat V2 di perangkat ini?")) {
        history.clear(); estimate.clear(); safeWrite("cmu_v2_estimator_state", []);
        lastEstimateSignature = ""; renderCurrentView(); toast("Riwayat lokal V2 dihapus.");
      }
    } else if (action === "export-history") {
      const blob = new Blob([JSON.stringify(history.snapshot(), null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a"); a.href = url; a.download = "claude-mini-monitor-history.json"; a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } else if (action === "export-csv") {
      const records = history.snapshot();
      const quote = value => '"' + String(value ?? "").replace(/"/g, '""') + '"';
      const csv = ["type,source,at,session_percent,weekly_percent,estimated_tokens,estimated_messages"]
        .concat(records.map(item => [
          item.type, item.source, new Date(item.at).toISOString(),
          item.session?.percent ?? "", item.weekly?.percent ?? "",
          item.estimatedTokens ?? "", item.messages ?? ""
        ].map(quote).join(","))).join("\n");
      const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a"); a.href = url; a.download = "claude-mini-monitor-history.csv"; a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } else if (action === "copy-log") {
      const text = JSON.stringify({ evidence, log }, null, 2);
      if (navigator.clipboard?.writeText) navigator.clipboard.writeText(text).then(() => toast("Bukti disalin.")).catch(() => toast("Gagal menyalin bukti."));
      else toast("Clipboard tidak tersedia di halaman ini.");
    }
  };
  panel.addEventListener("click", handlePanelClick, { signal: lifecycleSignal });

  // Move the panel by dragging its header; keep the old panel behavior available.
  const head = $(".v2-head");
  let drag = null;
  const handlePointerDown = event => {
    if (event.target.closest("button")) return;
    const rect = panel.getBoundingClientRect();
    drag = { x: event.clientX - rect.left, y: event.clientY - rect.top };
    try { head.setPointerCapture(event.pointerId); } catch {}
  };
  const handlePointerMove = event => {
    if (!drag) return;
    panel.style.left = Math.max(0, Math.min(innerWidth - panel.offsetWidth, event.clientX - drag.x)) + "px";
    panel.style.top = Math.max(0, Math.min(innerHeight - 52, event.clientY - drag.y)) + "px";
    panel.style.right = "auto"; panel.style.bottom = "auto";
  };
  const stopDrag = () => { drag = null; savePanelState(); };
  head.addEventListener("pointerdown", handlePointerDown, { signal: lifecycleSignal });
  head.addEventListener("pointermove", handlePointerMove, { signal: lifecycleSignal });
  head.addEventListener("pointerup", stopDrag, { signal: lifecycleSignal });
  head.addEventListener("pointercancel", stopDrag, { signal: lifecycleSignal });

  const handleDocumentInput = event => {
    if (event.target?.isContentEditable || event.target?.closest?.('[contenteditable="true"]')) scanDraft();
  };
  document.addEventListener("input", handleDocumentInput, { capture: true, signal: lifecycleSignal });
  // Ignore mutations produced by this panel itself. Rendering the panel must
  // never wake the page observer, otherwise it can create a render loop.
  let observerTimer = null;
  const observer = new MutationObserver(records => {
    const pageChanged = records.some(record => {
      if (panel.contains(record.target)) return false;
      const changed = [...record.addedNodes, ...record.removedNodes];
      if (changed.length && changed.every(node =>
        node === panel || (node.nodeType === 1 && panel.contains(node))
      )) return false;
      return true;
    });
    if (!pageChanged || observerTimer !== null) return;
    observerTimer = setTimeout(() => {
      observerTimer = null;
      if (!panel.isConnected || document.visibilityState !== "visible") return;
      scanTranscript();
      scanDraft();
    }, 350);
  });
  if (document.body) observer.observe(document.body, { childList: true, subtree: true, characterData: true });
  scanTranscript();
  scanDraft();
  // Poll only the SPA route. Transcript changes are handled by the filtered,
  // throttled observer above; do not rescan the entire page every second.
  const routePollTimer = setInterval(() => {
    if (document.visibilityState === "visible" && panel.isConnected && location.pathname !== currentRoute) {
      scanTranscript();
    }
  }, 2500);

  $('[data-slot="status"]').textContent = official
    ? "Kuota resmi terakhir dimuat dari riwayat lokal."
    : "Menunggu metadata kuota resmi dari balasan Claude.";
  renderCurrentView();
  updateMiniDock();
  window.__cmuV2Dashboard = {
    version: 4,
    panel,
    miniDock,
    render: renderCurrentView,
    reopen() {
      if (panel.isConnected) {
        this.hidden = false;
        openFullPanel();
      }
    },
    showMini: showMiniDock,
    estimate,
    history,
    hidden: dashboardHidden,
    destroy() {
      try { lifecycle.abort(); } catch {}
      try { observer.disconnect(); } catch {}
      try { panelResizeObserver?.disconnect(); } catch {}
      if (observerTimer !== null) clearTimeout(observerTimer);
      clearInterval(miniDockPositionTimer);
      clearInterval(routePollTimer);
      try { panel.remove(); } catch {}
      try { miniDock.remove(); } catch {}
      try { style.remove(); } catch {}
      window.removeEventListener("resize", syncMiniDockPosition);
      window.removeEventListener("scroll", syncMiniDockPosition, true);
      window.visualViewport?.removeEventListener("resize", syncMiniDockPosition);
      window.visualViewport?.removeEventListener("scroll", syncMiniDockPosition);
      if (window.__cmuV2Dashboard?.panel === panel) window.__cmuV2Dashboard = null;
    }
  };
})();
