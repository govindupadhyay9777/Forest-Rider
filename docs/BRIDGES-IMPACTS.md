# Bridges and Two-Way Impact — Review Notes

## Implemented
- Five named bridge spans per region (25 total) with original road loops preserved.
- Seven architectural patterns and distinct regional materials, retaining existing curved roadway geometry.
- Bridge deck structure, support pillars, railings, and colored detailing.
- Bridge-aware traffic speed adjustments and avoidance of starting lane changes on bridges.
- Mass-bounded collision impulse estimates for cars, trucks and traffic motorcycles.
- Impacted vehicle visibly swerves and leans during the player's crash replay; nearby traffic shows braking.
- Bridge barrier crash label; no saved-data schema changes.
- Automated Node tests and updated GitHub Actions checks.

## Important limitations
- **Not** a full two-body real-time rigid body physics engine. Impact response is displayed in the crash replay, not simulated continuously after gameplay ends.
- Traffic riders remain attached to their bike model; they do not independently detach or ragdoll.
- Bridges follow existing spline/curved routes; no new dedicated 90-degree hairpin shapes are guaranteed on every bridge.
- No persistent car dent deformation, independent multi-vehicle pileups or full environmental destruction.
- No verified Android device tests, FPS benchmarking or browser screenshot verification yet.
- WebGL and software renderer geometry require visual QA for railing clearance and bridge seams.

## Required release checks
1. All five bridges on each of five maps display without holes or road-edge gaps.
2. No supports or bridge structure intersects driveable lanes.
3. Vehicles remain grounded through slopes and route-loop seams.
4. Bike-to-bike, car and truck collision replay shows the victim reacting with mass-appropriate motion.
5. Traffic does not start lane changes on narrow bridges.
6. All eight player bikes, garage, saves, XP, mission rewards, audio, fullscreen and mobile controls work.
7. No WebGL context loss or black screen during repeated play.
8. Complete tests on desktop and representative Android phones.

## Local verification
    node --check bridge-system.js
    node --check script.js
    node --test tests/*.test.cjs

## Deployment
Do not merge or deploy until manual tests and the release checklist are completed.
