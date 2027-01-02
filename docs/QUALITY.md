# Engineering quality backlog

## Verified code-level baseline
- Existing game uses WebGL/Canvas, five regions, traffic and browser controls.
- Added GitHub Actions JavaScript syntax and DOM contract smoke checks.
- These tests **do not prove** mobile rendering or physics correctness.

## Critical acceptance tests still required
1. Vehicles maintain wheel-to-road contact on grade changes, bridges, tunnels and map seams.
2. No visible black frame on browser rotation, background/resume or WebGL context loss.
3. Fullscreen is requested from user gesture; UI can recover if browser rejects or exits.
4. Auto graphics begins with high quality and adjusts only after sustained poor frame times.
5. Ragdoll and collision playback reproduce safely across speed/direction combinations.
6. Preserve save data; compare lap, bike, map, garage and audio behavior before merge.

## Benchmarks
Capture FPS p50/p95, frame time p95, peak memory and context-loss count on representative Android devices and desktop. No benchmarks have been run in this PR.
