# Test Plan Mobile V3

## Automated tests

Run in CI on every V3 change:

1. node --check mobile-v3/core.js
2. node --check mobile-v3/monitor.js
3. node --test mobile-v3/tests/*.test.js

Current automated fixture coverage targets:
- Safe organization IDs and reset timestamp normalization.
- REST five_hour/seven_day, including valid 0%, missing windows, invalid percentages and expired windows.
- message_limit fraction conversion, partial windows, malformed/percentage-scale rejection.
- Snapshot persistence merge, partial updates, stale reset windows.
- Protobuf fields, quota map, conversation status, malformed payload and size limits.
- Connect frame partial chunking and invalid oversized frame.
- Threshold deduplication and firing again on a new reset window.
- Rolling text estimates and duplicate event updates.

## Manual Android Chrome acceptance tests

These tests must be performed on the user's own signed-in Claude Free account. Do not mark PASS from unit tests.

| ID | Test | Expected result |
|---|---|---|
| M01 | Refresh Claude tab to clear previous injected versions | Old panels and timers disappear |
| M02 | Tap the GitHub bookmarklet | Status strip reports V3 active; panel appears |
| M03 | Open Utama, Grafik, Riwayat, Pengaturan, Bukti | All sections render and tabs work |
| M04 | Close, reopen, minimize, compact, maximize, restore | Panel remains responsive |
| M05 | Drag and resize | Position and dimensions remain saved after reload/re-run |
| M06 | Open Settings > Usage in parallel | Compare exact 5h/7d server values and reset times |
| M07 | Send a new chat and wait for reply to finish | Capture T0/T1/T2/T3 and update server snapshot if emitted |
| M08 | Navigate to a new chat | Last valid quota remains visible for the same organization |
| M09 | Wait for next message_limit | Percent changes to server-provided value; do not add locally guessed percentage |
| M10 | Send on Free when REST usage is null | Read message_limit stream event if hook sees it |
| M11 | If no 7d is emitted on Free | Weekly card remains —, no fake number |
| M12 | Type and clear a draft | Draft characters update; it is not stored as a sent message |
| M13 | Complete a long response | Estimate records only once after response completion |
| M14 | Toggle notification and trigger thresholds using a controlled test fixture | Notification only on enabled threshold and not duplicated |
| M15 | Turn Auto Prompt on, leave composer empty, trigger Danger in a test environment | At most one prompt is sent; setting disarms itself |
| M16 | Keep non-empty draft and trigger Auto Prompt | Draft is not overwritten; automatic send is skipped |
| M17 | Enable Auto Stop and trigger Danger | Monitor's automatic prompt is blocked; no claim that current Claude generation was cancelled |
| M18 | Export and clear history | Valid JSON export; clear does not mutate current quota snapshot |
| M19 | Leave a StreamTimeline connection open before bookmarklet | UI accurately reports missing stream evidence; it must not claim capture |
| M20 | Test with Chrome CPU/memory monitoring | No recurring full-page DOM scan or observer/render loop |

## Release gates

- All CI tests complete successfully.
- The real 5h value matches Claude Settings > Usage at the same time.
- The 7d value matches only when the server supplies it; otherwise display —.
- New chat navigation retains snapshot for the same organization.
- No CPU/memory runaway on Android after 10 minutes of normal page use.
- Every UI feature listed in FEATURE_MAP.md is tapped and tested.
- Any failed, blocked, or not-run manual test is reported explicitly.