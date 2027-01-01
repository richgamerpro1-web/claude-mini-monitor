/* V2 ordered loader. The V2 build is separate from the legacy bookmarklet. */
(() => {
  "use strict";
  if (location.hostname !== "claude.ai") {
    alert("Buka claude.ai terlebih dahulu.");
    return;
  }
  if (window.__cmuV2LoaderStarted) {
    window.__cmuV2Dashboard?.reopen?.();
    return;
  }
  window.__cmuV2LoaderStarted = true;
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
    const script = document.createElement("script");
    script.src = base + file;
    script.onload = () => { script.remove(); resolve(); };
    script.onerror = () => { script.remove(); reject(new Error("Gagal memuat " + file)); };
    (document.head || document.documentElement).appendChild(script);
  });
  (async () => {
    try {
      for (const file of files) await load(file);
      if (!window.__cmuV2Dashboard?.panel) throw new Error("Dashboard V2 tidak berhasil dibuat.");
      if (!window.__cmuV2Bridge) throw new Error("Bridge V2 tidak berhasil dipasang.");
      console.info("[CMU V2] Panel dan bridge sudah dimuat; pembacaan kuota masih menunggu data Claude.");
    } catch (error) {
      window.__cmuV2LoaderStarted = false;
      alert("Claude Mini Monitor V2 gagal dimuat: " + error.message);
    }
  })();
})();
