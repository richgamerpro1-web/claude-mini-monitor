import assert from "node:assert/strict";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, "../..");
const core = await readFile(resolve(root, "mobile-v3/core.js"));
const monitor = await readFile(resolve(root, "mobile-v3/monitor.js"));
const launcher = await readFile(resolve(root, "mobile-v3/launcher.js"));
const bookmarkletCode = (await readFile(resolve(root, "bookmarklet-mobile-v3.txt"), "utf8"))
  .trim().replace(/^javascript:/, "");
const errors = [];

const html = [
  "<!doctype html><html><head><meta name='viewport' content='width=device-width,initial-scale=1'></head><body>",
  "<main><h1>Claude simulated page</h1><div data-testid='user-message'>Old prompt</div><div data-testid='assistant-message'>Old reply</div>",
  "<div data-testid='chat-input'><div contenteditable='true' role='textbox'> </div></div></main>",
  "<script>window.__smokeErrors=[];window.addEventListener('error',e=>window.__smokeErrors.push(String(e.message)));window.addEventListener('unhandledrejection',e=>window.__smokeErrors.push(String(e.reason)));</script>",
  "</body></html>"
].join("");

const nowS = Math.floor(Date.now() / 1000);
const reset5h = nowS + 3600;
const reset7d = nowS + 86400;
function sseFor(fiveHour, weekly) {
  const event = {
    type: "message_limit",
    message_limit: {
      windows: {
        "5h": { utilization: fiveHour / 100, resets_at: reset5h, status: "within_limit" },
        "7d": { utilization: weekly / 100, resets_at: reset7d, status: "within_limit" }
      }
    }
  };
  return "event: message_limit\ndata: " + JSON.stringify(event) + "\n\n";
}
let completionCount = 0;

const server = createServer((req, res) => {
  const url = new URL(req.url, "http://claude.ai");
  if (url.pathname === "/") {
    res.writeHead(200, {
      "content-type": "text/html; charset=utf-8",
      "set-cookie": "lastActiveOrg=org_test123; Path=/; SameSite=Lax"
    });
    res.end(html);
    return;
  }
  if (url.pathname === "/mobile-v3/core.js") {
    res.writeHead(200, { "content-type": "text/javascript; charset=utf-8" });
    res.end(core);
    return;
  }
  if (url.pathname === "/mobile-v3/monitor.js") {
    res.writeHead(200, { "content-type": "text/javascript; charset=utf-8" });
    res.end(monitor);
    return;
  }
  if (url.pathname === "/api/organizations/org_test123/usage") {
    // Simulate Free usage endpoint returning empty windows.
    res.writeHead(200, { "content-type": "application/json" });
    res.end(JSON.stringify({ five_hour: null, seven_day: null }));
    return;
  }
  if (url.pathname.endsWith("/chat_conversations/conversation12345/completion")) {
    res.writeHead(200, {
      "content-type": "text/event-stream",
      "cache-control": "no-cache",
      "connection": "close"
    });
    completionCount += 1;
    const values = completionCount === 1 ? [21, 37] : [24, 41];
    res.end(sseFor(values[0], values[1]));
    return;
  }
  if (url.pathname === "/api/organizations") {
    res.writeHead(200, { "content-type": "application/json" });
    res.end(JSON.stringify([{ uuid: "org_test123" }]));
    return;
  }
  res.writeHead(404);
  res.end("not found");
});

await new Promise(resolveListen => server.listen(0, "127.0.0.1", resolveListen));
const port = server.address().port;
let browser;
try {
  browser = await chromium.launch({
    headless: true,
    args: [
      "--no-sandbox",
      "--disable-dev-shm-usage",
      "--disable-background-networking",
      "--no-proxy-server",
      "--host-resolver-rules=MAP claude.ai 127.0.0.1"
    ]
  });
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true
  });
  const page = await context.newPage();
  page.on("pageerror", error => errors.push(error.message));
  await page.route("https://cdn.jsdelivr.net/**", async route => {
    const pathname = new URL(route.request().url()).pathname;
    let body = null;
    if (pathname.endsWith("/mobile-v3/launcher.js")) body = launcher;
    else if (pathname.endsWith("/mobile-v3/core.js")) body = core;
    else if (pathname.endsWith("/mobile-v3/monitor.js")) body = monitor;
    if (body === null) return route.continue();
    await route.fulfill({ status: 200, contentType: "application/javascript; charset=utf-8", body });
  });
  await page.goto("http://claude.ai:" + port + "/", { waitUntil: "domcontentloaded" });
  await page.evaluate(code => {
    const script = document.createElement("script");
    script.textContent = code;
    document.head.appendChild(script);
    script.remove();
  }, bookmarkletCode);
  await page.waitForSelector("#cmu-mobile-v3-panel", { timeout: 10000 });
  assert.ok(await page.locator("#cmu-mobile-v3-panel").isVisible(), "mobile panel should render");
  assert.equal(await page.evaluate(() => location.hostname), "claude.ai");
  const liveStatus = page.locator("#cmu-mobile-v3-panel .m3-status");
  await liveStatus.waitFor({ state: "visible" });
  assert.ok((await liveStatus.innerText()).includes("DASHBOARD AKTIF"), "active status must stay inside the dashboard");
  assert.ok((await liveStatus.innerText()).includes("Menunggu stream Claude"), "waiting message must be visible");
  const mobileLayout = await page.evaluate(() => {
    const panel = document.querySelector("#cmu-mobile-v3-panel");
    const head = panel.querySelector(".m3-head").getBoundingClientRect();
    const controls = panel.querySelector(".m3-controls").getBoundingClientRect();
    const status = panel.querySelector(".m3-status").getBoundingClientRect();
    return {
      panelWidth: panel.getBoundingClientRect().width,
      viewportWidth: innerWidth,
      headerHeight: head.height,
      controlsInsideHeader: controls.left >= head.left && controls.right <= head.right,
      statusInsidePanel: status.left >= panel.getBoundingClientRect().left && status.right <= panel.getBoundingClientRect().right,
      gridColumns: getComputedStyle(panel.querySelector(".m3-grid")).gridTemplateColumns
    };
  });
  assert.ok(mobileLayout.panelWidth <= mobileLayout.viewportWidth, "panel must fit mobile viewport");
  assert.ok(mobileLayout.controlsInsideHeader, "header controls must not overflow");
  assert.ok(mobileLayout.statusInsidePanel, "persistent status must fit panel");
  assert.equal(mobileLayout.gridColumns.split(" ").length, 2, "mobile quota cards should use the existing two-column grid");

  // The Free-plan usage endpoint is empty; official percentages must come from SSE.
  await page.waitForTimeout(1600);
  await page.evaluate(() => {
    const main = document.querySelector("main");
    const user = document.createElement("div");
    user.setAttribute("data-testid", "user-message");
    user.setAttribute("data-id", "estimate-user-1");
    user.textContent = "Tolong hitung contoh penggunaan untuk pengujian monitor.";
    const assistant = document.createElement("div");
    assistant.setAttribute("data-testid", "assistant-message");
    assistant.setAttribute("data-id", "estimate-assistant-1");
    assistant.textContent = "Ini jawaban awal untuk menguji hitungan teks.";
    main.append(user, assistant);
  });
  await page.evaluate(async () => {
    await fetch("/api/organizations/org_test123/chat_conversations/conversation12345/completion", { method: "POST" });
  });
  await page.waitForFunction(() => {
    const panel = document.querySelector("#cmu-mobile-v3-panel");
    return panel && panel.innerText.includes("21%") && panel.innerText.includes("37%");
  }, null, { timeout: 10000 });

  // Simulate a streamed answer growing after the first official quota snapshot.
  await page.evaluate(() => {
    const answer = document.querySelector('[data-testid="assistant-message"][data-id="estimate-assistant-1"]');
    answer.textContent += " Tambahan isi jawaban yang harus masuk ke estimasi setelah baseline resmi dibuat.";
  });
  await page.waitForTimeout(1200);
  const estimateBefore = await page.evaluate(() => {
    const panel = document.querySelector("#cmu-mobile-v3-panel");
    const card = [...panel.querySelectorAll(".m3-card")].find(x => x.querySelector(".m3-label")?.textContent === "Estimasi teks · 5 jam");
    return Number(card?.querySelector(".m3-sub")?.textContent.match(/≈ ([0-9.]+)/)?.[1]?.replace(/\./g,"") || 0);
  });
  assert.ok(estimateBefore > 0, "5-hour text estimate should count answer growth after the official baseline");
  const estimateBarBefore = await page.locator("#cmu-mobile-v3-panel .m3-card").filter({hasText:"Estimasi teks · 5 jam"}).locator(".m3-fill").getAttribute("style");
  assert.ok(estimateBarBefore && !estimateBarBefore.includes("width:0%"), "estimated text bar should become visible after message growth");

  // A later official percentage update in the same reset window must not erase estimates.
  await page.evaluate(async () => {
    await fetch("/api/organizations/org_test123/chat_conversations/conversation12345/completion", { method: "POST" });
  });
  await page.waitForFunction(() => {
    const panel = document.querySelector("#cmu-mobile-v3-panel");
    return panel && panel.innerText.includes("24%") && panel.innerText.includes("41%");
  }, null, { timeout: 10000 });
  await page.waitForTimeout(1100);
  const estimateAfter = await page.evaluate(() => {
    const panel = document.querySelector("#cmu-mobile-v3-panel");
    const card = [...panel.querySelectorAll(".m3-card")].find(x => x.querySelector(".m3-label")?.textContent === "Teks terlihat · 5 jam");
    const bar = panel.querySelector(".m3-card .m3-fill");
    return {
      tokens: Number(card?.querySelector(".m3-number")?.textContent.replace(/[^0-9]/g, "") || 0),
      firstOfficialBar: bar?.style.width || ""
    };
  });
  assert.ok(estimateAfter.tokens >= estimateBefore, "later official quota updates must preserve rolling estimates");
  assert.equal(estimateAfter.firstOfficialBar, "24%", "official 5-hour bar must reflect the latest Claude percentage");

  // T0, T1, T2 and T3 must be recorded from the simulated reply.
  await page.locator('#cmu-mobile-v3-panel [data-view="evidence"]').click();
  await page.waitForFunction(() => {
    const panel = document.querySelector("#cmu-mobile-v3-panel");
    return panel && ["T0","T1","T2","T3"].every(k => {
      const rows = panel.innerText;
      return rows.includes(k);
    });
  }, null, { timeout: 10000 });

  // Verify the official snapshot is persisted per organization and survives a new chat route.
  const stored = await page.evaluate(() => JSON.parse(localStorage.getItem("cmu_mobile_v3_org_org_test123")));
  assert.equal(stored.snapshot.fiveHour.percent, 24);
  assert.equal(stored.snapshot.weekly.percent, 41);
  await page.evaluate(() => history.pushState({}, "", "/new"));
  await page.waitForTimeout(3500);
  const retained = await page.evaluate(() => {
    const state = JSON.parse(localStorage.getItem("cmu_mobile_v3_org_org_test123"));
    return [state.snapshot.fiveHour.percent, state.snapshot.weekly.percent];
  });
  assert.deepEqual(retained, [24, 41]);

  // All main views must render without a page error.
  for (const view of ["summary", "chart", "history", "settings", "evidence"]) {
    await page.locator('#cmu-mobile-v3-panel [data-view="' + view + '"]').click();
    await page.waitForTimeout(80);
    assert.ok(await page.locator('#cmu-mobile-v3-panel [data-slot="view"]').innerText());
  }

  // Exercise panel controls and reopen FAB.
  await page.locator('#cmu-mobile-v3-panel [data-action="minimize"]').click();
  assert.equal(await page.locator("#cmu-mobile-v3-panel").getAttribute("data-minimized"), "true");
  await page.locator('#cmu-mobile-v3-panel [data-action="minimize"]').click();
  await page.locator('#cmu-mobile-v3-panel [data-action="compact"]').click();
  assert.equal(await page.locator("#cmu-mobile-v3-panel").getAttribute("data-compact"), "true");
  await page.locator('#cmu-mobile-v3-panel [data-action="compact"]').click();
  await page.locator('#cmu-mobile-v3-panel [data-action="maximize"]').click();
  assert.equal(await page.locator("#cmu-mobile-v3-panel").getAttribute("data-maximized"), "true");
  await page.locator('#cmu-mobile-v3-panel [data-action="maximize"]').click();
  await page.locator('#cmu-mobile-v3-panel [data-action="close"]').click();
  assert.equal(await page.locator("#cmu-mobile-v3-panel").isVisible(), false);
  await page.locator("#cmu-mobile-v3-fab").click();
  assert.equal(await page.locator("#cmu-mobile-v3-panel").isVisible(), true);

  await page.waitForTimeout(1200);
  const runtimeErrors = await page.evaluate(() => window.__smokeErrors || []);
  assert.deepEqual(errors, [], "Chromium page should not throw uncaught errors");
  assert.deepEqual(runtimeErrors, [], "in-page errors should be empty");
  assert.equal(await page.locator("#cmu-mobile-v3-panel").evaluate(el => getComputedStyle(el).resize), "both");
  console.log("Mobile V3 Chromium smoke test: PASS (mobile viewport, Free SSE quota, persistence, views, controls)");
} finally {
  if (browser) await browser.close();
  await new Promise(resolveClose => server.close(resolveClose));
}
