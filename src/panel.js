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
