# Status Mobile V3

Last completed full CI run:
- Tested commit: 32cd2776d7efc4430b70fcca64323752f64e8ff2
- GitHub Actions run: https://github.com/richgamerpro1-web/claude-mini-monitor/actions/runs/53137927750
- Result: SUCCESS
- Syntax checks: core.js, monitor.js, launcher.js
- Unit tests: 30 passed, 0 failed
- Browser smoke: passed in headless Chromium at 390×844 mobile viewport

## Browser smoke scenario

- Runs the actual one-line GitHub bookmarklet from bookmarklet-mobile-v3.txt.
- Exercises the launcher → core.js → monitor.js loading chain through the GitHub CDN route.
- Simulates claude.ai on a 390×844 mobile viewport.
- Simulates Free REST usage endpoint returning empty 5h/7d windows.
- Simulates completion SSE with official message_limit values: 21% for 5h and 37% for 7d.
- Verifies values render as server percentages, not estimates.
- Verifies T0/T1/T2/T3 evidence, per-organization local persistence, and retaining snapshot after moving to a new chat route.
- Verifies Utama, Grafik, Riwayat, Pengaturan, Bukti, minimize, compact, maximize/restore, close and FAB reopen.
- Verifies launcher status overlay is removed after activation and does not cover the panel controls.
- Verifies no uncaught JavaScript errors in the smoke page.

## Safety and performance decisions

- No document-wide MutationObserver.
- No recurring one-second scan of all transcript nodes.
- Transcript capture is delayed until a reply is marked complete; initial page content is treated as baseline.
- REST polling is 60 seconds while the tab is visible, plus refresh after a recognized completed reply.
- StreamTimeline decompression is sequential and limited to 64 queued frames.
- Each Connect frame is limited to 4 MB before decode.
- Only official server percentages feed the 5h/7d bars and threshold alerts.
- Cached percentages are keyed by organization ID and survive SPA navigation to a new chat.
- Threshold notifications are deduplicated if reset metadata is absent and re-arm if usage drops below the configured threshold.

## Not yet verified on a physical device or live account

- Actual Android Chrome layout, memory use, and freeze resistance on the user's phone.
- Live Free-account 5h and 7d values against Settings > Usage.
- Whether the current Claude build still emits the exact classic SSE / StreamTimeline schema.
- StreamTimeline already open before the bookmarklet is run; bookmarklet is late attach.
- Composer and send-button selectors for Auto Prompt on the user's account.
- Android system notifications.
- Full behavior after browser suspension, device rotation, or low-memory tab discard.

Unit tests and headless Chromium smoke passing do not prove integration with a live logged-in Claude session or physical Android Chrome. Do not describe V3 as crash-proof until the manual device acceptance tests in TEST_PLAN.md pass.