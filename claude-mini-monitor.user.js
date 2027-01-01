// ==UserScript==
// @name         Claude Mini Monitor — Early Start
// @namespace    https://github.com/richgamerpro1-web/claude-mini-monitor
// @version      1.0.1
// @description  Reads official Claude usage metadata from page-load start; estimates visible chat text cumulatively.
// @match        https://claude.ai/*
// @run-at       document-start
// @sandbox      raw
// @inject-into  page
// @grant        none
// @downloadURL  https://raw.githubusercontent.com/richgamerpro1-web/claude-mini-monitor/main/claude-mini-monitor.user.js
// @updateURL    https://raw.githubusercontent.com/richgamerpro1-web/claude-mini-monitor/main/claude-mini-monitor.user.js
// ==/UserScript==
(() => {
  const init = () => {
      const ID = "cmu-monitor-panel";
      if (document.getElementById(ID)) return;
      const styleId = "cmu-monitor-style";
      document.getElementById(styleId)?.remove();
      const style = document.createElement("style");
      style.id = styleId;
      style.textContent = '#cmu-monitor-panel{position:fixed;z-index:2147483647;right:12px;bottom:18px;width:min(320px,calc(100vw - 24px));max-height:82vh;overflow:auto;background:#17191f;color:#f5f5f5;border:1px solid #454955;border-radius:13px;box-shadow:0 8px 30px #0008;font:13px/1.4 Arial,sans-serif;padding:12px;box-sizing:border-box}#cmu-monitor-panel *{box-sizing:border-box}#cmu-monitor-panel .top{display:flex;align-items:center;justify-content:space-between;gap:8px;font-weight:700;font-size:14px}#cmu-monitor-panel button{background:#303541;color:#fff;border:0;border-radius:7px;padding:6px 9px;font-size:12px}#cmu-monitor-panel input,#cmu-monitor-panel textarea{width:100%;background:#222630;color:#fff;border:1px solid #4b5261;border-radius:7px;padding:7px;font:12px Arial,sans-serif}#cmu-monitor-panel textarea{min-height:72px;resize:vertical}#cmu-monitor-panel label{display:block;color:#d9dde6;font-size:11px;margin:8px 0 4px}#cmu-monitor-panel .metric{margin-top:12px}#cmu-monitor-panel .line{display:flex;justify-content:space-between;gap:8px;margin-bottom:5px}#cmu-monitor-panel .pct{font-weight:700;font-variant-numeric:tabular-nums}#cmu-monitor-panel .track{height:7px;background:#343945;border-radius:9px;overflow:hidden}#cmu-monitor-panel .fill{height:100%;width:0;background:#66c58a;border-radius:9px;transition:width .2s}#cmu-monitor-panel .sub{color:#aeb4c0;font-size:11px;margin-top:5px}#cmu-monitor-panel .foot{display:flex;justify-content:space-between;align-items:center;gap:6px;margin-top:12px;color:#aeb4c0;font-size:10px}#cmu-monitor-panel .settings{border-top:1px solid #3b414e;margin-top:10px;padding-top:9px}#cmu-monitor-panel .two{display:grid;grid-template-columns:1fr 1fr;gap:8px}#cmu-monitor-panel .check{display:flex;align-items:center;gap:7px;margin:9px 0}#cmu-monitor-panel .check input{width:auto}#cmu-monitor-panel .hint{font-size:10px;color:#aeb4c0;line-height:1.45;margin-top:7px}#cmu-monitor-panel .toast{display:none;margin-top:10px;padding:8px;border-radius:8px;background:#303541;color:#fff;font-size:11px;overflow-wrap:anywhere}#cmu-monitor-panel .toast.medium{border-left:3px solid #e9b95b}#cmu-monitor-panel .toast.danger{border-left:3px solid #ff6868}#cmu-monitor-panel .toast.ok{border-left:3px solid #66c58a}#cmu-monitor-panel .settings[hidden]{display:none!important}#cmu-monitor-panel .top{touch-action:none;cursor:move;user-select:none;-webkit-user-select:none}#cmu-monitor-panel .top button{touch-action:manipulation;cursor:pointer}#cmu-monitor-panel[data-minimized="true"]> :not(.top){display:none!important}#cmu-monitor-panel #cmu-status{overflow-wrap:anywhere}';
      style.textContent += '#cmu-monitor-panel{resize:both;min-width:190px;min-height:42px;max-width:calc(100vw - 12px);max-height:88vh}#cmu-monitor-panel .top{gap:4px}#cmu-monitor-panel .tools{display:flex;align-items:center;gap:3px}#cmu-monitor-panel .tools button{min-width:25px;padding:5px 6px;font-size:12px;line-height:1}#cmu-monitor-panel #cmu-compact{display:none;align-items:center;justify-content:space-between;gap:8px;font-weight:700;font-size:14px;font-variant-numeric:tabular-nums;white-space:nowrap}#cmu-monitor-panel #cmu-compact button{padding:4px 7px}#cmu-monitor-panel[data-view="compact"]{width:250px!important;min-width:230px;max-height:54px!important;height:auto!important;padding:8px 9px;resize:none;overflow:hidden}#cmu-monitor-panel[data-view="compact"] .top,#cmu-monitor-panel[data-view="compact"]>.metric,#cmu-monitor-panel[data-view="compact"]>.foot,#cmu-monitor-panel[data-view="compact"]>.settings,#cmu-monitor-panel[data-view="compact"]>.toast{display:none!important}#cmu-monitor-panel[data-view="compact"] #cmu-compact{display:flex;align-items:center;justify-content:space-between;gap:7px}#cmu-monitor-panel[data-view="compact"] #cmu-compact>span{min-width:0}#cmu-monitor-panel[data-view="compact"] #cmu-compact>span{display:flex;flex:1;flex-direction:column;align-items:stretch;gap:2px;font-size:10px}#cmu-monitor-panel .mini-track{display:block;width:100%;height:4px;background:#343945;border-radius:6px;overflow:hidden}#cmu-monitor-panel .mini-fill{display:block;width:0;height:100%;background:#66c58a;border-radius:6px}#cmu-monitor-panel .mini-fill.estimate-mini-fill{background:#e9b95b}#cmu-monitor-panel[data-maximized="true"]{width:92vw!important;max-height:88vh!important;height:auto!important;resize:none}#cmu-monitor-panel[data-minimized="true"]{width:auto!important;min-width:0;max-height:none!important;height:auto!important;resize:none;padding:7px 9px}#cmu-monitor-panel[data-minimized="true"]> :not(.top){display:none!important}#cmu-monitor-panel[data-minimized="true"] .top{display:flex!important}#cmu-monitor-panel[data-minimized="true"] .tools #cmu-smaller,#cmu-monitor-panel[data-minimized="true"] .tools #cmu-larger,#cmu-monitor-panel[data-minimized="true"] .tools #cmu-view-toggle,#cmu-monitor-panel[data-minimized="true"] .tools #cmu-maximize{display:none!important}#cmu-monitor-panel .top,#cmu-monitor-panel #cmu-compact{touch-action:none;user-select:none;-webkit-user-select:none}';
      style.textContent += '#cmu-monitor-panel[data-view="compact"]>.evidence{display:none!important}#cmu-monitor-panel .evidence{border-top:1px solid #3b414e;margin-top:10px;padding-top:9px}#cmu-monitor-panel .evidence[hidden]{display:none!important}#cmu-monitor-panel .evidence-row{display:flex;justify-content:space-between;gap:8px;margin:5px 0;font-size:11px}#cmu-monitor-panel .evidence-row span{color:#aeb4c0}#cmu-monitor-panel .evidence-row b{font-variant-numeric:tabular-nums;text-align:right}#cmu-monitor-panel .evidence-verdict{margin-top:8px;padding:8px;border-radius:7px;background:#222630;font-size:11px;line-height:1.45}#cmu-monitor-panel .evidence-log{max-height:112px;overflow:auto;margin-top:7px;color:#c4cad4;font-size:10px;white-space:pre-wrap;overflow-wrap:anywhere}#cmu-monitor-panel .evidence-actions{display:flex;justify-content:flex-end;gap:6px;margin-top:8px}#cmu-monitor-panel .evidence-hint{color:#aeb4c0;font-size:10px;margin-top:7px;line-height:1.4}#cmu-monitor-panel .estimate .track{display:block!important}#cmu-monitor-panel .estimate .pct{color:#f2c979}#cmu-monitor-panel .metric[data-estimated="true"] .track{display:none!important}#cmu-monitor-panel .metric[data-estimated="true"] .pct{color:#f2c979}';
      document.documentElement.appendChild(style);
      const panel = document.createElement("section");
      panel.id = ID;
      panel.innerHTML = [
        '<div class="top"><span>Claude Usage</span><div class="tools"><button id="cmu-smaller" title="Perkecil panel" aria-label="Perkecil">−</button><button id="cmu-larger" title="Perbesar panel" aria-label="Perbesar">+</button><button id="cmu-view-toggle" title="Mode angka saja" aria-label="Mode ringkas">#</button><button id="cmu-maximize" title="Maksimalkan panel" aria-label="Maksimalkan">□</button><button id="cmu-close" aria-label="Minimize" title="Minimalkan panel">−</button></div></div>',
        '<div id="cmu-compact"><span>5j <b id="cmu-mini-session">—%</b><i class="mini-track"><i class="mini-fill" id="cmu-mini-session-fill"></i></i></span><span>7h <b id="cmu-mini-weekly">—%</b><i class="mini-track"><i class="mini-fill" id="cmu-mini-weekly-fill"></i></i></span><span>Est <b id="cmu-mini-estimate">—%</b><i class="mini-track"><i class="mini-fill estimate-mini-fill" id="cmu-mini-estimate-fill"></i></i></span><button id="cmu-compact-expand" title="Buka dashboard lengkap">↗</button></div>',
        '<div class="metric" data-k="session"><div class="line"><span>5 jam</span><span class="pct">Menunggu data</span></div><div class="track"><div class="fill"></div></div><div class="sub">Reset: —</div></div>',
        '<div class="metric" data-k="weekly"><div class="line"><span>Mingguan (7 hari)</span><span class="pct">Menunggu data</span></div><div class="track"><div class="fill"></div></div><div class="sub">Reset: —</div></div>',
        '<div class="metric estimate" data-k="estimate"><div class="line"><span>Total estimasi chat (7 hari)</span><span class="pct" id="cmu-estimate-value">—%</span></div><div class="track"><div class="fill" id="cmu-estimate-fill"></div></div><div class="sub" id="cmu-estimate-sub">Menunggu teks chat yang terlihat</div></div>',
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
      const ESTIMATE_HISTORY_KEY = "cmu_estimate_history_v2";
      const ESTIMATE_WINDOW_5H = 5 * 60 * 60 * 1000;
      const ESTIMATE_WINDOW_7D = 7 * 24 * 60 * 60 * 1000;
    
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
      const estimateEvents = [];
      const estimateTrack = new Map();
      let estimateRoute = location.pathname;
      let estimateBaselinePending = true;
      let estimateRouteChangedAt = 0;
      let estimateMaxRowIndex = -1;
      let estimateMaxDomIndex = -1;
      try {
        const saved = JSON.parse(localStorage.getItem(ESTIMATE_HISTORY_KEY) || "[]");
        if (Array.isArray(saved)) {
          const cutoff = Date.now() - ESTIMATE_WINDOW_7D;
          for (const item of saved) {
            if (item && typeof item.key === "string" && Number(item.at) >= cutoff && Number(item.chars) > 0) {
              estimateEvents.push({key:item.key,at:Number(item.at),chars:Number(item.chars),role:item.role==="assistant"?"assistant":"user"});
            }
          }
        }
      } catch {}
      function saveEstimateHistory() {
        try { localStorage.setItem(ESTIMATE_HISTORY_KEY,JSON.stringify(estimateEvents.slice(-2500))); } catch {}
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
        nodes = nodes.filter(node => !nodes.some(other => other !== node && other.contains(node)));
        return nodes;
      }
      function messageRole(node) {
        return node.matches('[data-testid="assistant-message"],[data-testid="ai-message"],[data-testid="message-assistant"],.font-claude-response,.font-claude-message') ||
          Boolean(node.closest('.font-claude-response,[data-testid="assistant-message"]')) ? "assistant" : "user";
      }
      function messageText(node) {
        const content = node.matches('.standard-markdown,.progressive-markdown,.markdown,.prose')
          ? node
          : node.querySelector('.standard-markdown,.progressive-markdown,.markdown,.prose') || node;
        const copy = content.cloneNode(true);
        try {
          copy.querySelectorAll('button,svg,[aria-hidden="true"],.sr-only,[data-testid*="message-actions"],[data-testid*="copy"]').forEach(el => el.remove());
        } catch {}
        return String(copy.innerText || copy.textContent || "").replace(/\\s+/g," ").trim();
      }
      function estimateHash(value) {
        let hash=0x811c9dc5;
        const source=String(value||"");
        for(let i=0;i<source.length;i++) {
          hash^=source.charCodeAt(i);
          hash=Math.imul(hash,0x01000193);
        }
        return (hash>>>0).toString(16);
      }
      function messageIdentity(node,role,text,conversation) {
        const row = node.closest('[data-testid="transcript-row"][data-index]');
        if (row) {
          const index = row.getAttribute("data-index") || "";
          const branch = row.getAttribute("data-rs-index") || "";
          const value = Number.parseInt(index,10);
          return {key:conversation+"|"+role+"|row:"+index+":"+branch,rowIndex:Number.isFinite(value)?value:null};
        }
        const explicit = node.getAttribute("data-message-id") || node.getAttribute("data-id") || node.id;
        if (explicit) return {key:conversation+"|"+role+"|id:"+explicit,rowIndex:null};
        if (!node.dataset.cmuEstimateId) {
          node.dataset.cmuEstimateId = "m"+Date.now().toString(36)+Math.random().toString(36).slice(2,10);
        }
        return {key:conversation+"|"+role+"|dom:"+node.dataset.cmuEstimateId,rowIndex:null};
      }
      function addEstimateEvent(key,role,chars,at) {
        if (!(chars>0)) return;
        let item = estimateEvents.find(entry => entry.key===key);
        if (!item) {
          item = {key,role,chars:0,at};
          estimateEvents.push(item);
        }
        item.chars += chars;
        if (estimateEvents.length>2500) estimateEvents.splice(0,estimateEvents.length-2500);
      }
      function scanEstimatedUsage() {
        const now = Date.now();
        const route = location.pathname;
        if (route !== estimateRoute) {
          estimateRoute = route;
          estimateTrack.clear();
          estimateBaselinePending = true;
          estimateRouteChangedAt = now;
          estimateMaxRowIndex = -1;
          estimateMaxDomIndex = -1;
          return;
        }
        const nodes = messageRoots();
        if (!nodes.length) return;
        const conversationKey = "c"+estimateHash(route);
        if (estimateBaselinePending) {
          if (estimateRouteChangedAt && now-estimateRouteChangedAt<1400) return;
          nodes.forEach((node,index) => {
            const role = messageRole(node);
            const text = messageText(node);
            if (!text) return;
            const identity = messageIdentity(node,role,text,conversationKey);
            estimateTrack.set(identity.key,{lastChars:text.length,role});
            if (identity.rowIndex!==null) estimateMaxRowIndex=Math.max(estimateMaxRowIndex,identity.rowIndex);
            estimateMaxDomIndex=Math.max(estimateMaxDomIndex,index);
          });
          estimateBaselinePending = false;
          return;
        }
        let changed = false;
        nodes.forEach((node,index) => {
          const role = messageRole(node);
          const text = messageText(node);
          if (!text) return;
          const identity = messageIdentity(node,role,text,route);
          let state = estimateTrack.get(identity.key);
          if (!state) {
            const isNew = identity.rowIndex!==null
              ? identity.rowIndex>estimateMaxRowIndex || (identity.rowIndex===estimateMaxRowIndex && index>estimateMaxDomIndex)
              : index>estimateMaxDomIndex;
            state = {lastChars:text.length,role};
            estimateTrack.set(identity.key,state);
            if (isNew) {
              addEstimateEvent(identity.key,role,text.length,now);
              changed = true;
            }
          } else if (text.length>state.lastChars) {
            const added = text.length-state.lastChars;
            addEstimateEvent(identity.key,role,added,now);
            state.lastChars=text.length;
            changed = true;
          }
          if (identity.rowIndex!==null) estimateMaxRowIndex=Math.max(estimateMaxRowIndex,identity.rowIndex);
          estimateMaxDomIndex=Math.max(estimateMaxDomIndex,index);
        });
        if (estimateTrack.size>3000) {
          const removeCount=estimateTrack.size-2500;
          let removed=0;
          for (const key of estimateTrack.keys()) {
            estimateTrack.delete(key);
            if (++removed>=removeCount) break;
          }
        }
        if (changed) saveEstimateHistory();
        const cutoff = now-ESTIMATE_WINDOW_7D;
        while (estimateEvents.length && estimateEvents[0].at<cutoff) estimateEvents.shift();
      }
      function estimatedTokens(windowMs) {
        const cutoff=Date.now()-windowMs;
        let chars=0,count=0;
        for (const item of estimateEvents) {
          if (item.at>=cutoff) { chars+=item.chars; count++; }
        }
        return {tokens:chars?Math.ceil(chars/4):0,chars,messages:count};
      }
      function isOfficialValueUsable(value) {
        if (!value || !Number.isFinite(Number(value.percentage))) return false;
        const reset=Number(value.resetTime);
        return !(cachedOnly && Number.isFinite(reset) && reset<=Date.now());
      }
      function displayMetricValue(key,value) {
        // 5-hour and 7-day windows are official percentage metrics only.
        // Never substitute an estimated token count for a missing quota value.
        if (isOfficialValueUsable(value)) return Math.round(Number(value.percentage))+"%";
        return "—%";
      }
      function renderOne(key,value) {
        const el = panel.querySelector('[data-k="'+key+'"]');
        if (!el) return;
        if (!isOfficialValueUsable(value)) {
          delete el.dataset.estimated;
          el.querySelector(".pct").textContent="—%";
          el.querySelector(".fill").style.width="0%";
          el.querySelector(".fill").style.background="#343945";
          el.querySelector(".sub").textContent=cachedOnly
            ? "Data persentase tersimpan sudah kedaluwarsa"
            : "Menunggu persentase kuota resmi dari Claude";
          return;
        }
        delete el.dataset.estimated;
        const pct = Math.max(0,Math.min(100,Number(value.percentage)));
        const resetTime = Number(value.resetTime);
        const expired = Number.isFinite(resetTime) && resetTime <= Date.now();
        el.querySelector(".pct").textContent = pct+"%";
        el.querySelector(".fill").style.width = pct+"%";
        el.querySelector(".fill").style.background = pct >= settings.danger ? "#ff6868" : pct >= settings.medium ? "#e9b95b" : "#66c58a";
        el.querySelector(".sub").textContent = cachedOnly
          ? "Data tersimpan · bukan pembacaan live"
          : (expired ? "Periode reset sudah lewat" : "Reset dalam: "+fmt(resetTime));
      }
      function lastVisibleMessageText(roleWanted) {
        const nodes=messageRoots().filter(node=>messageRole(node)===roleWanted);
        if (!nodes.length) return "";
        return messageText(nodes[nodes.length-1]);
      }
      const ESTIMATE_BAR_CAP_TOKENS = 10000;
      function renderEstimate() {
        const total=estimatedTokens(ESTIMATE_WINDOW_7D);
        const chars=total.chars;
        const tokens=total.tokens;
        const percentage=chars?Math.min(100,Math.round(tokens/ESTIMATE_BAR_CAP_TOKENS*100)):0;
        if ($("#cmu-estimate-value")) $("#cmu-estimate-value").textContent=chars?"≈ "+percentage+"%":"—%";
        const fill=$("#cmu-estimate-fill");
        if (fill) {
          fill.style.width=percentage+"%";
          fill.style.background="#e9b95b";
        }
        if ($("#cmu-estimate-sub")) $("#cmu-estimate-sub").textContent=chars
          ? "≈ "+tokens.toLocaleString("id-ID")+" token · "+total.messages+" pesan terpantau · akumulasi 7 hari · bukan kuota resmi"
          : "Menunggu pesan baru untuk mulai menghitung total";
        if ($("#cmu-mini-estimate")) $("#cmu-mini-estimate").textContent=chars?"≈"+percentage+"%":"—%";
        const miniFill=$("#cmu-mini-estimate-fill");
        if (miniFill) miniFill.style.width=percentage+"%";
      }
      function render() {
        renderOne("session",latest.session);
        renderOne("weekly",latest.weekly);
        renderEstimate();
        const miniSession = $("#cmu-mini-session");
        const miniWeekly = $("#cmu-mini-weekly");
        if (miniSession) miniSession.textContent = displayMetricValue("session",latest.session);
        if (miniWeekly) miniWeekly.textContent = displayMetricValue("weekly",latest.weekly);
        const miniSessionFill=$("#cmu-mini-session-fill");
        const miniWeeklyFill=$("#cmu-mini-weekly-fill");
        if (miniSessionFill) miniSessionFill.style.width=isOfficialValueUsable(latest.session)?Math.max(0,Math.min(100,Number(latest.session.percentage)))+"%":"0%";
        if (miniWeeklyFill) miniWeeklyFill.style.width=isOfficialValueUsable(latest.weekly)?Math.max(0,Math.min(100,Number(latest.weekly.percentage)))+"%":"0%";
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
          latest = {
            session: d.limits?.session || latest.session,
            weekly: d.limits?.weekly || latest.weekly
          };
          cachedAt = Date.now();
          cachedOnly = false;
          try { localStorage.setItem(CACHE_KEY,JSON.stringify({limits:latest,savedAt:cachedAt,orgId:d.orgId||null})); } catch {}
          render();
          if (status) status.textContent = (d.dataSource === "usage-api"
            ? "Data resmi dari API /usage diterima"
            : "Data resmi dari balasan Claude diterima")+" · "+new Date().toLocaleTimeString();
          evaluateThresholds(d.orgId || null);
        } else if (d.type==="official-empty") {
          if (status && !latest.session && !latest.weekly) {
            status.textContent = d.plan === "Free"
              ? "Akun Free: API /usage resmi kosong; menunggu metadata dari balasan Claude"
              : "API /usage tidak mengirim persentase kuota";
          }
        } else if (d.type==="official-api-error") {
          if (status && !latest.session && !latest.weekly) status.textContent = "Gagal membaca API resmi /usage";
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
      try { scanEstimatedUsage(); } catch {}
      render();
      renderEvidence();
      setInterval(() => {
        if (document.visibilityState === "visible") {
          try { scanEstimatedUsage(); } catch {}
        }
      },1500);
      setInterval(render,1000);
      window.addEventListener("pagehide",persistPanelState);
      document.addEventListener("visibilitychange",() => {
        if (document.visibilityState === "hidden") persistPanelState();
      });
      window.addEventListener("pageshow",() => render());
      window.__cmuPanel = {render,settings,renderEvidence};
  };
  if (document.documentElement) {
    init();
  } else {
    const observer = new MutationObserver(() => {
      if (!document.documentElement) return;
      observer.disconnect();
      init();
    });
    observer.observe(document, { childList: true });
  }
})();

/* ─── Claude Usage Monitor: page-world limit reader ──────────────────────────
 * Runs in claude.ai's own JavaScript world, and only after the user turns on
 * the on-page bar. When a reply finishes, claude.ai streams the 5-hour and
 * 7-day limit windows with it; on the Free plan that is the ONLY place the
 * limits exist (/usage answers with every field null there). Two transports
 * carry them:
 *   - classic chat: a `message_limit` server-sent event on .../completion;
 *   - unified interface (2026-10): Connect frames on
 *     /claudeai-rpc/...ConversationService/StreamTimeline, first as a binary
 *     body and since 2026-12 base64-encoded, one per server-sent event.
 *
 * Privacy boundary: this file extracts only the limit fields (utilization and
 * reset time of the 5-hour and 7-day windows) and never turns any other byte
 * into text. Event-stream lines are matched on their raw bytes and only the
 * limit event's line is decoded; StreamTimeline frames are matched on the
 * bytes of the "5h"/"7d" labels and walked as numbers and lengths. Gzip
 * frames are expanded under a strict size cap, then checked for quota fields
 * as protobuf bytes; chat text is never decoded or stored. A
 * PerformAction request (a send, but also opening a chat) is noticed by its
 * URL alone; no request body is ever read. It stores nothing and sends nothing else: the figures go to the
 * extension's own bar script on this page (window.postMessage, same origin).
 * Reading stops at 8 MB per response. The one body parsed whole is the small
 * JSON error a send refused at the limit gets instead of a stream (no
 * conversation content).
 *
 * A reply that ends without the limits is reported too, as the bare fact
 * ("stream-miss"): claude.ai changes its format without notice, and on the Free
 * plan the bar would otherwise keep promising figures that can't arrive.
 *
 * Event shapes (not documented APIs):
 *   message_limit.windows = { "5h": {status, resets_at, utilization}, "7d": {...}, ... }
 *     (observed 2026-08) utilization is a 0-1 fraction, resets_at is unix
 *     seconds, and a window that has run out reports status "exceeded_limit"
 *     while utilization can stay < 1.
 *   StreamTimeline (observed 2026-10-14, an alpha API): one protobuf message
 *     per window, holding the label "5h"/"7d", the reset as unix seconds and
 *     the utilization as a double. Field numbers are not relied on, only the
 *     labels and the wire types: an alpha API can renumber at any time.
 *
 * One block comment on purpose: addons-linter reads a file that opens with a
 * long run of // lines as minified code, which holds back AMO auto-approval.
 */

(() => {
  if (window.__claudeUsageMonitorStream) return;
  window.__claudeUsageMonitorStream = true;

  const COMPLETION_PATH = /^\/api\/organizations\/([^/]+)\/chat_conversations\/[^/]+\/(?:retry_)?completion$/;
  // Match the RPC suffix rather than assuming one fixed prefix. Claude has
  // changed the leading path between web builds.
  const TIMELINE_PATH = /ConversationService\/StreamTimeline$/;
  // Sending a message in the unified interface. Only the URL is looked at.
  const ACTION_PATH = /ConversationService\/PerformAction$/;
  // The event arrives near the end of the stream, after the reply. A long reply
  // is still far below this; past it we stop reading rather than buffer forever.
  const MAX_BYTES = 8 * 1024 * 1024;

  // The bookmarklet runs after the page has loaded, unlike a browser
  // extension's document_start script. Keep the normal fetch hook, but also
  // tap Response.body below: that fallback can still see streams when Claude
  // cached its original fetch function before this bookmarklet was activated.
  const scanOnlyResponses = new WeakSet();
  const handledResponses = new WeakSet();
  const tappedResponses = new WeakMap();

  function notify(type, extra = {}) {
    window.postMessage({ source: 'claude-usage-monitor', type, ...extra }, location.origin);
  }

  // Evidence mode stores transport timing only, never prompts or reply content.
  let evidenceSerial = 0;
  let activeEvidence = null;

  function beginEvidence(route, via) {
    const at = Date.now();
    if (activeEvidence && !activeEvidence.endAt) {
      notify('evidence-end', {id:activeEvidence.id,route:activeEvidence.route,at,outcome:'superseded-by-new-request'});
    }
    activeEvidence = {id:++evidenceSerial,route,via:via||'unknown',startAt:at,firstActivityAt:0,lastActivityAt:0,lastNotifyAt:0,activityCount:0,byteCount:0,frameCount:0,quotaAt:0,endAt:0};
    notify('evidence-start',{id:activeEvidence.id,route,via:activeEvidence.via,at});
  }

  function evidenceActivity(route,kind,bytes) {
    const current=activeEvidence;
    if(!current || current.route!==route) return;
    const at=Date.now();
    if(!current.firstActivityAt) current.firstActivityAt=at;
    current.lastActivityAt=at;
    current.activityCount++;
    current.byteCount+=Math.max(0,Number(bytes)||0);
    if(kind==='reply-frame') current.frameCount++;
    if(!current.lastNotifyAt || at-current.lastNotifyAt>=700 || current.activityCount===1) {
      current.lastNotifyAt=at;
      notify('evidence-activity',{id:current.id,route,kind,at,firstActivityAt:current.firstActivityAt,lastActivityAt:current.lastActivityAt,activityCount:current.activityCount,byteCount:current.byteCount,frameCount:current.frameCount,via:current.via});
    }
  }

  function evidenceQuota(route,source) {
    const current=activeEvidence;
    const at=Date.now();
    if(current) current.quotaAt=at;
    notify('evidence-quota',{id:current?current.id:null,route,source,at,startAt:current?current.startAt:0,firstActivityAt:current?current.firstActivityAt:0,lastActivityAt:current?current.lastActivityAt:0,activityCount:current?current.activityCount:0,byteCount:current?current.byteCount:0,frameCount:current?current.frameCount:0,via:current?current.via:'unmatched'});
  }

  function endEvidence(route,outcome) {
    const current=activeEvidence;
    if(!current || current.route!==route) return;
    const at=Date.now();
    current.endAt=at;
    notify('evidence-end',{id:current.id,route:current.route,at,outcome,firstActivityAt:current.firstActivityAt,lastActivityAt:current.lastActivityAt,quotaAt:current.quotaAt,activityCount:current.activityCount,byteCount:current.byteCount,frameCount:current.frameCount,via:current.via});
    activeEvidence=null;
  }

  function beginAction() {
    sentAt = Date.now();
    sawReply = false;
    resetReplyWatch();
    beginEvidence('timeline','PerformAction');
    notify('request-seen', { route: 'action' });
  }

  // Third path: older/mobile web clients may use XMLHttpRequest instead of fetch.
  // Only response streams from Claude's two known chat endpoints are inspected.
  const xhrMeta = new WeakMap();
  try {
    const xhrOpen = XMLHttpRequest.prototype.open;
    const xhrSend = XMLHttpRequest.prototype.send;
    XMLHttpRequest.prototype.open = function (method, url) {
      xhrMeta.set(this, { method: String(method || 'GET').toUpperCase(), url: String(url || '') });
      return xhrOpen.apply(this, arguments);
    };
    XMLHttpRequest.prototype.send = function () {
      const meta = xhrMeta.get(this);
      const kind = meta && classify(meta.url);
      if (kind?.type === 'action') beginAction();
      else if (kind?.type === 'completion') beginEvidence('completion','xhr-send');
      if (kind && kind.type !== 'action') {
        const xhr = this;
        xhr.addEventListener('loadend', () => {
          try {
            const type = xhr.getResponseHeader('content-type') || '';
            let body = null;
            if (xhr.response instanceof ArrayBuffer) body = new Uint8Array(xhr.response);
            else if (ArrayBuffer.isView(xhr.response)) body = new Uint8Array(xhr.response.buffer, xhr.response.byteOffset, xhr.response.byteLength);
            else if (typeof xhr.responseText === 'string') body = xhr.responseText;
            else if (typeof xhr.response === 'string') body = xhr.response;
            else if (xhr.response && typeof xhr.response === 'object') body = JSON.stringify(xhr.response);
            if (body === null) {
              notify('format-miss', { route: kind.type, via: 'xhr', contentType: type || 'unknown' });
              return;
            }
            const inferredType = type || (kind.type === 'timeline' ? 'application/connect+proto' : 'text/event-stream');
            const response = new Response(body, { status: xhr.status || 200, headers: { 'content-type': inferredType } });
            const scan = scannerFor(kind, inferredType);
            notify('request-seen', { route: kind.type, via: 'xhr' });
            if (scan) Promise.resolve(scan(response)).catch(() => notify('read-error', { via: 'xhr' }));
            else notify('format-miss', { route: kind.type, via: 'xhr', contentType: inferredType.split(';')[0] });
          } catch {
            notify('read-error', { via: 'xhr' });
          }
        }, { once: true });
      }
      return xhrSend.apply(this, arguments);
    };
  } catch {
    // If the browser protects XHR's prototype, fetch and Response.body remain active.
  }

  // Resource timing cannot expose response bodies, but it can tell us whether
  // the mobile page is calling a different endpoint that our parser misses.
  try {
    const seenResources = new Set();
    const observer = new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        const kind = classify(entry.name);
        if (!kind || seenResources.has(entry.name)) continue;
        seenResources.add(entry.name);
        notify('resource-seen', { route: kind.type, via: 'performance' });
      }
    });
    observer.observe({ type: 'resource', buffered: false });
  } catch {
    // Resource Timing is diagnostic only, never required for reading limits.
  }

  function scanResponse(response, kind) {
    if (!response || handledResponses.has(response)) return;
    handledResponses.add(response);
    if (kind.type === 'action') {
      beginAction();
      return;
    }
    if (kind.type === 'completion' && (!activeEvidence || activeEvidence.route !== 'completion')) beginEvidence('completion','response-hook');
    notify('request-seen', { route: kind.type });
    try {
      const type = response.headers.get('content-type') || '';
      const scan = scannerFor(kind, type);
      if (scan) {
        scanOnlyResponses.add(response);
        Promise.resolve(scan(response)).catch(() => notify('read-error'));
      } else if (response.ok && type && !type.includes('application/json')) {
        postMiss(kind.orgId);
        notify('format-miss', { route: kind.type, contentType: type.split(';')[0] });
      }
    } catch {
      notify('read-error');
    }
  }

  // First choice: intercept fetch calls made after this bookmarklet starts.
  const previousFetch = window.fetch;
  const wrappedFetch = function (input, init) {
    const kind = classify(input);
    if (kind?.type === 'action') beginAction();
    else if (kind?.type === 'completion') beginEvidence('completion','fetch');
    const pending = previousFetch.apply(this, arguments);
    if (!kind) return pending;
    if (kind.type === 'action') return pending;
    return pending.then((response) => {
      // A clone is read in the background; Claude receives the untouched body.
      try {
        const clone = response.clone();
        scanOnlyResponses.add(clone);
        scanResponse(clone, kind);
        handledResponses.add(response);
      } catch { /* clone failed; the Response.body fallback may still work */ }
      return response;
    });
  };
  window.fetch = wrappedFetch;

  // Fallback for fetch references cached by Claude before the bookmarklet ran.
  // Response.body is a live prototype getter, so we can tee the stream when
  // Claude accesses it: one branch goes to Claude, the other to this reader.
  try {
    const bodyDescriptor = Object.getOwnPropertyDescriptor(Response.prototype, 'body');
    if (bodyDescriptor && bodyDescriptor.get && bodyDescriptor.configurable) {
      Object.defineProperty(Response.prototype, 'body', {
        configurable: true,
        enumerable: bodyDescriptor.enumerable,
        get: function () {
          if (scanOnlyResponses.has(this) || handledResponses.has(this)) {
            return bodyDescriptor.get.call(this);
          }
          if (tappedResponses.has(this)) return tappedResponses.get(this);
          const body = bodyDescriptor.get.call(this);
          if (!body) return body;
          const kind = classify(this.url);
          if (!kind) return body;
          if (kind.type === 'action') {
            beginAction();
            handledResponses.add(this);
            return body;
          }
          if (kind.type === 'completion' && (!activeEvidence || activeEvidence.route !== 'completion')) beginEvidence('completion','response-body-hook');
          const type = this.headers.get('content-type') || '';
          const scan = scannerFor(kind, type);
          if (!scan) {
            handledResponses.add(this);
            if (this.ok && type && !type.includes('application/json')) {
              postMiss(kind.orgId);
              notify('format-miss', { route: kind.type, contentType: type.split(';')[0] });
            }
            return body;
          }
          try {
            const branches = body.tee();
            tappedResponses.set(this, branches[0]);
            handledResponses.add(this);
            const monitorCopy = new Response(branches[1], {
              status: this.status,
              statusText: this.statusText,
              headers: this.headers,
            });
            scanOnlyResponses.add(monitorCopy);
            notify('request-seen', { route: kind.type });
            Promise.resolve(scan(monitorCopy)).catch(() => notify('read-error'));
            return branches[0];
          } catch {
            return body;
          }
        },
      });
    }
  } catch {
    // Some browsers may not allow changing the native Response.body getter.
  }

  notify('monitor-ready', {
    fetchHook: window.fetch === wrappedFetch,
    responseBodyHook: Boolean(Object.getOwnPropertyDescriptor(Response.prototype, 'body')?.get),
    xhrHook: typeof XMLHttpRequest !== 'undefined' && Boolean(xhrMeta),
  });

  function classify(input) {
    try {
      const raw = typeof input === 'string' ? input : (input && input.url) || String(input);
      const url = new URL(raw, location.href);
      if (url.origin !== location.origin) return null;
      const completion = COMPLETION_PATH.exec(url.pathname);
      if (completion) return { type: 'completion', orgId: completion[1] };
      if (TIMELINE_PATH.test(url.pathname)) return { type: 'timeline' };
      if (ACTION_PATH.test(url.pathname)) return { type: 'action' };
    } catch { /* unparsable URL: not ours */ }
    return null;
  }

  function scannerFor(kind, type) {
    if (kind.type === 'timeline') {
      if (type.includes('application/connect+proto')) return (response) => scanTimeline(response.body);
      if (type.includes('text/event-stream')) return (response) => scanTimelineEvents(response.body);
      return null;
    }
    if (type.includes('text/event-stream')) return (response) => scanEventStream(response.body, kind.orgId);
    // A send refused at the limit answers with JSON instead of a stream, and
    // still carries the same payload a level or two down.
    if (type.includes('application/json')) {
      return async (response) => {
        const data = await response.json();
        let found = findMessageLimit(data, 0);
        // A limit refusal may nest the same message_limit object as JSON text
        // inside error.message rather than as a normal object.
        if (!found && typeof data?.error?.message === 'string') {
          try { found = findMessageLimit(JSON.parse(data.error.message), 0); } catch {}
        }
        if (found) reportMessageLimit(found, kind.orgId);
      };
    }
    return null;
  }

  function post(limits, orgId, eventKey, reply, dataSource) {
    if (!limits.session && !limits.weekly) return false;
    window.postMessage({
      source: 'claude-usage-monitor',
      type: 'stream-limits',
      limits, orgId, eventKey, reply,
      dataSource: dataSource || 'reply-stream'
    }, location.origin);
    return true;
  }

  function apiWindow(bucket) {
    if (!bucket || typeof bucket !== 'object') return null;
    const rawPct = bucket.utilization ?? bucket.percent;
    if (rawPct === null || rawPct === undefined || rawPct === '') return null;
    const percentage = Number(rawPct);
    const rawReset = bucket.resets_at;
    const resetTime = typeof rawReset === 'number'
      ? (rawReset > 1e12 ? rawReset : rawReset * 1000)
      : Date.parse(rawReset || '');
    if (!Number.isFinite(percentage) || percentage < 0 ||
        !Number.isFinite(resetTime) || resetTime <= 0) return null;
    return { percentage: Math.min(100, percentage), resetTime };
  }

  let officialUsagePlan = 'unknown';

  async function refreshOfficialUsageApi() {
    try {
      const options = {
        method: 'GET',
        credentials: 'include',
        cache: 'no-store',
        headers: { Accept: 'application/json, text/plain, */*' }
      };
      const orgResponse = await previousFetch.call(window, '/api/organizations', options);
      if (!orgResponse.ok) throw new Error('organizations-http');
      const orgPayload = await orgResponse.json();
      const orgs = Array.isArray(orgPayload) ? orgPayload
        : Array.isArray(orgPayload?.organizations) ? orgPayload.organizations : [];
      const chatOrgs = orgs.filter(org =>
        org && Array.isArray(org.capabilities) && org.capabilities.includes('chat'));
      const org = chatOrgs[0] || orgs[0];
      const orgId = org && (org.uuid || org.organization_uuid || org.id);
      if (!orgId) throw new Error('organization-not-found');

      const tier = String(org.rate_limit_tier || '').toLowerCase();
      const capabilities = Array.isArray(org.capabilities) ? org.capabilities : [];
      if (capabilities.includes('claude_pro') || tier.includes('pro')) officialUsagePlan = 'Pro';
      else if (capabilities.includes('claude_max') || tier.includes('max')) officialUsagePlan = 'Max';
      else if (tier.includes('team')) officialUsagePlan = 'Team';
      else if (tier.includes('enterprise') || org.raven_type) officialUsagePlan = 'Team';
      else if (tier.includes('free') || tier === 'default' || tier === 'default_claude_ai') officialUsagePlan = 'Free';
      else officialUsagePlan = 'unknown';

      const usageResponse = await previousFetch.call(
        window,
        '/api/organizations/' + encodeURIComponent(String(orgId)) + '/usage',
        options
      );
      if (!usageResponse.ok) throw new Error('usage-http');
      const usage = await usageResponse.json();
      const limits = Array.isArray(usage?.limits) ? usage.limits : [];
      const sessionScoped = limits.find(item => item?.kind === 'session');
      const weeklyScoped = limits.find(item => item?.kind === 'weekly_all');
      const session = apiWindow(sessionScoped) || apiWindow(usage?.five_hour);
      const weekly = apiWindow(weeklyScoped) || apiWindow(usage?.seven_day);

      if (!session && !weekly) {
        notify('official-empty', { plan: officialUsagePlan, source: 'usage-api' });
        return officialUsagePlan;
      }
      post({ session, weekly }, String(orgId), null, false, 'usage-api');
      return officialUsagePlan;
    } catch {
      notify('official-api-error');
      return 'unknown';
    }
  }

  function postMiss(orgId) {
    window.postMessage({ source: 'claude-usage-monitor', type: 'stream-miss', orgId: orgId || null }, location.origin);
  }

  // ── Classic chat: server-sent events ──────────────────────────────────────
  const DATA_PREFIX = ascii('data:');
  const EVENT_MARK = ascii('"message_limit"');
  // The limit event is a line of a few hundred bytes; a longer line is skipped
  // without being kept.
  const MAX_LINE = 64 * 1024;

  async function scanEventStream(body, orgId) {
    if (!body) return;
    if (!activeEvidence || activeEvidence.route !== 'completion') beginEvidence('completion','stream-body');
    const reader = body.getReader();
    let carry = null;
    let skipping = false;
    let bytes = 0;
    let reported = false;
    let outcome = 'stream-ended';
    try {
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        evidenceActivity('completion','sse-chunk',value.byteLength);
        bytes += value.byteLength;
        let start = 0;
        for (let nl = value.indexOf(0x0A); nl !== -1; nl = value.indexOf(0x0A, start)) {
          if (!skipping && checkLine(carry ? concat(carry, value.subarray(start, nl)) : value.subarray(start, nl), orgId)) reported = true;
          carry = null;
          skipping = false;
          start = nl + 1;
        }
        if (!skipping && start < value.length) {
          carry = carry ? concat(carry, value.subarray(start)) : value.slice(start);
          if (carry.length > MAX_LINE) { carry = null; skipping = true; }
        }
        if (bytes > MAX_BYTES) {
          outcome = 'reader-size-cap';
          reader.cancel().catch(() => {});
          break;
        }
      }
    } catch (error) {
      outcome = 'stream-read-error-or-cancelled';
      throw error;
    } finally {
      endEvidence('completion',outcome);
    }
    if (!reported) postMiss(orgId);
  }

  // Only a `data:` line carrying the event name is decoded; every other line is
  // dropped as bytes. True when it carried limits.
  function checkLine(line, orgId) {
    if (!startsWith(line, DATA_PREFIX) || indexOfBytes(line, EVENT_MARK) === -1) return false;
    try {
      const event = JSON.parse(new TextDecoder().decode(line.subarray(DATA_PREFIX.length)));
      if (event && event.type === 'message_limit') return reportMessageLimit(event.message_limit, orgId);
    } catch { /* malformed record: ignore */ }
    return false;
  }

  function findMessageLimit(node, depth) {
    if (!node || typeof node !== 'object' || depth > 4) return null;
    if (node.message_limit && typeof node.message_limit === 'object') return node.message_limit;
    if (node.windows && typeof node.windows === 'object') return node;
    for (const key of Object.keys(node)) {
      const found = findMessageLimit(node[key], depth + 1);
      if (found) return found;
    }
    return null;
  }

  function toWindow(win) {
    if (!win || typeof win !== 'object') return null;
    const utilization = Number(win.utilization);
    const resetsAt = Number(win.resets_at);
    if (!Number.isFinite(utilization) || !Number.isFinite(resetsAt) || resetsAt <= 0) return null;
    return {
      percentage: usedUp(utilization, win.status === 'exceeded_limit') ? 100 : Math.min(99, Math.round(utilization * 100)),
      resetTime: resetsAt * 1000,
      utilization,
    };
  }

  // 100 means "used up" to every reader (the bar, the popup, the badge), so a
  // window that still takes messages tops out at 99 even when 99.6% rounds up.
  function usedUp(utilization, exceeded) {
    return exceeded || utilization >= 1;
  }

  // Every completion is a sent message, so `reply` is always true here; the org
  // comes from the request path and lets the background drop another org's.
  function reportMessageLimit(messageLimit, orgId) {
    const windows = messageLimit && messageLimit.windows;
    if (!windows) return false;
    const accepted = post({ session: toWindow(windows['5h']), weekly: toWindow(windows['7d']) }, orgId || null, null, true);
    if (accepted) evidenceQuota('completion','message_limit');
    return accepted;
  }

  // ── Unified interface: StreamTimeline (Connect + protobuf) ─────────────────
  // Connect streaming frames: 1 flag byte, a 4-byte big-endian length, then the
  // payload. Flag 0x01 is gzip, 0x02 is the end-of-stream JSON (never read).
  // Reply and quota events can both arrive in gzip frames. Compressed payloads
  // are expanded with a strict size cap and checked only for protobuf quota fields.
  const FRAME_HEADER = 5;
  const MAX_FRAME = 4 * 1024 * 1024;
  const MAX_DECOMPRESSED_FRAME = 8 * 1024 * 1024;
  const MAX_DEPTH = 8;
  const RESET_AHEAD_S = 8 * 24 * 60 * 60;
  const RECENT_KEYS = 32;
  // A send whose limits never came (stopped, failed) stops counting after this.
  const REPLY_WINDOW_MS = 10 * 60 * 1000;

  // A limits event counts as a message (`reply`) only when an action from this
  // page came first and reply frames followed it: reopened streams replay the
  // timeline, reply frames and limits included, with nothing sent. Opening a
  // chat is an action too and its snapshot comes in gzip frames, but its
  // stream carries no limits event (observed 2026-10-24), so it never counts.
  // Page-wide on purpose: the stream reopens often, and the limits can arrive
  // on a different stream than the reply did.
  let sentAt = 0;
  let sawReply = false;
  // Events already reported from this page; a reopened stream replays them.
  // The frame holds the event's id, so two events with the same figures still
  // get different keys.
  const recentKeys = [];

  // A reply whose limits never came. Opening a chat also brings compressed
  // frames, but in one burst: only frames that keep coming for a few seconds
  // are a reply being written. The limits may come late or on another stream,
  // so the miss waits for a quiet spell.
  const REPLY_GAP_MS = 2 * 1000;
  const REPLY_SPAN_MS = 3 * 1000;
  const MISS_QUIET_MS = 30 * 1000;
  let runStart = 0;   // first frame of the current run of close frames
  let lastFrame = 0;
  let missTimer = null;

  function resetReplyWatch() {
    clearTimeout(missTimer);
    missTimer = null;
    runStart = 0;
    lastFrame = 0;
  }

  function noteReplyFrame() {
    sawReply = true;
    evidenceActivity('timeline','reply-frame',0);
    const now = Date.now();
    if (!sentAt || now - sentAt > REPLY_WINDOW_MS) return;
    if (!runStart || now - lastFrame > REPLY_GAP_MS) runStart = now;
    lastFrame = now;
    if (missTimer === null && now - runStart < REPLY_SPAN_MS) return;
    clearTimeout(missTimer);
    missTimer = setTimeout(() => {
      resetReplyWatch();
      sentAt = 0;
      postMiss(null);
    }, MISS_QUIET_MS);
  }

  // A quota event can itself be inside a gzip-compressed Connect frame.
  // Decompress only the frame bytes, cap the expanded size, then pass the bytes
  // to the protobuf reader. No prompt or reply text is decoded or stored.
  async function readCompressedFrame(payload) {
    if (typeof DecompressionStream !== 'function' || typeof Blob === 'undefined') {
      if (!gzipUnsupportedNotified) {
        gzipUnsupportedNotified = true;
        notify('format-miss', { route:'timeline', via:'gzip-decompression-unsupported' });
      }
      return;
    }
    let reader = null;
    try {
      const stream = new Blob([payload]).stream().pipeThrough(new DecompressionStream('gzip'));
      reader = stream.getReader();
      const chunks = [];
      let total = 0;
      for (;;) {
        const {done,value} = await reader.read();
        if (done) break;
        total += value.byteLength;
        if (total > MAX_DECOMPRESSED_FRAME) {
          await reader.cancel().catch(() => {});
          notify('format-miss', { route:'timeline', via:'gzip-frame-size-cap' });
          return;
        }
        chunks.push(value);
      }
      const expanded = new Uint8Array(total);
      let offset = 0;
      for (const chunk of chunks) {
        expanded.set(chunk,offset);
        offset += chunk.byteLength;
      }
      readFrame(expanded);
    } catch {
      try { await reader?.cancel(); } catch {}
      notify('read-error', { via:'timeline-gzip' });
    }
  }

  let gzipUnsupportedNotified = false;

  async function scanTimeline(body) {
    if (!body) return;
    const reader = body.getReader();
    const queue = byteQueue();
    let frame = null;
    let skip = 0;
    let bytes = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) {
        endEvidence('timeline','stream-ended');
        return;
      }
      bytes += value.byteLength;
      if (bytes > MAX_BYTES) { reader.cancel().catch(() => {}); return; }
      queue.push(value);
      for (;;) {
        if (skip) {
          skip -= queue.drop(skip);
          if (skip) break;
        }
        if (!frame) {
          if (queue.size < FRAME_HEADER) break;
          const head = queue.take(FRAME_HEADER);
          const flags = head[0];
          const length = head[1] * 0x1000000 + (head[2] << 16) + (head[3] << 8) + head[4];
          if (length > MAX_FRAME) { reader.cancel().catch(() => {}); return; }
          if (flags & 0x02) { skip = length; continue; }
          if (flags & 0x01) {
            noteReplyFrame();
            frame = { length, compressed:true };
          } else if (flags === 0x00) {
            frame = { length, compressed:false };
          } else {
            skip = length;
            continue;
          }
        }
        if (queue.size < frame.length) break;
        const current = frame;
        const payload = queue.take(current.length);
        frame = null;
        if (current.compressed) await readCompressedFrame(payload);
        else readFrame(payload);
      }
    }
  }

  // Some Claude builds expose the same Connect frames as base64 SSE data lines.
  async function scanTimelineEvents(body) {
    if (!body) return;
    const reader = body.getReader();
    let carry = null;
    let skipping = false;
    let bytes = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) {
        endEvidence('timeline','stream-ended');
        return;
      }
      bytes += value.byteLength;
      if (bytes > MAX_BYTES) { reader.cancel().catch(() => {}); return; }
      let start = 0;
      for (let nl = value.indexOf(0x0A); nl !== -1; nl = value.indexOf(0x0A, start)) {
        if (!skipping) await timelineEvent(carry ? concat(carry, value.subarray(start, nl)) : value.subarray(start, nl));
        carry = null;
        skipping = false;
        start = nl + 1;
      }
      if (!skipping && start < value.length) {
        carry = carry ? concat(carry, value.subarray(start)) : value.slice(start);
        if (carry.length > MAX_LINE) {
          const head = eventHeader(carry);
          if (head && (head.flags & 0x01) && !(head.flags & 0x02)) noteReplyFrame();
          carry = null;
          skipping = true;
        }
      }
    }
  }

  async function timelineEvent(line) {
    const head = eventHeader(line);
    if (!head) return;
    const end = line[line.length - 1] === 0x0D ? line.length - 1 : line.length;
    const frames = fromBase64(line, head.at, end);
    if (!frames) return;
    for (let pos = 0; pos + FRAME_HEADER <= frames.length;) {
      const flags = frames[pos];
      const next = pos + FRAME_HEADER + frameLength(frames, pos);
      if (next > frames.length) return;
      const payload = frames.subarray(pos + FRAME_HEADER, next);
      if (flags & 0x02) {
        // End-of-stream trailer.
      } else if (flags & 0x01) {
        noteReplyFrame();
        await readCompressedFrame(payload);
      } else if (flags === 0x00) {
        readFrame(payload);
      }
      pos = next;
    }
  }

  function eventHeader(line) {
    if (!startsWith(line, DATA_PREFIX)) return null;
    const at = line[DATA_PREFIX.length] === 0x20 ? DATA_PREFIX.length + 1 : DATA_PREFIX.length;
    const head = line.length >= at + 8 ? fromBase64(line, at, at + 8) : null;
    if (!head || head.length < FRAME_HEADER) return null;
    return { flags:head[0], at };
  }

  function frameLength(bytes, pos) {
    return bytes[pos + 1] * 0x1000000 + (bytes[pos + 2] << 16) + (bytes[pos + 3] << 8) + bytes[pos + 4];
  }

  function readFrame(payload) {
    if (!payload) return;
    // Prefer Claude's observed StreamTimeline protobuf schema: response.event=1,
    // event.message_limit=4, message_limit.windows=13. This is stricter than
    // guessing which nested double/time fields happen to resemble quota values.
    let limits = readTimelineLimit(payload);
    // Keep the previous schema-tolerant reader as a fallback for older variants.
    if (!limits && (hasLabel(payload, 0x35, 0x68) || hasLabel(payload, 0x37, 0x64))) {
      const found = {};
      findWindows(payload, 0, payload.length, 0, found);
      const rated = (w) => Boolean(w && w.utilization !== null);
      if (rated(found.session) || rated(found.weekly)) {
        limits = { session: toLimit(found.session), weekly: toLimit(found.weekly) };
      }
    }
    if (!limits || (!limits.session && !limits.weekly)) return;
    resetReplyWatch();
    const eventKey = fnv1a(payload);
    if (recentKeys.includes(eventKey)) { sawReply = false; return; }
    recentKeys.push(eventKey);
    if (recentKeys.length > RECENT_KEYS) recentKeys.shift();
    const reply = sawReply && sentAt > 0 && Date.now() - sentAt < REPLY_WINDOW_MS;
    sawReply = false;
    if (reply) sentAt = 0;
    const accepted = post(limits, null, eventKey, reply);
    if (accepted && reply) evidenceQuota('timeline','StreamTimeline message_limit frame');
  }

  const timelineUtf8 = new TextDecoder();

  function readTimelineLimit(payload) {
    try {
      const outer = protoFields(payload);
      const eventBytes = outer[1]?.[0];
      if (!(eventBytes instanceof Uint8Array)) return null;
      const event = protoFields(eventBytes);
      const limitBytes = event[4]?.[0];
      if (!(limitBytes instanceof Uint8Array)) return null;
      const windows = {};
      const entries = protoFields(limitBytes)[13] || [];
      for (const entryBytes of entries) {
        if (!(entryBytes instanceof Uint8Array)) continue;
        const entry = protoFields(entryBytes);
        const keyBytes = entry[1]?.[0];
        const windowBytes = entry[2]?.[0];
        if (!(keyBytes instanceof Uint8Array) || !(windowBytes instanceof Uint8Array)) continue;
        const key = timelineUtf8.decode(keyBytes);
        if (key !== '5h' && key !== '7d') continue;
        const window = protoFields(windowBytes);
        const resetBytes = window[2]?.[0];
        const reset = resetBytes instanceof Uint8Array ? protoFields(resetBytes)[1]?.[0] : null;
        const rawUtilization = window[3]?.[0];
        if (typeof reset !== 'number' || !Number.isFinite(reset)) continue;
        const utilization = typeof rawUtilization === 'number' && Number.isFinite(rawUtilization)
          ? rawUtilization
          : 0;
        windows[key] = {
          status: window[1]?.[0] === 3 ? 'exceeded_limit' : 'within_limit',
          resets_at: reset,
          utilization,
        };
      }
      if (!windows['5h'] && !windows['7d']) return null;
      return {
        session: toWindow(windows['5h']),
        weekly: toWindow(windows['7d']),
      };
    } catch {
      return null;
    }
  }

  // Decode one protobuf message level. Field numbers are used only for the
  // known StreamTimeline envelope documented by the public reference project.
  function protoFields(bytes) {
    const out = {};
    let pos = 0;
    const readVarint = () => {
      let value = 0;
      for (let shift = 0; ; shift += 7) {
        if (pos >= bytes.length || shift > 63) throw new Error('bad varint');
        const byte = bytes[pos++];
        value += (byte & 0x7f) * 2 ** shift;
        if (byte < 0x80) return value;
      }
    };
    while (pos < bytes.length) {
      const tag = readVarint();
      const wire = tag % 8;
      let value;
      if (wire === 0) {
        value = readVarint();
      } else if (wire === 1) {
        if (pos + 8 > bytes.length) throw new Error('truncated fixed64');
        value = new DataView(bytes.buffer, bytes.byteOffset + pos, 8).getFloat64(0, true);
        pos += 8;
      } else if (wire === 2) {
        const length = readVarint();
        if (length < 0 || pos + length > bytes.length) throw new Error('truncated bytes');
        value = bytes.subarray(pos, pos + length);
        pos += length;
      } else if (wire === 5) {
        if (pos + 4 > bytes.length) throw new Error('truncated fixed32');
        pos += 4;
        continue;
      } else {
        throw new Error('bad wire type');
      }
      const fieldNumber = Math.floor(tag / 8);
      (out[fieldNumber] ||= []).push(value);
    }
    return out;
  }

  // proto3 leaves a 0.0 double out of the frame: a window with its reset but
  // no utilization is at 0% when the other window in the frame was read whole
  // (readFrame checks that), e.g. a weekly window that has just reset.
  function toLimit(win) {
    if (!win) return null;
    const utilization = win.utilization ?? 0;
    return {
      percentage: usedUp(utilization, false) ? 100 : Math.min(99, Math.round(utilization * 100)),
      resetTime: win.resetsAt * 1000,
      utilization,
    };
  }

  // A window is a message that directly holds a 2-byte field "5h" or "7d".
  function findWindows(bytes, start, end, depth, found) {
    const list = fields(bytes, start, end);
    if (!list) return;
    const label = list.find((f) => f.wire === 2 && f.end - f.start === 2 && labelAt(bytes, f.start));
    if (label) {
      const key = labelAt(bytes, label.start);
      if (!found[key]) found[key] = windowFrom(bytes, list.filter((f) => f !== label), depth);
      return;
    }
    if (depth >= MAX_DEPTH) return;
    for (const f of list) {
      if (f.wire === 2 && f.end > f.start) findWindows(bytes, f.start, f.end, depth + 1, found);
    }
  }

  function labelAt(bytes, i) {
    if (bytes[i] === 0x35 && bytes[i + 1] === 0x68) return 'session';
    if (bytes[i] === 0x37 && bytes[i + 1] === 0x64) return 'weekly';
    return null;
  }

  // Inside the window (outside its label): the utilization is the first double
  // in 0..1.5, the reset the first integer that reads as a unix time from an
  // hour ago to 8 days ahead. Without a reset there is no window; a missing
  // utilization stays null here (see toLimit).
  function windowFrom(bytes, list, depth) {
    const nowS = Date.now() / 1000;
    const hit = { utilization: null, resetsAt: null };
    collect(bytes, list, depth, hit, nowS);
    return hit.resetsAt === null ? null : hit;
  }

  function collect(bytes, list, depth, hit, nowS) {
    for (const f of list) {
      if (hit.utilization !== null && hit.resetsAt !== null) return;
      if (f.wire === 1 && hit.utilization === null) {
        const value = new DataView(bytes.buffer, bytes.byteOffset + f.start, 8).getFloat64(0, true);
        if (Number.isFinite(value) && value >= 0 && value <= 1.5) hit.utilization = value;
      } else if (f.wire === 0 && hit.resetsAt === null) {
        if (f.value > nowS - 3600 && f.value < nowS + RESET_AHEAD_S) hit.resetsAt = f.value;
      } else if (f.wire === 2 && depth < MAX_DEPTH) {
        const sub = fields(bytes, f.start, f.end);
        if (sub) collect(bytes, sub, depth + 1, hit, nowS);
      }
    }
  }

  // Schema-free protobuf: splits bytes[start, end) into fields, or returns null
  // when they don't parse cleanly as a message (they are then opaque bytes).
  // Field values are kept as offsets; nothing is decoded here.
  function fields(bytes, start, end) {
    const list = [];
    let pos = start;
    while (pos < end) {
      const tag = varint(bytes, pos, end);
      if (!tag || tag.value < 8) return null;
      pos = tag.next;
      const wire = tag.value % 8;
      if (wire === 0) {
        const v = varint(bytes, pos, end);
        if (!v) return null;
        list.push({ wire, value: v.value });
        pos = v.next;
      } else if (wire === 1 || wire === 5) {
        const size = wire === 1 ? 8 : 4;
        if (pos + size > end) return null;
        list.push({ wire, start: pos, end: pos + size });
        pos += size;
      } else if (wire === 2) {
        const len = varint(bytes, pos, end);
        if (!len || len.next + len.value > end) return null;
        list.push({ wire, start: len.next, end: len.next + len.value });
        pos = len.next + len.value;
      } else {
        return null;
      }
    }
    return list;
  }

  function varint(bytes, pos, end) {
    let value = 0;
    for (let i = 0, scale = 1; i < 10 && pos < end; i++, scale *= 128) {
      const b = bytes[pos++];
      value += (b & 0x7f) * scale;
      if (b < 0x80) return { value, next: pos };
    }
    return null;
  }

  // Chunks of a response, consumed a frame at a time without joining them all.
  function byteQueue() {
    const chunks = [];
    let size = 0;
    return {
      get size() { return size; },
      push(chunk) {
        if (!chunk.byteLength) return;
        chunks.push(chunk);
        size += chunk.byteLength;
      },
      // Removes up to n bytes and returns how many it removed.
      drop(n) {
        const count = Math.min(n, size);
        let left = count;
        while (left) {
          const head = chunks[0];
          if (head.byteLength <= left) { chunks.shift(); left -= head.byteLength; }
          else { chunks[0] = head.subarray(left); left = 0; }
        }
        size -= count;
        return count;
      },
      // Removes exactly n bytes (n <= size) and returns them in one array.
      take(n) {
        const out = new Uint8Array(n);
        let offset = 0;
        while (offset < n) {
          const head = chunks[0];
          const k = Math.min(head.byteLength, n - offset);
          out.set(head.subarray(0, k), offset);
          offset += k;
          if (k === head.byteLength) chunks.shift();
          else chunks[0] = head.subarray(k);
        }
        size -= n;
        return out;
      },
    };
  }

  // ── Byte helpers ───────────────────────────────────────────────────────────
  function ascii(text) {
    return Uint8Array.from(text, (c) => c.charCodeAt(0));
  }

  function concat(a, b) {
    const out = new Uint8Array(a.byteLength + b.byteLength);
    out.set(a);
    out.set(b, a.byteLength);
    return out;
  }

  function startsWith(bytes, prefix) {
    if (bytes.byteLength < prefix.byteLength) return false;
    for (let i = 0; i < prefix.byteLength; i++) if (bytes[i] !== prefix[i]) return false;
    return true;
  }

  function indexOfBytes(bytes, needle) {
    for (let i = bytes.indexOf(needle[0]); i !== -1 && i + needle.byteLength <= bytes.byteLength; i = bytes.indexOf(needle[0], i + 1)) {
      let j = 1;
      while (j < needle.byteLength && bytes[i + j] === needle[j]) j++;
      if (j === needle.byteLength) return i;
    }
    return -1;
  }

  // Base64 (standard or URL-safe, padding optional) from bytes[start, end) to
  // bytes, without going through a string. Null on any other character.
  const B64 = new Int8Array(128).fill(-1);
  'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'.split('').forEach((c, i) => { B64[c.charCodeAt(0)] = i; });
  B64[0x2D] = 62;  // -
  B64[0x5F] = 63;  // _

  function fromBase64(bytes, start, end) {
    const out = new Uint8Array(Math.floor((end - start) * 3 / 4));
    let acc = 0;
    let bits = 0;
    let n = 0;
    for (let i = start; i < end; i++) {
      const c = bytes[i];
      if (c === 0x3D) break;  // =
      const v = c < 128 ? B64[c] : -1;
      if (v < 0) return null;
      acc = ((acc << 6) | v) & 0xFFFFFF;
      bits += 6;
      if (bits >= 8) {
        bits -= 8;
        out[n++] = (acc >> bits) & 0xFF;
      }
    }
    return out.subarray(0, n);
  }

  function hasLabel(bytes, a, b) {
    for (let i = bytes.indexOf(0x02); i !== -1 && i + 2 < bytes.byteLength; i = bytes.indexOf(0x02, i + 1)) {
      if (bytes[i + 1] === a && bytes[i + 2] === b) return true;
    }
    return false;
  }

  // FNV-1a, 32 bits: a short key that tells events apart, never sent anywhere
  // beyond the extension.
  function fnv1a(bytes) {
    let hash = 0x811c9dc5;
    for (let i = 0; i < bytes.byteLength; i++) {
      hash ^= bytes[i];
      hash = Math.imul(hash, 0x01000193);
    }
    return (hash >>> 0).toString(16).padStart(8, '0');
  }

  // Try the official usage endpoint once at startup. Paid plans also get a
  // low-frequency refresh; Free accounts receive empty buckets here and rely
  // on the official metadata attached to each reply.
  refreshOfficialUsageApi().then(plan => {
    if (plan !== 'Free') {
      setInterval(() => {
        if (document.visibilityState === 'visible') refreshOfficialUsageApi();
      }, 180000);
    }
  });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && officialUsagePlan !== 'Free') {
      refreshOfficialUsageApi();
    }
  });
})();