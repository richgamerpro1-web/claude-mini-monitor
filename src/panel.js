(() => {
  const ID = "cmu-monitor-panel";
  if (document.getElementById(ID)) return;
  const styleId = "cmu-monitor-style";
  document.getElementById(styleId)?.remove();
  const style = document.createElement("style");
  style.id = styleId;
  style.textContent = '#cmu-monitor-panel{position:fixed;z-index:2147483647;right:12px;bottom:18px;width:min(320px,calc(100vw - 24px));max-height:82vh;overflow:auto;background:#17191f;color:#f5f5f5;border:1px solid #454955;border-radius:13px;box-shadow:0 8px 30px #0008;font:13px/1.4 Arial,sans-serif;padding:12px;box-sizing:border-box}#cmu-monitor-panel *{box-sizing:border-box}#cmu-monitor-panel .top{display:flex;align-items:center;justify-content:space-between;gap:8px;font-weight:700;font-size:14px}#cmu-monitor-panel button{background:#303541;color:#fff;border:0;border-radius:7px;padding:6px 9px;font-size:12px}#cmu-monitor-panel input,#cmu-monitor-panel textarea{width:100%;background:#222630;color:#fff;border:1px solid #4b5261;border-radius:7px;padding:7px;font:12px Arial,sans-serif}#cmu-monitor-panel textarea{min-height:72px;resize:vertical}#cmu-monitor-panel label{display:block;color:#d9dde6;font-size:11px;margin:8px 0 4px}#cmu-monitor-panel .metric{margin-top:12px}#cmu-monitor-panel .line{display:flex;justify-content:space-between;gap:8px;margin-bottom:5px}#cmu-monitor-panel .pct{font-weight:700;font-variant-numeric:tabular-nums}#cmu-monitor-panel .track{height:7px;background:#343945;border-radius:9px;overflow:hidden}#cmu-monitor-panel .fill{height:100%;width:0;background:#66c58a;border-radius:9px;transition:width .2s}#cmu-monitor-panel .sub{color:#aeb4c0;font-size:11px;margin-top:5px}#cmu-monitor-panel .foot{display:flex;justify-content:space-between;align-items:center;gap:6px;margin-top:12px;color:#aeb4c0;font-size:10px}#cmu-monitor-panel .settings{border-top:1px solid #3b414e;margin-top:10px;padding-top:9px}#cmu-monitor-panel .two{display:grid;grid-template-columns:1fr 1fr;gap:8px}#cmu-monitor-panel .check{display:flex;align-items:center;gap:7px;margin:9px 0}#cmu-monitor-panel .check input{width:auto}#cmu-monitor-panel .hint{font-size:10px;color:#aeb4c0;line-height:1.45;margin-top:7px}#cmu-monitor-panel .toast{display:none;margin-top:10px;padding:8px;border-radius:8px;background:#303541;color:#fff;font-size:11px;overflow-wrap:anywhere}#cmu-monitor-panel .toast.medium{border-left:3px solid #e9b95b}#cmu-monitor-panel .toast.danger{border-left:3px solid #ff6868}#cmu-monitor-panel .toast.ok{border-left:3px solid #66c58a}#cmu-monitor-panel .settings[hidden]{display:none!important}#cmu-monitor-panel .top{touch-action:none;cursor:move;user-select:none;-webkit-user-select:none}#cmu-monitor-panel .top button{touch-action:manipulation;cursor:pointer}#cmu-monitor-panel[data-minimized="true"]> :not(.top){display:none!important}#cmu-monitor-panel #cmu-status{overflow-wrap:anywhere}';
  style.textContent += '#cmu-monitor-panel{resize:both;min-width:190px;min-height:42px;max-width:calc(100vw - 12px);max-height:88vh}#cmu-monitor-panel .top{gap:4px}#cmu-monitor-panel .tools{display:flex;align-items:center;gap:3px}#cmu-monitor-panel .tools button{min-width:25px;padding:5px 6px;font-size:12px;line-height:1}#cmu-monitor-panel #cmu-compact{display:none;align-items:center;justify-content:space-between;gap:8px;font-weight:700;font-size:14px;font-variant-numeric:tabular-nums;white-space:nowrap}#cmu-monitor-panel #cmu-compact button{padding:4px 7px}#cmu-monitor-panel[data-view="compact"]{width:250px!important;min-width:230px;max-height:54px!important;height:auto!important;padding:8px 9px;resize:none;overflow:hidden}#cmu-monitor-panel[data-view="compact"] .top,#cmu-monitor-panel[data-view="compact"]>.metric,#cmu-monitor-panel[data-view="compact"]>.foot,#cmu-monitor-panel[data-view="compact"]>.settings,#cmu-monitor-panel[data-view="compact"]>.toast{display:none!important}#cmu-monitor-panel[data-view="compact"] #cmu-compact{display:flex;align-items:center;justify-content:space-between;gap:7px}#cmu-monitor-panel[data-view="compact"] #cmu-compact>span{min-width:0}#cmu-monitor-panel[data-maximized="true"]{width:92vw!important;max-height:88vh!important;height:auto!important;resize:none}#cmu-monitor-panel[data-minimized="true"]{width:auto!important;min-width:0;max-height:none!important;height:auto!important;resize:none;padding:7px 9px}#cmu-monitor-panel[data-minimized="true"]> :not(.top){display:none!important}#cmu-monitor-panel[data-minimized="true"] .top{display:flex!important}#cmu-monitor-panel[data-minimized="true"] .tools #cmu-smaller,#cmu-monitor-panel[data-minimized="true"] .tools #cmu-larger,#cmu-monitor-panel[data-minimized="true"] .tools #cmu-view-toggle,#cmu-monitor-panel[data-minimized="true"] .tools #cmu-maximize{display:none!important}#cmu-monitor-panel .top,#cmu-monitor-panel #cmu-compact{touch-action:none;user-select:none;-webkit-user-select:none}';
  style.textContent += '#cmu-monitor-panel[data-view="compact"]>.evidence{display:none!important}#cmu-monitor-panel .evidence{border-top:1px solid #3b414e;margin-top:10px;padding-top:9px}#cmu-monitor-panel .evidence[hidden]{display:none!important}#cmu-monitor-panel .evidence-row{display:flex;justify-content:space-between;gap:8px;margin:5px 0;font-size:11px}#cmu-monitor-panel .evidence-row span{color:#aeb4c0}#cmu-monitor-panel .evidence-row b{font-variant-numeric:tabular-nums;text-align:right}#cmu-monitor-panel .evidence-verdict{margin-top:8px;padding:8px;border-radius:7px;background:#222630;font-size:11px;line-height:1.45}#cmu-monitor-panel .evidence-log{max-height:112px;overflow:auto;margin-top:7px;color:#c4cad4;font-size:10px;white-space:pre-wrap;overflow-wrap:anywhere}#cmu-monitor-panel .evidence-actions{display:flex;justify-content:flex-end;gap:6px;margin-top:8px}#cmu-monitor-panel .evidence-hint{color:#aeb4c0;font-size:10px;margin-top:7px;line-height:1.4}#cmu-monitor-panel .estimate .track{display:none!important}#cmu-monitor-panel .estimate .pct{color:#f2c979}';
  document.documentElement.appendChild(style);
  const panel = document.createElement("section");
  panel.id = ID;
  panel.innerHTML = [
    '<div class="top"><span>Claude Usage</span><div class="tools"><button id="cmu-smaller" title="Perkecil panel" aria-label="Perkecil">−</button><button id="cmu-larger" title="Perbesar panel" aria-label="Perbesar">+</button><button id="cmu-view-toggle" title="Mode angka saja" aria-label="Mode ringkas">#</button><button id="cmu-maximize" title="Maksimalkan panel" aria-label="Maksimalkan">□</button><button id="cmu-close" aria-label="Minimize" title="Minimalkan panel">−</button></div></div>',
    '<div id="cmu-compact"><span>5j <b id="cmu-mini-session">—</b></span><span>7h <b id="cmu-mini-weekly">—</b></span><span>Est <b id="cmu-mini-estimate">—</b></span><button id="cmu-compact-expand" title="Buka dashboard lengkap">↗</button></div>',
    '<div class="metric" data-k="session"><div class="line"><span>5 jam</span><span class="pct">Menunggu data</span></div><div class="track"><div class="fill"></div></div><div class="sub">Reset: —</div></div>',
    '<div class="metric" data-k="weekly"><div class="line"><span>Mingguan (7 hari)</span><span class="pct">Menunggu data</span></div><div class="track"><div class="fill"></div></div><div class="sub">Reset: —</div></div>',
    '<div class="metric estimate" data-k="estimate"><div class="line"><span>Perkiraan (teks chat terakhir)</span><span class="pct" id="cmu-estimate-value">≈ — token</span></div><div class="sub" id="cmu-estimate-sub">Menunggu teks chat yang terlihat</div></div>',
    '<div class="foot"><span id="cmu-status">Aktif · tunggu respons Claude</span><div style="display:flex;gap:5px"><button id="cmu-evidence-toggle">Bukti</button><button id="cmu-settings-toggle">Pengaturan</button></div></div>',
    '<div id="cmu-evidence" class="evidence" hidden>',
    '<b>Bukti Mode · waktu lokal browser</b>',
    '<div class="evidence-row"><span>T0 · Permintaan</span><b id="cmu-evidence-t0">—</b></div>',
    '<div class="evidence-row"><span>T1 · Aktivitas pertama</span><b id="cmu-evidence-t1">—</b></div>',
    '<div class="evidence-row"><span>T2 · Kuota resmi diterima</span><b id="cmu-evidence-t2">—</b></div>',
    '<div class="evidence-row"><span>T3 · Stream berakhir</span><b id="cmu-evidence-t3">—</b></div>',
    '<div class="evidence-row"><span>Aktivitas teramati</span><b id="cmu-evidence-count">0</b></div>',
    '<div id="cmu-evidence-verdict" class="evidence-verdict">Belum ada pengujian. Kirim pesan Claude untuk merekam peristiwa.</div>',
    '<div id="cmu-evidence-log" class="evidence-log">Belum ada catatan.</div>',
    '<div class="evidence-actions"><button id="cmu-evidence-copy">Salin log</button><button id="cmu-evidence-clear">Hapus log</button></div>',
    '<div class="evidence-hint">T1 adalah chunk/frame transport yang terdeteksi, bukan hitungan token. T2 adalah waktu browser menerima metadata kuota resmi. Pada StreamTimeline yang persisten, T3 per balasan bisa tidak tersedia.</div>',
    '</div>',
    '<div id="cmu-settings" class="settings" hidden>',
    '<div class="two"><div><label for="cmu-medium">Medium (%)</label><input id="cmu-medium" type="number" min="1" max="99" step="1" value="50"></div><div><label for="cmu-danger">Danger (%)</label><input id="cmu-danger" type="number" min="2" max="100" step="1" value="80"></div></div>',
    '<label class="check"><input id="cmu-auto-danger" type="checkbox"> Aktifkan Auto Prompt saat Danger</label>',
    '<label for="cmu-danger-prompt">Prompt yang dikirim otomatis saat Danger</label>',
    '<textarea id="cmu-danger-prompt" maxlength="4000" placeholder="Tulis prompt yang akan dikirim satu kali saat Danger tercapai..."></textarea>',
    '<div class="hint">Saat Danger tercapai, Auto Prompt dimatikan lebih dulu, lalu prompt ini dikirim satu kali. Data kuota baru diperiksa setelah balasan Claude selesai, jadi monitor tidak bisa memotong balasan yang sedang berjalan. Prompt otomatis tetap memakai kuota.</div>',
    '<div style="display:flex;justify-content:flex-end;margin-top:9px"><button id="cmu-save">Simpan pengaturan</button></div>',
    '</div>',
    '<div id="cmu-toast" class="toast" role="status" aria-live="polite"></div>'
  ].join("");
  document.documentElement.appendChild(panel);

  const CACHE_KEY = "cmu_usage_cache_v1";
  const SETTINGS_KEY = "cmu_alert_settings_v1";
  const ALERTS_KEY = "cmu_usage_alerts_v1";
  const POSITION_KEY = "cmu_panel_position_v1";
  const MINIMIZED_KEY = "cmu_panel_minimized_v1";
  const SETTINGS_OPEN_KEY = "cmu_settings_open_v1";
  const VIEW_KEY = "cmu_view_mode_v1";
  const SIZE_KEY = "cmu_size_step_v1";
  const MAXIMIZED_KEY = "cmu_maximized_v1";
  const EVIDENCE_OPEN_KEY = "cmu_evidence_open_v1";
  const EVIDENCE_KEY = "cmu_evidence_log_v1";
  const DEFAULT_SETTINGS = { medium: 50, danger: 80, autoDangerPrompt: false, dangerPrompt: "" };
  let latest = {session:null,weekly:null};
  let cachedAt = 0;
  let cachedOnly = false;
  let settings = {...DEFAULT_SETTINGS};
  let fired = {};
  let toastTimer = null;
  let evidenceCurrent = {id:null,route:null,via:null,startAt:0,firstActivityAt:0,lastActivityAt:0,quotaAt:0,quotaActivityCount:0,endAt:0,activityCount:0,byteCount:0,frameCount:0,outcome:null};
  let evidenceLog = [];
  let savedPosition = null;
  try { savedPosition = JSON.parse(localStorage.getItem(POSITION_KEY) || "null"); } catch {}
  if (savedPosition && Number.isFinite(Number(savedPosition.left)) && Number.isFinite(Number(savedPosition.top))) {
    panel.style.left = Number(savedPosition.left) + "px";
    panel.style.top = Number(savedPosition.top) + "px";
    panel.style.right = "auto";
    panel.style.bottom = "auto";
  }
  try { panel.dataset.minimized = localStorage.getItem(MINIMIZED_KEY) === "1" ? "true" : "false"; } catch { panel.dataset.minimized = "false"; }
  try { panel.dataset.view = localStorage.getItem(VIEW_KEY) === "compact" ? "compact" : "full"; } catch { panel.dataset.view = "full"; }
  let sizeStep = 1;
  try { sizeStep = Math.max(0,Math.min(2,Number(localStorage.getItem(SIZE_KEY))||1)); } catch {}
  try { panel.dataset.maximized = localStorage.getItem(MAXIMIZED_KEY) === "1" ? "true" : "false"; } catch { panel.dataset.maximized = "false"; }
  if (panel.dataset.minimized === "true") {
    const minButton = panel.querySelector("#cmu-close");
    if (minButton) {
      minButton.textContent = "+";
      minButton.setAttribute("aria-label","Expand");
      minButton.title = "Buka panel";
    }
  }

  try {
    const saved = JSON.parse(localStorage.getItem(CACHE_KEY) || "null");
    if (saved && saved.limits) { latest = saved.limits; cachedAt = Number(saved.savedAt) || 0; cachedOnly = true; }
  } catch {}
  try {
    const savedSettings = JSON.parse(localStorage.getItem(SETTINGS_KEY) || "null");
    if (savedSettings && typeof savedSettings === "object") settings = {...DEFAULT_SETTINGS,...savedSettings};
  } catch {}
  try {
    const savedAlerts = JSON.parse(localStorage.getItem(ALERTS_KEY) || "{}");
    if (savedAlerts && typeof savedAlerts === "object") fired = savedAlerts;
  } catch {}
  try {
    const savedEvidence = JSON.parse(localStorage.getItem(EVIDENCE_KEY) || "null");
    if (savedEvidence && typeof savedEvidence === "object") {
      if (savedEvidence.current && typeof savedEvidence.current === "object") evidenceCurrent = {...evidenceCurrent,...savedEvidence.current};
      if (Array.isArray(savedEvidence.events)) evidenceLog = savedEvidence.events.slice(-60);
    }
  } catch {}

  const $ = (selector) => panel.querySelector(selector);
  let settingsOpen = false;
  let evidenceOpen = false;
  try { settingsOpen = localStorage.getItem(SETTINGS_OPEN_KEY) === "1"; } catch {}
  try { evidenceOpen = localStorage.getItem(EVIDENCE_OPEN_KEY) === "1"; } catch {}
  if (settingsOpen) {
    $("#cmu-settings").hidden = false;
    $("#cmu-settings-toggle").textContent = "Tutup pengaturan";
  }
  if (evidenceOpen) {
    $("#cmu-evidence").hidden = false;
    $("#cmu-evidence-toggle").textContent = "Tutup bukti";
  }
  const clamp = (n,min,max) => Math.max(min,Math.min(max,Math.round(Number(n)||min)));
  function saveFired() {
    const keys = Object.keys(fired);
    if (keys.length > 120) {
      keys.sort((a,b) => Number(fired[a]) - Number(fired[b]));
      for (const key of keys.slice(0,keys.length-120)) delete fired[key];
    }
    try { localStorage.setItem(ALERTS_KEY,JSON.stringify(fired)); } catch {}
  }
  function saveSettings() {
    settings.medium = clamp($("#cmu-medium").value,1,99);
    settings.danger = clamp($("#cmu-danger").value,2,100);
    if (settings.danger <= settings.medium) settings.danger = Math.min(100,settings.medium+1);
    settings.autoDangerPrompt = $("#cmu-auto-danger").checked;
    settings.dangerPrompt = $("#cmu-danger-prompt").value.trim();
    if (settings.autoDangerPrompt && !settings.dangerPrompt) {
      settings.autoDangerPrompt = false;
      $("#cmu-auto-danger").checked = false;
      showToast("Isi prompt terlebih dahulu. Auto Prompt belum diaktifkan.","medium");
    } else {
      showToast("Pengaturan berhasil disimpan.","ok");
    }
    $("#cmu-medium").value = settings.medium;
    $("#cmu-danger").value = settings.danger;
    try { localStorage.setItem(SETTINGS_KEY,JSON.stringify(settings)); } catch {}
  }
  function showToast(message,tone) {
    const el = $("#cmu-toast");
    if (!el) return;
    el.textContent = message;
    el.className = "toast " + (tone || "");
    el.style.display = "block";
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { if (el.isConnected) el.style.display = "none"; },6500);
  }
  function evidenceTime(value) {
    const n = Number(value);
    return Number.isFinite(n) && n > 0 ? new Date(n).toLocaleTimeString() : "—";
  }
  function saveEvidence() {
    try { localStorage.setItem(EVIDENCE_KEY,JSON.stringify({current:evidenceCurrent,events:evidenceLog.slice(-60)})); } catch {}
  }
  function pushEvidenceLog(label,at,detail) {
    evidenceLog.push({label,at:Number(at)||Date.now(),detail:detail||""});
    if(evidenceLog.length>60) evidenceLog=evidenceLog.slice(-60);
    saveEvidence();
    renderEvidence();
  }
  function renderEvidence() {
    $("#cmu-evidence-t0").textContent=evidenceTime(evidenceCurrent.startAt);
    $("#cmu-evidence-t1").textContent=evidenceTime(evidenceCurrent.firstActivityAt);
    $("#cmu-evidence-t2").textContent=evidenceTime(evidenceCurrent.quotaAt);
    $("#cmu-evidence-t3").textContent=evidenceTime(evidenceCurrent.endAt);
    const count=evidenceCurrent.activityCount||0;
    const frames=evidenceCurrent.frameCount||0;
    const bytes=evidenceCurrent.byteCount||0;
    $("#cmu-evidence-count").textContent=count+" event/chunk · "+frames+" frame · "+bytes+" byte";
    const route=evidenceCurrent.route;
    let verdict="Belum ada pengujian. Kirim pesan Claude untuk merekam peristiwa.";
    if(evidenceCurrent.endAt && evidenceCurrent.via==="xhr-send") {
      verdict="Jalur XHR menyediakan body setelah respons selesai. Urutan T2/T3 di sini bukan bukti pembaruan kuota saat generasi berlangsung.";
    } else if(evidenceCurrent.endAt && evidenceCurrent.outcome!=="stream-ended") {
      verdict="Pembacaan stream berhenti karena "+(evidenceCurrent.outcome||"status tidak diketahui")+". Ini bukan bukti akhir respons normal.";
    } else if(evidenceCurrent.endAt && evidenceCurrent.quotaAt) {
      if(evidenceCurrent.quotaActivityCount>0 && evidenceCurrent.quotaActivityCount<evidenceCurrent.activityCount) {
        verdict="TERBUKTI: metadata kuota muncul pada chunk "+evidenceCurrent.quotaActivityCount+", lalu "+(evidenceCurrent.activityCount-evidenceCurrent.quotaActivityCount)+" chunk berikutnya tiba sebelum body stream berakhir.";
      } else {
        verdict="BELUM TERBUKTI: metadata kuota berada pada chunk terakhir yang dibaca. Urutannya tidak membuktikan kuota tiba sebelum stream selesai.";
      }
    } else if(evidenceCurrent.endAt && !evidenceCurrent.quotaAt) {
      verdict="Stream respons berakhir tanpa metadata kuota resmi yang tertangkap pada respons ini.";
    } else if(evidenceCurrent.quotaAt && route==="timeline") {
      verdict="Metadata kuota resmi diterima. StreamTimeline tetap dapat terbuka untuk sinkronisasi, jadi T3 per balasan tidak bisa dipastikan dari penutupan koneksi.";
    } else if(evidenceCurrent.firstActivityAt) {
      verdict="T1 terdeteksi. Menunggu metadata kuota resmi (T2) atau akhir stream respons (T3).";
    } else if(evidenceCurrent.startAt) {
      verdict="T0 terdeteksi. Menunggu aktivitas stream pertama (T1). Jalur: "+(evidenceCurrent.via||"tidak diketahui")+".";
    }
    $("#cmu-evidence-verdict").textContent=verdict;
    const recent=evidenceLog.slice(-8).map(item=>"["+evidenceTime(item.at)+"] "+item.label+(item.detail?" · "+item.detail:""));
    $("#cmu-evidence-log").textContent=recent.length?recent.join("\n"):"Belum ada catatan.";
  }
  function receiveEvidence(d) {
    const at=Number(d.at)||Date.now();
    if(d.type==="evidence-start") {
      evidenceCurrent={id:d.id,route:d.route||null,via:d.via||null,startAt:at,firstActivityAt:0,lastActivityAt:0,quotaAt:0,quotaActivityCount:0,endAt:0,activityCount:0,byteCount:0,frameCount:0,outcome:null};
      pushEvidenceLog("T0 · permintaan terdeteksi",at,(d.route||"route")+" / "+(d.via||"transport"));
      return;
    }
    if(d.type==="evidence-activity") {
      if(evidenceCurrent.id!==d.id) return;
      evidenceCurrent.firstActivityAt=evidenceCurrent.firstActivityAt||Number(d.firstActivityAt)||at;
      evidenceCurrent.lastActivityAt=Number(d.lastActivityAt)||at;
      evidenceCurrent.activityCount=Number(d.activityCount)||evidenceCurrent.activityCount;
      evidenceCurrent.byteCount=Number(d.byteCount)||evidenceCurrent.byteCount;
      evidenceCurrent.frameCount=Number(d.frameCount)||evidenceCurrent.frameCount;
      if(evidenceCurrent.activityCount===1 || at-Number(evidenceCurrent.lastLogAt||0)>=2500) {
        evidenceCurrent.lastLogAt=at;
        pushEvidenceLog("T1/aktivitas stream",at,(d.kind||"aktivitas")+" · "+evidenceCurrent.activityCount+" teramati");
      } else { saveEvidence(); renderEvidence(); }
      return;
    }
    if(d.type==="evidence-quota") {
      if(d.id && evidenceCurrent.id===d.id) {
        evidenceCurrent.quotaAt=at;
        evidenceCurrent.quotaActivityCount=Number(d.activityCount)||0;
        evidenceCurrent.activityCount=Number(d.activityCount)||evidenceCurrent.activityCount;
        evidenceCurrent.byteCount=Number(d.byteCount)||evidenceCurrent.byteCount;
        evidenceCurrent.frameCount=Number(d.frameCount)||evidenceCurrent.frameCount;
      } else {
        evidenceCurrent={...evidenceCurrent,id:d.id||null,route:d.route||evidenceCurrent.route,quotaAt:at,quotaActivityCount:Number(d.activityCount)||0,activityCount:Number(d.activityCount)||0,byteCount:Number(d.byteCount)||0,frameCount:Number(d.frameCount)||0};
      }
      pushEvidenceLog("T2 · metadata kuota resmi diterima",at,d.source||"limit event");
      return;
    }
    if(d.type==="evidence-end") {
      if(d.id && evidenceCurrent.id!==d.id) return;
      if(d.outcome==="superseded-by-new-request") {
        pushEvidenceLog("Aktivitas sebelumnya digantikan",at,"permintaan baru terdeteksi; tidak dihitung sebagai T3");
        return;
      }
      evidenceCurrent.endAt=at;
      evidenceCurrent.outcome=d.outcome||"stream-ended";
      evidenceCurrent.activityCount=Number(d.activityCount)||evidenceCurrent.activityCount;
      evidenceCurrent.byteCount=Number(d.byteCount)||evidenceCurrent.byteCount;
      evidenceCurrent.frameCount=Number(d.frameCount)||evidenceCurrent.frameCount;
      pushEvidenceLog("T3 · stream berakhir",at,evidenceCurrent.outcome);
    }
  }
  function fmt(ms) {
    if (!Number.isFinite(ms) || ms <= 0) return "—";
    const remaining = ms-Date.now();
    if (remaining <= 0) return "Sudah reset · menunggu data baru";
    const s = Math.floor(remaining/1000);
    const d = Math.floor(s/86400),h = Math.floor(s%86400/3600),m = Math.floor(s%3600/60);
    return d ? d+"h "+h+"j" : h ? h+"j "+m+"m" : m+"m "+(s%60)+"d";
  }
  function renderOne(key,value) {
    const el = panel.querySelector('[data-k="'+key+'"]');
    if (!el) return;
    if (!value || !Number.isFinite(Number(value.percentage))) {
      el.querySelector(".pct").textContent = "Belum ada data";
      el.querySelector(".fill").style.width = "0%";
      el.querySelector(".sub").textContent = "Menunggu respons Claude berikutnya";
      return;
    }
    const pct = Math.max(0,Math.min(100,Number(value.percentage)));
    const resetTime = Number(value.resetTime);
    const expired = Number.isFinite(resetTime) && resetTime <= Date.now();
    el.querySelector(".pct").textContent = pct+"%"+(cachedOnly && expired ? " · data lama" : "");
    el.querySelector(".fill").style.width = pct+"%";
    el.querySelector(".fill").style.background = pct >= settings.danger ? "#ff6868" : pct >= settings.medium ? "#e9b95b" : "#66c58a";
    el.querySelector(".sub").textContent = cachedOnly
      ? "Data tersimpan · "+(expired ? "periode reset sudah lewat; tunggu respons baru" : "bukan pembacaan live")
      : (expired ? "Periode reset sudah lewat; tunggu respons baru" : "Reset dalam: "+fmt(resetTime));
  }
  function lastVisibleMessageText(selectors) {
    for (const selector of selectors) {
      let nodes = [];
      try { nodes = Array.from(document.querySelectorAll(selector)); } catch {}
      if (!nodes.length) continue;
      const node = nodes[nodes.length - 1];
      const content = node.querySelector(".standard-markdown,.progressive-markdown,.markdown,.prose") || node;
      return String(content.innerText || content.textContent || "").trim();
    }
    return "";
  }
  function renderEstimate() {
    // Rough visible-text estimate only; it is not an official Claude usage figure.
    const userText = lastVisibleMessageText([
      '[data-testid="user-message"]',
      '.font-user-message',
      '[data-testid="message-human"]',
      '.user-message'
    ]);
    const assistantText = lastVisibleMessageText([
      '.font-claude-response',
      '[data-testid="ai-message"]',
      '.font-claude-message',
      '[data-testid="message-assistant"]',
      '.assistant-message'
    ]);
    const chars = (userText + " " + assistantText).trim().length;
    const tokens = chars ? Math.ceil(chars / 4) : 0;
    const value = chars ? "≈ " + tokens.toLocaleString("id-ID") + " token" : "≈ — token";
    const compact = chars ? "≈" + tokens.toLocaleString("id-ID") : "—";
    if ($("#cmu-estimate-value")) $("#cmu-estimate-value").textContent = value;
    if ($("#cmu-estimate-sub")) {
      $("#cmu-estimate-sub").textContent = chars
        ? "Sekitar " + chars.toLocaleString("id-ID") + " karakter · hanya teks yang terlihat"
        : "Menunggu teks chat yang terlihat";
    }
    if ($("#cmu-mini-estimate")) $("#cmu-mini-estimate").textContent = compact;
  }
  function render() {
    renderOne("session",latest.session);
    renderOne("weekly",latest.weekly);
    renderEstimate();
    const miniSession = $("#cmu-mini-session");
    const miniWeekly = $("#cmu-mini-weekly");
    if (miniSession) miniSession.textContent = latest.session && Number.isFinite(Number(latest.session.percentage)) ? Math.round(Number(latest.session.percentage))+"%" : "—";
    if (miniWeekly) miniWeekly.textContent = latest.weekly && Number.isFinite(Number(latest.weekly.percentage)) ? Math.round(Number(latest.weekly.percentage))+"%" : "—";
    if (cachedAt) {
      const status = $("#cmu-status");
      if (status && cachedOnly && status.textContent === "Aktif · tunggu respons Claude") status.textContent = "Data tersimpan · bukan data live · "+new Date(cachedAt).toLocaleString();
    }
  }
  function fillSettings() {
    $("#cmu-medium").value = settings.medium;
    $("#cmu-danger").value = settings.danger;
    $("#cmu-auto-danger").checked = Boolean(settings.autoDangerPrompt);
    $("#cmu-danger-prompt").value = settings.dangerPrompt || "";
  }
  function mark(key) {
    if (fired[key]) return false;
    fired[key] = Date.now();
    saveFired();
    return true;
  }
  function delay(ms) { return new Promise(resolve => setTimeout(resolve,ms)); }

  async function sendDangerPrompt(text) {
    if (!text || !text.trim()) return;
    const selectors = [
      '[data-testid="chat-input"] [contenteditable="true"]',
      'div[contenteditable="true"].ProseMirror',
      'div[contenteditable="true"][role="textbox"]',
      'div[contenteditable="true"]'
    ];
    let editor = null;
    const until = Date.now()+12000;
    while (Date.now()<until && !editor) {
      for (const selector of selectors) {
        const candidate = document.querySelector(selector);
        if (candidate && candidate.offsetParent !== null) { editor=candidate; break; }
      }
      if (!editor) await delay(250);
    }
    if (!editor) {
      showToast("Danger tercapai, tetapi kolom chat tidak ditemukan. Prompt tidak terkirim.","danger");
      return;
    }
    if ((editor.innerText || editor.textContent || "").trim()) {
      showToast("Danger tercapai, tetapi kolom chat berisi teks. Prompt otomatis dilewati agar draft kamu tidak tertimpa.","danger");
      return;
    }
    editor.focus();
    let inserted = false;
    try { inserted = document.execCommand("insertText",false,text); } catch {}
    if (!inserted || !(editor.innerText || editor.textContent || "").trim()) {
      try {
        const transfer = new DataTransfer();
        transfer.setData("text/plain",text);
        editor.dispatchEvent(new ClipboardEvent("paste",{clipboardData:transfer,bubbles:true,cancelable:true}));
      } catch {}
    }
    if (!(editor.innerText || editor.textContent || "").trim()) {
      editor.textContent = text;
      editor.dispatchEvent(new InputEvent("input",{bubbles:true,inputType:"insertText",data:text}));
    }
    await delay(500);
    const sendSelectors = [
      'button[aria-label*="Send" i]',
      'button[aria-label*="Kirim" i]',
      'button[data-testid*="send" i]'
    ];
    let sendButton = null;
    for (const selector of sendSelectors) {
      const candidate = document.querySelector(selector);
      if (candidate && candidate.offsetParent !== null) { sendButton=candidate; break; }
    }
    if (!sendButton) {
      showToast("Prompt sudah dimasukkan, tetapi tombol Kirim tidak ditemukan. Tidak ada klik otomatis.","danger");
      return;
    }
    const enableUntil = Date.now()+6000;
    while (Date.now()<enableUntil && (sendButton.disabled || sendButton.getAttribute("aria-disabled")==="true")) await delay(200);
    if (sendButton.disabled || sendButton.getAttribute("aria-disabled")==="true") {
      showToast("Tombol Kirim belum aktif. Prompt tidak dikirim.","danger");
      return;
    }
    sendButton.click();
    showToast("Prompt Danger berhasil dikirim otomatis satu kali.","ok");
    const status = $("#cmu-status");
    if (status) status.textContent = "Auto Prompt terkirim · Danger";
  }

  function evaluateThresholds(orgId) {
    const metrics = [["session","5 jam",latest.session],["weekly","Mingguan",latest.weekly]];
    const danger = [];
    for (const [key,label,value] of metrics) {
      if (!value || !Number.isFinite(Number(value.percentage))) continue;
      const pct = Number(value.percentage);
      const reset = Number(value.resetTime);
      if (!Number.isFinite(reset) || reset<=0) continue;
      const base = String(orgId || "account-unknown")+":"+key+":"+Math.round(reset);
      if (pct>=settings.medium && mark(base+":medium")) showToast("Medium: "+label+" sudah "+pct+"% (ambang "+settings.medium+"%).","medium");
      if (pct>=settings.danger && mark(base+":danger")) {
        danger.push({label,pct,reset});
        showToast("DANGER: "+label+" sudah "+pct+"% (ambang "+settings.danger+"%).","danger");
      }
    }
    if (!danger.length || !settings.autoDangerPrompt || !settings.dangerPrompt.trim()) return;
    const pair = String(orgId || "account-unknown")+":"+String(Number(latest.session?.resetTime)||0)+":"+String(Number(latest.weekly?.resetTime)||0);
    if (!mark("auto-danger:"+pair)) return;
    const finalPrompt = settings.dangerPrompt;
    settings.autoDangerPrompt = false;
    try { localStorage.setItem(SETTINGS_KEY,JSON.stringify(settings)); } catch {}
    $("#cmu-auto-danger").checked = false;
    showToast("Danger tercapai. Auto Prompt dihentikan dahulu; prompt terakhir akan dikirim otomatis.","danger");
    const status = $("#cmu-status");
    if (status) status.textContent = "Danger · menghentikan Auto Prompt";
    setTimeout(() => { sendDangerPrompt(finalPrompt).catch(() => showToast("Gagal menjalankan pengiriman prompt otomatis.","danger")); },900);
  }

  window.addEventListener("message",(event) => {
    const d = event.data;
    if (event.origin!==location.origin || !d || d.source!=="claude-usage-monitor") return;
    const status = $("#cmu-status");
    if (d.type==="stream-limits") {
      latest = d.limits || latest;
      cachedAt = Date.now();
      cachedOnly = false;
      try { localStorage.setItem(CACHE_KEY,JSON.stringify({limits:latest,savedAt:cachedAt,orgId:d.orgId||null})); } catch {}
      render();
      if (status) status.textContent = "Data asli diterima · "+new Date().toLocaleTimeString();
      evaluateThresholds(d.orgId || null);
    } else if (d.type==="evidence-start" || d.type==="evidence-activity" || d.type==="evidence-quota" || d.type==="evidence-end") {
      receiveEvidence(d);
    } else if (d.type==="monitor-ready") {
      if (status) status.textContent = "Siap · fetch "+(d.fetchHook?"OK":"—")+" · body "+(d.responseBodyHook?"OK":"—")+" · XHR "+(d.xhrHook?"OK":"—");
    } else if (d.type==="request-seen") {
      const route = d.route==="timeline" ? "Stream timeline tertangkap" : d.route==="completion" ? "Stream chat tertangkap" : "Pengiriman terdeteksi";
      if (status) status.textContent = route+" · proses berjalan; menunggu data kuota";
    } else if (d.type==="stream-miss") {
      if (status) status.textContent = "Stream selesai · data limit tidak ditemukan; angka belum diperbarui";
    } else if (d.type==="format-miss") {
      if (status) status.textContent = "Stream terdeteksi ("+(d.via||"fetch")+"), format belum dikenali";
    } else if (d.type==="resource-seen") {
      if (status) status.textContent = "Proses "+d.route+" terdeteksi · data kuota belum tersedia";
    } else if (d.type==="read-error") {
      if (status) status.textContent = "Gagal membaca salinan stream";
    }
  });

  $("#cmu-close").addEventListener("click",() => {
    const minimized = panel.dataset.minimized !== "true";
    panel.dataset.minimized = minimized ? "true" : "false";
    $("#cmu-close").textContent = minimized ? "+" : "−";
    $("#cmu-close").setAttribute("aria-label", minimized ? "Expand" : "Minimize");
    $("#cmu-close").title = minimized ? "Buka panel" : "Minimalkan panel";
    try { localStorage.setItem(MINIMIZED_KEY,minimized ? "1" : "0"); } catch {}
    persistPanelState();
  });
  function applySize() {
    const widths = [250,320,390];
    panel.style.width = widths[sizeStep] + "px";
    panel.style.maxHeight = "82vh";
    panel.dataset.maximized = "false";
    try { localStorage.setItem(SIZE_KEY,String(sizeStep)); localStorage.setItem(MAXIMIZED_KEY,"0"); } catch {}
    const r = panel.getBoundingClientRect();
    clampPanelPosition(r.left,r.top,true);
  }
  $("#cmu-smaller").addEventListener("click",() => {
    sizeStep = Math.max(0,sizeStep-1);
    applySize();
  });
  $("#cmu-larger").addEventListener("click",() => {
    sizeStep = Math.min(2,sizeStep+1);
    applySize();
  });
  function setCompact(compact) {
    panel.dataset.view = compact ? "compact" : "full";
    if (compact) {
      panel.dataset.minimized = "false";
      $("#cmu-close").textContent = "−";
      $("#cmu-close").title = "Minimalkan panel";
    }
    try { localStorage.setItem(VIEW_KEY,compact ? "compact" : "full"); localStorage.setItem(MINIMIZED_KEY,"0"); } catch {}
    const r = panel.getBoundingClientRect();
    clampPanelPosition(r.left,r.top,true);
  }
  $("#cmu-view-toggle").addEventListener("click",() => setCompact(panel.dataset.view !== "compact"));
  $("#cmu-compact-expand").addEventListener("click",() => setCompact(false));
  $("#cmu-maximize").addEventListener("click",() => {
    const maximize = panel.dataset.maximized !== "true";
    panel.dataset.maximized = maximize ? "true" : "false";
    if (maximize) {
      panel.style.width = "92vw";
      panel.style.maxHeight = "88vh";
    } else {
      panel.style.width = [250,320,390][sizeStep] + "px";
      panel.style.maxHeight = "82vh";
    }
    try { localStorage.setItem(MAXIMIZED_KEY,maximize ? "1" : "0"); } catch {}
    const r = panel.getBoundingClientRect();
    clampPanelPosition(r.left,r.top,true);
    $("#cmu-maximize").textContent = maximize ? "▣" : "□";
    $("#cmu-maximize").title = maximize ? "Kembalikan ukuran" : "Maksimalkan panel";
  });
  $("#cmu-settings-toggle").addEventListener("click",() => {
    const box = $("#cmu-settings");
    box.hidden = !box.hidden;
    $("#cmu-settings-toggle").textContent = box.hidden ? "Pengaturan" : "Tutup pengaturan";
    try { localStorage.setItem(SETTINGS_OPEN_KEY,box.hidden ? "0" : "1"); } catch {}
  });
  $("#cmu-evidence-toggle").addEventListener("click",() => {
    const box=$("#cmu-evidence");
    box.hidden=!box.hidden;
    $("#cmu-evidence-toggle").textContent=box.hidden?"Bukti":"Tutup bukti";
    try { localStorage.setItem(EVIDENCE_OPEN_KEY,box.hidden?"0":"1"); } catch {}
  });
  $("#cmu-evidence-copy").addEventListener("click",async () => {
    const data=JSON.stringify({current:evidenceCurrent,events:evidenceLog},null,2);
    try {
      if(navigator.clipboard?.writeText) await navigator.clipboard.writeText(data);
      else {
        const area=document.createElement("textarea");
        area.value=data; panel.appendChild(area); area.select();
        const copied=document.execCommand("copy"); area.remove();
        if(!copied) throw new Error("copy-unavailable");
      }
      showToast("Log bukti berhasil disalin.","ok");
    } catch { showToast("Gagal menyalin otomatis. Buka log di bawah dan salin manual.","medium"); }
  });
  $("#cmu-evidence-clear").addEventListener("click",() => {
    evidenceCurrent={id:null,route:null,via:null,startAt:0,firstActivityAt:0,lastActivityAt:0,quotaAt:0,quotaActivityCount:0,endAt:0,activityCount:0,byteCount:0,frameCount:0,outcome:null};
    evidenceLog=[]; saveEvidence(); renderEvidence();
    showToast("Log bukti dihapus.","ok");
  });
  $("#cmu-save").addEventListener("click",saveSettings);
  const head = panel.querySelector(".top");
  const compactHandle = panel.querySelector("#cmu-compact");
  let drag = null;
  function clampPanelPosition(left,top,save) {
    const rect = panel.getBoundingClientRect();
    const maxLeft = Math.max(0,window.innerWidth-rect.width);
    const maxTop = Math.max(0,window.innerHeight-Math.min(rect.height,64));
    const pos = {
      left: Math.max(0,Math.min(maxLeft,Number(left)||0)),
      top: Math.max(0,Math.min(maxTop,Number(top)||0))
    };
    panel.style.left = pos.left+"px";
    panel.style.top = pos.top+"px";
    panel.style.right = "auto";
    panel.style.bottom = "auto";
    if (save) { try { localStorage.setItem(POSITION_KEY,JSON.stringify(pos)); } catch {} }
  }
  function persistPanelState() {
    try {
      const r = panel.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) {
        const maxLeft = Math.max(0,window.innerWidth-r.width);
        const maxTop = Math.max(0,window.innerHeight-Math.min(r.height,64));
        localStorage.setItem(POSITION_KEY,JSON.stringify({
          left:Math.max(0,Math.min(maxLeft,r.left)),
          top:Math.max(0,Math.min(maxTop,r.top))
        }));
      }
      localStorage.setItem(MINIMIZED_KEY,panel.dataset.minimized === "true" ? "1" : "0");
      localStorage.setItem(SETTINGS_OPEN_KEY,$("#cmu-settings") && !$("#cmu-settings").hidden ? "1" : "0");
      localStorage.setItem(EVIDENCE_OPEN_KEY,$("#cmu-evidence") && !$("#cmu-evidence").hidden ? "1" : "0");
      localStorage.setItem(VIEW_KEY,panel.dataset.view === "compact" ? "compact" : "full");
      localStorage.setItem(SIZE_KEY,String(sizeStep));
      localStorage.setItem(MAXIMIZED_KEY,panel.dataset.maximized === "true" ? "1" : "0");
    } catch {}
  }
  function finishDrag() {
    if (!drag) return;
    drag = null;
    const r = panel.getBoundingClientRect();
    clampPanelPosition(r.left,r.top,true);
    persistPanelState();
  }
  function beginDrag(e) {
    if (e.target.closest("button")) return;
    const r = panel.getBoundingClientRect();
    drag = {x:e.clientX-r.left,y:e.clientY-r.top};
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch {}
  }
  function moveDrag(e) {
    if (!drag) return;
    clampPanelPosition(e.clientX-drag.x,e.clientY-drag.y,false);
  }
  for (const handle of [head,compactHandle]) {
    handle.addEventListener("pointerdown",(e) => { if (e.target.closest("button")) return; beginDrag.call(handle,e); });
    handle.addEventListener("pointermove",moveDrag);
    handle.addEventListener("pointerup",finishDrag);
    handle.addEventListener("pointercancel",finishDrag);
  }
  window.addEventListener("resize",() => {
    if (panel.style.left && panel.style.top) {
      const r = panel.getBoundingClientRect();
      clampPanelPosition(r.left,r.top,true);
    }
  });
  if (savedPosition) {
    const r = panel.getBoundingClientRect();
    clampPanelPosition(r.left,r.top,true);
  }
  fillSettings();
  render();
  renderEvidence();
  setInterval(render,1000);
  window.addEventListener("pagehide",persistPanelState);
  document.addEventListener("visibilitychange",() => {
    if (document.visibilityState === "hidden") persistPanelState();
  });
  window.addEventListener("pageshow",() => render());
  window.__cmuPanel = {render,settings,renderEvidence};
})();