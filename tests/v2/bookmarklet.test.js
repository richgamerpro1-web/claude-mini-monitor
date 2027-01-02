const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "../..");
const bookmark = fs.readFileSync(path.join(root, "bookmarklet-v2-short.txt"), "utf8").trim();
const loader = fs.readFileSync(path.join(root, "src/v2/loader.js"), "utf8");

test("V2 bookmarklet stays short and loads the GitHub-hosted loader", () => {
  assert.ok(bookmark.startsWith("javascript:"));
  assert.ok(bookmark.length < 600, "bookmarklet should remain under 600 characters");
  assert.match(bookmark, /cdn\.jsdelivr\.net\/gh\/richgamerpro1-web\/claude-mini-monitor@main\/src\/v2\/loader\.js/);
});

test("V2 loader loads dependencies in order and verifies the installed dashboard and bridge", () => {
  const files = [
    "usage-normalizer.js", "stream-parser.js", "estimator.js",
    "history-store.js", "thresholds.js", "dashboard.js", "bridge.js"
  ];
  let last = -1;
  for (const file of files) {
    const index = loader.indexOf('"' + file + '"');
    assert.ok(index > last, file + " should load after its dependency");
    last = index;
  }
  assert.match(loader, /window\.__cmuV2Dashboard\?\.version === 4/);
  assert.match(loader, /window\.__cmuV2Bridge\?\.version !== 4/);
});
