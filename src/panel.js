(() => {
  const ID = "cmu-monitor-panel";
  document.getElementById(ID)?.remove();
  const styleId = "cmu-monitor-style";
  document.getElementById(styleId)?.remove();
  const style = document.createElement("style");
  style.id = styleId;
  style.textContent = `
    #cmu-monitor-panel{position:fixed;z-index:2147483647;right:12px;bottom:18px;width:260px;background:#17191f;color:#f5f5f5;border:1px solid #454955;border-radius:13px;box-shadow:0 8px 30px #0008;font:13px/1.4 Arial,sans-serif;padding:12px;box-sizing:border-box}
    #cmu-monitor-panel *{box-sizing:border-box}
    #cmu-monitor-panel .top{display:flex;align-items:center;justify-content:space-between;gap:8px;cursor:move;font-weight:700;font-size:14px}
    #cmu-monitor-panel button{background:#303541;color:#fff;border:0;border-radius:7px;padding:5px 8px;font-size:12px}
    #cmu-monitor-panel .metric{margin-top:12px}
    #cmu-monitor-panel .line{display:flex;justify-content:space-between;gap:8px;margin-bottom:5px}
    #cmu-monitor-panel .pct{font-weight:700;font-variant-numeric:tabular-nums}
    #cmu-monitor-panel .track{height:7px;background:#343945;border-radius:9px;overflow:hidden}
    #cmu-monitor-panel .fill{height:100%;width:0;background:#66c58a;border-radius:9px;transition:width .2s}
    #cmu-monitor-panel .sub{color:#aeb4c0;font-size:11px;margin-top:5px}
    #cmu-monitor-panel .foot{display:flex;justify-content:space-between;align-items:center;margin-top:12px;color:#aeb4c0;font-size:10px}
  `;
  document.documentElement.appendChild(style);
  const panel = document.createElement("section");
  panel.id = ID;
  panel.innerHTML = `
    <div class="top"><span>Claude Usage</span><button id="cmu-close" aria-label="Close">×</button></div>
    <div class="metric" data-k="session"><div class="line"><span>5 jam</span><span class="pct">Menunggu data</span></div><div class="track"><div class="fill"></div></div><div class="sub">Reset: —</div></div>
    <div class="metric" data-k="weekly"><div class="line"><span>Mingguan (7 hari)</span><span class="pct">Menunggu data</span></div><div class="track"><div class="fill"></div></div><div class="sub">Reset: —</div></div>
    <div class="foot"><span id="cmu-status">Aktif · tunggu respons Claude</span><button id="cmu-refresh">Refresh</button></div>
  `;
  document.documentElement.appendChild(panel);
  const fmt = (ms) => {
    if (!Number.isFinite(ms) || ms <= 0) return "—";
    const s = Math.max(0, Math.floor((ms - Date.now()) / 1000));
    const d = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60);
    return d ? d + "h " + h + "j" : h ? h + "j " + m + "m" : m + "m " + (s % 60) + "d";
  };
  const CACHE_KEY = "cmu_usage_cache_v1";
  let latest = {session:null,weekly:null};
  let cachedAt = 0;
  try {
    const saved = JSON.parse(localStorage.getItem(CACHE_KEY) || "null");
    if (saved && saved.limits) {
      latest = saved.limits;
      cachedAt = Number(saved.savedAt) || 0;
    }
  } catch { /* ignore invalid local cache */ }
  function renderOne(key, value) {
    const el = panel.querySelector('[data-k="' + key + '"]');
    if (!el) return;
    if (!value || !Number.isFinite(Number(value.percentage))) {
      el.querySelector(".pct").textContent = "Belum ada data";
      el.querySelector(".fill").style.width = "0%";
      el.querySelector(".sub").textContent = "Menunggu respons Claude berikutnya";
      return;
    }
    const pct = Math.max(0, Math.min(100, Number(value.percentage)));
    el.querySelector(".pct").textContent = pct + "%";
    el.querySelector(".fill").style.width = pct + "%";
    el.querySelector(".fill").style.background = pct >= 90 ? "#ff6868" : pct >= 70 ? "#e9b95b" : "#66c58a";
    const resetText = "Reset dalam: " + fmt(Number(value.resetTime));
    el.querySelector(".sub").textContent = cachedAt ? "Tersimpan · " + resetText : resetText;
  }
  function render() {
    renderOne("session", latest.session);
    renderOne("weekly", latest.weekly);
    if (cachedAt) {
      const status = document.getElementById("cmu-status");
      if (status && status.textContent === "Aktif · tunggu respons Claude") {
        status.textContent = "Data terakhir · " + new Date(cachedAt).toLocaleString();
      }
    }
  }
  window.addEventListener("message", (event) => {
    const d = event.data;
    if (event.origin !== location.origin || !d || d.source !== "claude-usage-monitor") return;
    const status = document.getElementById("cmu-status");
    if (d.type === "stream-limits") {
      latest = d.limits || latest;
      cachedAt = Date.now();
      try { localStorage.setItem(CACHE_KEY, JSON.stringify({limits:latest,savedAt:cachedAt,orgId:d.orgId||null})); } catch { /* storage may be unavailable */ }
      render();
      if (status) status.textContent = "Data asli diterima · " + new Date().toLocaleTimeString();
    } else if (d.type === "monitor-ready") {
      if (status) status.textContent = "Siap · fetch " + (d.fetchHook ? "OK" : "—") +
        " · body " + (d.responseBodyHook ? "OK" : "—") + " · XHR " + (d.xhrHook ? "OK" : "—");
    } else if (d.type === "request-seen") {
      const route = d.route === "timeline" ? "Stream timeline tertangkap" :
        d.route === "completion" ? "Stream chat tertangkap" : "Pengiriman terdeteksi";
      if (status) status.textContent = route + " · membaca limit";
    } else if (d.type === "stream-miss") {
      if (status) status.textContent = "Balasan terbaca, metadata limit tidak ditemukan";
    } else if (d.type === "format-miss") {
      if (status) status.textContent = "Stream terdeteksi (" + (d.via || "fetch") + "), format belum dikenali";
    } else if (d.type === "resource-seen") {
      if (status) status.textContent = "Endpoint " + d.route + " terdeteksi · body belum terbaca";
    } else if (d.type === "read-error") {
      if (status) status.textContent = "Gagal membaca salinan stream";
    }
  });
  panel.querySelector("#cmu-close").addEventListener("click", () => { panel.remove(); style.remove(); });
  panel.querySelector("#cmu-refresh").addEventListener("click", () => {
    const status = document.getElementById("cmu-status");
    if (status) status.textContent = "Refresh: kirim pesan baru ke Claude";
    render();
  });
  const head = panel.querySelector(".top");
  let drag = null;
  head.addEventListener("pointerdown", (e) => {
    if (e.target.closest("button")) return;
    const r = panel.getBoundingClientRect();
    drag = {x:e.clientX-r.left,y:e.clientY-r.top};
    head.setPointerCapture(e.pointerId);
  });
  head.addEventListener("pointermove", (e) => {
    if (!drag) return;
    panel.style.left = Math.max(0, e.clientX-drag.x) + "px";
    panel.style.top = Math.max(0, e.clientY-drag.y) + "px";
    panel.style.right = "auto";
    panel.style.bottom = "auto";
  });
  head.addEventListener("pointerup", () => { drag = null; });
  render();
  setInterval(render, 1000);
  window.__cmuPanel = {render};
})();