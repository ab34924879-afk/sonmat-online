# R15 — exact loot placement and effect retirement (test branch)

Parent R14: 4327482f7c231660c9c58887abc8d2b60357947e. No art, sound, effects count, collision/attack rules, item pickup, saving format, Firebase or production changes.

## Enabled
- Loot pile placement: preserve the same random ring candidates, exact overlap score, coordinate arithmetic, and final positions. Exclude only ground-mark pairs beyond the mathematically possible overlap radius. Reuse the candidate item box, stop summing nonnegative penalties once the candidate cannot beat the current best, and call the pure walkability predicate only for candidates that could improve the score. The live adapter explicitly opts into pure reads; other adapters retain their original ordering. Old R7 bounds filter and the original random stream remain intact.
- Large hit/particle bursts: stable reverse compaction for arrays of at least 48 objects, retaining all survivor objects, exact update sequence, and appearance. No particle limits or quality settings changed.
- Skip the unused legacy melee range expression when the combat engine owns a non-boss turn. Bosses and the legacy path retain the old expression.
- Add local diagnostic timings `lootPlace` and `saveSync` to the existing `?r7diag=1` report. Saves still happen synchronously at the same places, no data-flow or format change. No new tracking, persistence, or network traffic.
- Rollbacks: `?r15loot=0&r15fx=0` (for R14 also include its existing rollback flags). The diagnostic timings are independent of these switches. Cache-busting versions updated for loot and mark script.

## Validation
- 525 generated placement scenes (12–300 other items; dense piles, distant gear, blocked areas, layers) with 3,675 exact comparisons including same position, nearby objects, RNG stream and unchanged path for non-pure adapters / rollback.
  - Ground checks 72,761 -> 20,195; gear mark checks 2,205,242 -> 1,233,195; item definition reads 60,269 -> 32,835. Box checks increased 3,530,708 -> 3,926,304 because score-first checks blocked candidates too; overall timings validated separately.
- Effect retirement: 3,600 exact array/state comparisons across 200 scenes, 9 updates each (0–1,000 effects), 54,856 expired effects across the scenes. No change to surviving effects or their order.
- Combat branch: 10,000 exact branch checks; the unused melee calculation dropped from 8,000 to 2,857 calls in this mixed fixture. Not a combat engine end-to-end benchmark.
- Isolated ABBA (450 generated loot placements per round, exact current game `free` and `solid` functions, synthetic terrain providers from R13). Same trace hash 3905494787 on all four runs. Baseline 1,402/1,377 ms; R15 874/875 ms (mean 1,389.5 -> 874.5ms, -37.1%). Walkability calls per round 50,601 -> 7,052 (-86.1%); provider calls 460,711 -> 63,900. Timing is specific to the fixture and isolated V8, not FPS nor real device/game frame time.
- All 30 inline non-module game scripts and both changed modules parsed successfully. R14's engine file and rendering module were not changed. Full browser and real phone tests could not be run during this turn (local execution disconnected); no full-game regression or real-device gain claimed. The previous R14 engine tests remain historical, not newly run here.

## Reproduce (Node)
- `node tools/perf_r15_test.js /path/to/r14 /path/to/r15`
- `node tools/perf_r15_bench.js /path/to/r14 /path/to/r15`
- Compare the optimized and rollback variants with identical quality, zone, combat scenario and device. Measure p95/p99/max, >33ms/>50ms counts, and local extra stages, including several mass deaths, dropped items, area spells, and ranged attacks. Verify the drop positions, pursuit, attacks, audio and render quality under actual play. Do not assume the synthetic speedup applies uniformly to combat frames.
