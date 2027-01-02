/* V2 ordered loader with on-screen diagnostics. Legacy bookmarklet remains separate. */
(() => {
  "use strict";
  const status = (message, state = "info") => {
    const node = document.getElementById("cmu-v2-launch-status");
    if (!node) return;
    node.textContent = "Claude Mini Monitor: " + message;
    node.dataset.state = state;
  };
  const clearLaunchStatus = () => {
    const node = document.getElementById("cmu-v2-launch-status");
    if (!node) return;
    node.style.transition = "opacity .25s ease";
    node.style.opacity = "0";
    setTimeout(() => node.remove(), 280);
  };
  if (location.hostname !== "claude.ai") {
    status("buka claude.ai terlebih dahulu.", "error");
    alert("Buka claude.ai terlebih dahulu.");
    return;
  }
  if (window.__cmuV2LoaderStarted && window.__cmuV2Dashboard?.panel?.isConnected) {
    window.__cmuV2Dashboard.reopen?.();
    status("dashboard sudah aktif.", "ok");
    setTimeout(clearLaunchStatus, 1400);
    return;
  }
  window.__cmuV2LoaderStarted = true;
  status("loader masuk; menyiapkan modul…");
  const current = document.currentScript;
  const base = current?.src
    ? current.src.slice(0, current.src.lastIndexOf("/") + 1)
    : "https://cdn.jsdelivr.net/gh/richgamerpro1-web/claude-mini-monitor@main/src/v2/";
  const files = [
    "usage-normalizer.js",
    "stream-parser.js",
    "estimator.js",
    "history-store.js",
    "thresholds.js",
    "dashboard.js",
    "bridge.js"
  ];
  const load = (file) => new Promise((resolve, reject) => {
    status("memuat " + file + "…");
    const script = document.createElement("script");
    script.src = base + file + "?v=cmu-mobile-fix-20270102-r2";
    script.onload = () => { script.remove(); resolve(); };
    script.onerror = () => { script.remove(); reject(new Error("Gagal memuat " + file)); };
    (document.head || document.documentElement).appendChild(script);
  });
  (async () => {
    try {
      for (const file of files) await load(file);
      if (!window.__cmuV2Dashboard?.panel?.isConnected) throw new Error("dashboard tidak terbentuk setelah semua modul dimuat.");
      if (!window.__cmuV2Bridge) throw new Error("bridge tidak berhasil dipasang.");
      status("Dashboard aktif.", "ok");
      setTimeout(clearLaunchStatus, 1800);
      console.info("[CMU V2] Dashboard and bridge installed.");
    } catch (error) {
      window.__cmuV2LoaderStarted = false;
      status("GAGAL: " + error.message, "error");
      alert("Claude Mini Monitor V2 gagal: " + error.message);
    }
  })();
})();
