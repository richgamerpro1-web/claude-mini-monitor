/* Claude Mini Monitor V2 GitHub loader. */
(() => {
  "use strict";
  const id = "cmu-v2-launch-status";
  let statusNode = document.getElementById(id);
  if (!statusNode) {
    statusNode = document.createElement("div");
    statusNode.id = id;
    statusNode.style.cssText = "position:fixed;top:10px;left:10px;right:10px;z-index:2147483647;padding:11px 13px;border:1px solid #7186a7;border-radius:10px;background:#172033;color:#fff;font:13px system-ui;box-shadow:0 4px 20px #0008";
    (document.body || document.documentElement).appendChild(statusNode);
  }
  const status = (message, state = "info") => {
    statusNode.textContent = "Claude Mini Monitor: " + message;
    statusNode.dataset.state = state;
    statusNode.style.opacity = "1";
  };
  const finishStatus = () => {
    statusNode.style.transition = "opacity .25s ease";
    statusNode.style.opacity = "0";
    setTimeout(() => statusNode.remove(), 300);
  };
  if (location.hostname !== "claude.ai") {
    status("Buka claude.ai terlebih dahulu.", "error");
    return;
  }
  if (window.__cmuV2Dashboard?.version === 4 && window.__cmuV2Dashboard.panel?.isConnected) {
    window.__cmuV2Dashboard.reopen?.();
    status("Dashboard sudah aktif.", "ok");
    setTimeout(finishStatus, 1200);
    return;
  }
  if (window.__cmuV2Bridge && window.__cmuV2Bridge.version !== 4) {
    status("Bridge versi lama masih aktif. Refresh halaman Claude, lalu jalankan bookmarklet lagi.", "error");
    return;
  }
  if (window.__cmuV2LoaderStarted) {
    status("Pemasangan V2 sedang berjalan…");
    return;
  }

  try { window.__cmuV2Dashboard?.destroy?.(); } catch {}
  document.getElementById("cmu-v2-panel")?.remove();
  document.getElementById("cmu-v2-mini-dock")?.remove();
  document.getElementById("cmu-v2-style")?.remove();
  window.__cmuV2Dashboard = null;
  window.__cmuV2LoaderStarted = true;
  status("Memuat modul GitHub…");

  const current = document.currentScript;
  const base = current?.src
    ? current.src.slice(0, current.src.lastIndexOf("/") + 1)
    : "https://cdn.jsdelivr.net/gh/richgamerpro1-web/claude-mini-monitor@main/src/v2/";
  const version = "cmu-v2-r4-20270102";
  const files = [
    "usage-normalizer.js",
    "stream-parser.js",
    "estimator.js",
    "history-store.js",
    "thresholds.js",
    "dashboard.js",
    "bridge.js"
  ];
  const load = file => new Promise((resolve, reject) => {
    status("Memuat " + file + "…");
    const script = document.createElement("script");
    script.src = base + file + "?v=" + version;
    script.onload = () => { script.remove(); resolve(); };
    script.onerror = () => { script.remove(); reject(new Error("Gagal memuat " + file + " dari GitHub CDN.")); };
    (document.head || document.documentElement).appendChild(script);
  });

  (async () => {
    try {
      for (const file of files) await load(file);
      if (!window.__cmuV2Dashboard?.panel?.isConnected) throw new Error("Panel tidak terbentuk.");
      if (window.__cmuV2Bridge?.version !== 4) throw new Error("Bridge V2 gagal dipasang.");
      status("Dashboard aktif. Kirim pesan baru untuk menguji data stream.", "ok");
      window.__cmuV2Bridge.refreshUsage?.();
      setTimeout(finishStatus, 1800);
    } catch (error) {
      window.__cmuV2LoaderStarted = false;
      status(error.message, "error");
      console.error("[Claude Mini Monitor V2]", error);
    }
  })();
})();
