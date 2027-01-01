# Status Mobile V3

Last code changes validated by GitHub Actions:
- Commit: d41537387fda36fca8d1651b68bf9582c1a4be29
- Workflow run: https://github.com/richgamerpro1-web/claude-mini-monitor/actions/runs/53137010477
- Result: success
- Steps: syntax check for core.js and monitor.js; node --test mobile-v3/tests/*.test.js
- Unit tests present at that revision: 26

## Safety and performance decisions

- No document-wide MutationObserver.
- No recurring one-second scan of all transcript nodes.
- Transcript capture is delayed until after a reply is marked complete; the initial page content is treated as a baseline.
- REST polling is 60 seconds while the tab is visible, with refresh after a recognized completed reply.
- StreamTimeline decompression is sequential and limited to 64 queued frames.
- Each Connect frame is limited to 4 MB before decode.
- Only official server percentage values feed the 5h/7d bars and threshold alerts.
- Cached percentages are keyed by organization ID and survive SPA navigation to a new chat.

## Not yet verified on a physical device

- Actual Android Chrome layout, browser memory use and freeze resistance.
- Live Free-account 5h and 7d values against Settings > Usage.
- Whether the current Claude build still emits the exact classic SSE / StreamTimeline schema.
- Composer and send-button selectors for Auto Prompt on the user's account.
- Notification behavior on Android.

Unit tests passing do not prove the full browser integration. Do not describe V3 as crash-proof until the Android acceptance tests in TEST_PLAN.md have passed.