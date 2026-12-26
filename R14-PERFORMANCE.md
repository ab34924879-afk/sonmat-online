# R14 — no-quality-loss combat frame tail (test branch)

Parent R13: 92ca023e53e0205d08fcfd3d31a47d424271924c. No asset, sound, combat rule, save, Firebase, or production deployment change.

## Enabled
- Directional figure shadow cache: first use paints the actual frame and its adjacent source-filter neighbors with the original 64px size, smoothing, tint, alpha and geometry. The rest of the row is prepared in bounded later steps; on-demand draw never waits for a missing cell. Same cache byte cap/eviction policy. No change to the contact shadow.
- Reuse the clarity pass's synchronous pixel input snapshot buffer up to 2 MB, same arithmetic and alpha. This trades bounded retained scratch memory for fewer allocations.
- Move the existing figure preparation tick before the main Canvas2D draw, with local diagnostic stage `figPrep` (existing `?r7diag=1`). Keep spell preparation in its original position because of its random sequence.
- Rollbacks: `?r14fig=0` and `?r14draw=0` (can combine). Cache-busting script revisions are updated.

## Evidence
- Native Canvas synthetic sheet test: 40 shadow rows, 315 exact checks (source cell, visibly scaled/skewed projection, completed rows and clarity pixels); first-use 210 → 98 painted cells (53.3% fewer on the immediate draw). Remaining 112 painted over subsequent budgeted ticks. This is work count, not a measured FPS improvement. Chromium executable was unavailable in this environment; run the same test in actual Chromium/phone before release.
- Existing offline combat unit test 120/120. All 14 deterministic stress/extra traces matched R13, including orc, scorpion, mixed creatures, wolves, ogres, ranged, wall, moving hero and 80 monsters. Stress timings collected concurrently were not suitable for estimating speed; no FPS/tail claim from that comparison.
- Experimental large-world roster prefilter `?r14scan=1`: 720 exact lifecycle frames with 2,400 distant monsters + 40 active; removal, respawn, PK flag, layer, warp, summon and movement. Isolated ABBA of 3,000 distant + 40 orcs: CPU average off 2565.5ms, on 2580.3ms; >33ms frames 1 vs 2 across two runs each. No convincing improvement so **disabled by default**. Don't enable without tests on real game/device.
- No changes to the exact R13 combat path by default. No production or multi-user/device verification claimed.

## Reproduce
- `node tools/space_test.js`
- `node tools/space_r14_test.js`
- `RENDER_NATIVE=1 node tools/render_r14_test.js` (needs @napi-rs/canvas); `node tools/render_r14_test.js` (needs Playwright & Chromium; set CHROMIUM_PATH).
- `SPACE_WORLD=3000 SPACE_FLAGS='&r14scan=0' node tools/space_frame_perf_test.js . orc-one` and compare with `&r14scan=1`. Use interleaved ABBA on the same machine without other benchmarks running.
- In the real game compare same map, direction, zoom, resolution, device, density and same visual settings. Reset the diagnostic and collect cold attack-direction changes, movement, death/respawn and 20/40/80 mobs. Inspect frame p95/p99/max and 33ms/50ms+ counts, as well as screenshot/video. Roll back if regressions appear.
