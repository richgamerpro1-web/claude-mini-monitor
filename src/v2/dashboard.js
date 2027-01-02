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
  let thresholds = api.thresholds.normalizeThresholds(safeRead("cmu_v2_thresholds", null));
  let thresholdEngine = api.thresholds.createThresholdEngine({ thresholds });
  let autoStopEnabled = safeRead("cmu_v2_autostop", false) === true;
  let official = null;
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
  let currentView = "summary";
  let minimized = safeRead("cmu_v2_minimized", false) === true;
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
      #cmu-v2-panel{left:8px!important;right:8px!important;bottom:calc(8px + env(safe-area-inset-bottom))!important;top:auto!important;width:auto!important;max-width:none!important;max-height:min(72vh,620px)!important;max-height:min(72dvh,620px)!important;min-height:0!important;height:auto!important;resize:none!important;border-radius:14px}
      #cmu-v2-panel .v2-head{cursor:default;padding:9px}
      #cmu-v2-panel .v2-head strong{font-size:12px}
      #cmu-v2-panel .v2-controls{gap:3px}
      #cmu-v2-panel .v2-controls button{min-width:30px;padding:5px 7px}
      #cmu-v2-panel .v2-body{padding:8px;gap:8px}
      #cmu-v2-panel .v2-grid{gap:6px}
      #cmu-v2-panel .v2-card{padding:8px}
      #cmu-v2-panel .v2-number{font-size:21px}
      #cmu-v2-panel .v2-tabs{gap:4px}
      #cmu-v2-panel .v2-tabs button{padding:6px 8px;white-space:nowrap}
    }
    #cmu-v2-panel .v2-card{background:#202735;border:1px solid #364154;border-radius:10px;padding:10px;min-width:0}
    #cmu-v2-panel .v2-label{color:#aeb9cb;font-size:11px}#cmu-v2-panel .v2-number{font-size:23px;font-weight:750;letter-spacing:-.4px;margin-top:2px}
    #cmu-v2-panel .v2-sub{color:#aeb9cb;font-size:10px;word-break:break-word}
    #cmu-v2-panel .v2-tabs{display:flex;gap:5px;overflow:auto;padding-bottom:2px}
    #cmu-v2-panel .v2-tabs button[aria-selected=true]{background:#40516d;border-color:#8ba5d0}
    #cmu-v2-panel .v2-view{display:grid;gap:8px}#cmu-v2-panel .v2-row{display:flex;justify-content:space-between;gap:10px;border-bottom:1px solid #343d4d;padding:6px 0}
    #cmu-v2-panel .v2-muted{color:#aeb9cb}#cmu-v2-panel .v2-empty{padding:14px;border:1px dashed #4b5669;border-radius:9px;color:#b6c2d6;text-align:center}
    #cmu-v2-panel .v2-bar{height:7px;background:#3a4353;border-radius:9px;overflow:hidden;margin-top:6px}#cmu-v2-panel .v2-fill{height:100%;width:0;background:#79b9a0}
    #cmu-v2-panel .v2-setting{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:6px 0}
    #cmu-v2-panel input[type=number]{width:65px;background:#10151d;color:white;border:1px solid #566176;border-radius:6px;padding:5px}
    #cmu-v2-panel .v2-log{font:10px/1.45 ui-monospace,monospace;white-space:pre-wrap;word-break:break-word;background:#10151d;padding:8px;border-radius:8px;max-height:190px;overflow:auto}
    #cmu-v2-panel .v2-toast{position:sticky;bottom:0;background:#34445e;padding:8px;border-radius:8px;display:none}
    #cmu-v2-panel[data-minimized=true] .v2-body{display:none}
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
        <button data-action="compact" title="Ringkas">↔</button>
        <button data-action="maximize" title="Maksimalkan / pulihkan">□</button>
        <button data-action="minimize" title="Minimalkan">−</button>
        <button data-action="close" title="Sembunyikan panel">×</button>
      </div>
    </div>
    <div class="v2-body">
      <div class="v2-status" data-slot="status">Menyiapkan pemantauan…</div>
      <nav class="v2-tabs" aria-label="Menu monitor">
        <button data-view="summary" aria-selected="true">Ringkasan</button>
        <button data-view="chart" aria-selected="false">Grafik</button>
        <button data-view="history" aria-selected="false">Riwayat</button>
        <button data-view="settings" aria-selected="false">Pengaturan</button>
        <button data-view="diagnostics" aria-selected="false">Bukti</button>
      </nav>
      <main data-slot="view"></main>
      <div class="v2-toast" data-slot="toast"></div>
    </div>`;
  document.body.appendChild(panel);
  panel.dataset.minimized = minimized ? "true" : "false";
  panel.dataset.compact = compact ? "true" : "false";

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
  if (typeof ResizeObserver === "function") {
    const resizeObserver = new ResizeObserver(() => { if (!maximized) savePanelState(); });
    resizeObserver.observe(panel);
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
  function renderChart() {
    const view = $('[data-slot="view"]');
    const rows = history.getRange(Date.now() - 7 * DAY, Date.now());
    const official5 = rows.filter(x => x.type === "official" && x.session).map(x => ({ label: new Date(x.at).toLocaleTimeString(), value: x.session.percent, unit: "%" }));
    const official7 = rows.filter(x => x.type === "official" && x.weekly).map(x => ({ label: new Date(x.at).toLocaleTimeString(), value: x.weekly.percent, unit: "%" }));
    const estimateRows = rows.filter(x => x.type === "estimate").map(x => ({ label: new Date(x.at).toLocaleTimeString(), value: x.estimatedTokens, unit: " tok" }));
    view.innerHTML = `
      <section class="v2-card"><strong>Kuota resmi 5 jam</strong><div class="v2-sub">Hanya sampel resmi yang diterima dari Claude.</div>${drawBars(official5)}</section>
      <section class="v2-card"><strong>Kuota resmi 7 hari</strong><div class="v2-sub">Hanya sampel resmi mingguan.</div>${drawBars(official7)}</section>
      <section class="v2-card"><strong>Estimasi token</strong><div class="v2-sub">Seri terpisah; ini bukan kuota resmi.</div>${drawBars(estimateRows)}</section>`;
  }
  function renderHistory() {
    const view = $('[data-slot="view"]');
    const rows = history.getRange(Date.now() - 7 * DAY, Date.now()).slice(-25).reverse();
    if (!rows.length) { view.innerHTML = '<div class="v2-empty">Riwayat masih kosong.</div>'; return; }
    view.innerHTML = '<section class="v2-card"><div class="v2-row"><strong>Jenis / sumber</strong><strong>Nilai</strong></div>' +
      rows.map(item => {
        const label = item.type === "official" ? "Resmi · " + item.source : "Estimasi · visible text";
        const val = item.type === "official"
          ? "5j " + (item.session?.percent ?? "—") + "% · 7d " + (item.weekly?.percent ?? "—") + "%"
          : "≈ " + item.estimatedTokens + " token";
        return '<div class="v2-row"><span><strong>' + label + '</strong><br><span class="v2-muted">' + escapeHtml(new Date(item.at).toLocaleString()) + '</span></span><strong>' + escapeHtml(val) + '</strong></div>';
      }).join("") +
      '<button data-action="export-history">Ekspor riwayat JSON</button> <button data-action="clear-history">Hapus riwayat</button></section>';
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
      <section class="v2-card"><strong>Status pemasangan</strong><div class="v2-sub">${mode}</div><div class="v2-sub">Bookmarklet dipasang setelah halaman aktif; request lama tidak dapat diputar ulang.</div></section>
      <section class="v2-card"><strong>Log teknis</strong><div class="v2-log">${log.map(escapeHtml).join("\n") || "Belum ada log."}</div><button data-action="copy-log">Salin bukti</button> <button data-action="clear-log">Hapus bukti</button></section>`;
  }
  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, c => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[c]));
  }
  function renderCurrentView() {
    if (!panel.isConnected) return;
    const buttons = panel.querySelectorAll("[data-view]");
    buttons.forEach(button => button.setAttribute("aria-selected", String(button.dataset.view === currentView)));
    if (currentView === "summary") renderSummary();
    else if (currentView === "chart") renderChart();
    else if (currentView === "history") renderHistory();
    else if (currentView === "settings") renderSettings();
    else renderDiagnostics();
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
    if (currentView === "summary" || currentView === "chart" || currentView === "history") renderCurrentView();
  }

  window.addEventListener("message", event => {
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
      official = payload;
      history.recordOfficial(payload);
      setEvidence("T2", payload.source + " · metadata kuota resmi");
      evaluateOfficial(payload);
      renderCurrentView();
      $('[data-slot="status"]').textContent = "Data resmi diterima dari " + payload.source;
    } else if (data.type === "reply-end") {
      setEvidence("T3", payload.source || "balasan selesai");
    } else if (data.type === "transport-end") {
      addLog("Transport berakhir", payload.route || payload.source || "");
    } else if (data.type === "usage-empty") {
      $('[data-slot="status"]').textContent = "API /usage tidak mengirim jendela kuota; menunggu metadata balasan.";
      addLog("API usage kosong", "Tidak dibuat angka 0%");
    } else if (data.type === "diagnostic") {
      addLog("Diagnostik", payload.code + (payload.detail ? ": " + payload.detail : ""));
      $('[data-slot="status"]').textContent = "Diagnostik: " + payload.code;
    } else if (data.type === "reply-start") {
      addLog("Balasan dimulai", payload.conversationId || "");
    }
    if (currentView === "diagnostics") renderDiagnostics();
  });

  panel.addEventListener("click", event => {
    const view = event.target.closest("[data-view]");
    if (view) { currentView = view.dataset.view; renderCurrentView(); return; }
    const button = event.target.closest("[data-action]");
    if (!button) return;
    const action = button.dataset.action;
    if (action === "compact") {
      compact = !compact; panel.dataset.compact = String(compact);
      safeWrite("cmu_v2_compact", compact);
    } else if (action === "minimize") {
      minimized = !minimized; panel.dataset.minimized = String(minimized);
      safeWrite("cmu_v2_minimized", minimized);
    } else if (action === "close") {
      savePanelState();
      panel.style.display = "none";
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
    } else if (action === "copy-log") {
      const text = JSON.stringify({ evidence, log }, null, 2);
      if (navigator.clipboard?.writeText) navigator.clipboard.writeText(text).then(() => toast("Bukti disalin.")).catch(() => toast("Gagal menyalin bukti."));
      else toast("Clipboard tidak tersedia di halaman ini.");
    }
  });

  // Move the panel by dragging its header; keep the old panel behavior available.
  const head = $(".v2-head");
  let drag = null;
  head.addEventListener("pointerdown", event => {
    if (event.target.closest("button")) return;
    const rect = panel.getBoundingClientRect();
    drag = { x: event.clientX - rect.left, y: event.clientY - rect.top };
    try { head.setPointerCapture(event.pointerId); } catch {}
  });
  head.addEventListener("pointermove", event => {
    if (!drag) return;
    panel.style.left = Math.max(0, Math.min(innerWidth - panel.offsetWidth, event.clientX - drag.x)) + "px";
    panel.style.top = Math.max(0, Math.min(innerHeight - 52, event.clientY - drag.y)) + "px";
    panel.style.right = "auto"; panel.style.bottom = "auto";
  });
  const stopDrag = () => { drag = null; savePanelState(); };
  head.addEventListener("pointerup", stopDrag);
  head.addEventListener("pointercancel", stopDrag);

  document.addEventListener("input", event => {
    if (event.target?.isContentEditable || event.target?.closest?.('[contenteditable="true"]')) scanDraft();
  }, true);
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
  setInterval(() => {
    if (document.visibilityState === "visible" && panel.isConnected && location.pathname !== currentRoute) {
      scanTranscript();
    }
  }, 2500);

  $('[data-slot="status"]').textContent = "Panel V2 aktif · menunggu data stream resmi.";
  renderCurrentView();
  window.__cmuV2Dashboard = {
    panel,
    render: renderCurrentView,
    reopen() {
      if (panel.isConnected) {
        panel.style.display = "";
        this.hidden = false;
        renderCurrentView();
      }
    },
    estimate,
    history,
    hidden: false
  };
})();
