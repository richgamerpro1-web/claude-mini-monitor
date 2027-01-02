/* GitHub-hosted launcher for Claude Mini Monitor Mobile V3. */
(() => {
  "use strict";
  if (location.hostname !== "claude.ai") {
    alert("Buka claude.ai terlebih dahulu.");
    return;
  }
  const APP_VERSION = "3.3.0-mobile";
  if (window.__CMU_MOBILE_V3_APP) {
    if (window.__CMU_MOBILE_V3_APP.version === APP_VERSION) {
      window.__CMU_MOBILE_V3_APP.open();
      return;
    }
    alert("Monitor versi lama masih aktif. Refresh tab Claude dahulu, lalu jalankan bookmarklet terbaru.");
    return;
  }
  if (document.getElementById("cmu-v2-panel") || document.getElementById("cmu-monitor-panel")) {
    alert("Refresh tab Claude dahulu untuk menghentikan program lama, lalu jalankan bookmarklet Mobile V3.");
    return;
  }
  if (window.__CMU_MOBILE_V3_LAUNCHING) return;
  window.__CMU_MOBILE_V3_LAUNCHING = true;

  let box = document.getElementById("cmu-v3-loader-status");
  if (!box) {
    box = document.createElement("div");
    box.id = "cmu-v3-loader-status";
    box.style.cssText = "position:fixed;top:10px;left:10px;right:10px;z-index:2147483647;background:#172033;color:white;border:2px solid #8ba5cc;border-radius:10px;padding:11px;font:13px/1.4 system-ui;box-shadow:0 5px 20px #0008";
    document.body.appendChild(box);
  }
  const say = message => { box.textContent = "Claude Mini Monitor V3: " + message; };
  const bases = [
    "https://cdn.jsdelivr.net/gh/richgamerpro1-web/claude-mini-monitor@main/",
    "https://raw.githubusercontent.com/richgamerpro1-web/claude-mini-monitor/main/"
  ];
  const load = path => new Promise((resolve, reject) => {
    let index = 0;
    const attempt = () => {
      if (index >= bases.length) {
        reject(new Error("Tidak bisa memuat " + path + " dari CDN maupun GitHub raw."));
        return;
      }
      const script = document.createElement("script");
      const timer = setTimeout(() => {
        script.remove();
        attempt();
      }, 12000);
      script.src = bases[index++] + path + "?v=20270102-mobile-v3-r17";
      script.onload = () => { clearTimeout(timer); script.remove(); resolve(); };
      script.onerror = () => { clearTimeout(timer); script.remove(); attempt(); };
      (document.head || document.documentElement).appendChild(script);
    };
    attempt();
  });

  (async () => {
    try {
      say("mengunduh core kuota…");
      await load("mobile-v3/core.js");
      say("mengunduh dashboard mobile…");
      await load("mobile-v3/monitor.js");
      if (!window.__CMU_MOBILE_V3_APP) throw new Error("Dashboard tidak berhasil dibuat.");
      window.__CMU_MOBILE_V3_LAUNCHING = false;
      box.remove();
    } catch (error) {
      window.__CMU_MOBILE_V3_LAUNCHING = false;
      say("GAGAL: " + error.message);
      alert("Monitor V3 gagal dimuat: " + error.message);
    }
  })();
})();
