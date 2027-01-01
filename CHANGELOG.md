# Forest Rider changes

## Traffic grounding and mobile display

- Fixed the 0.73 m upward jump when steering. Body roll now uses one pivot, car wheels stay level and projected lights follow the body.
- Added a saved Fullscreen only setting, enabled initially on touch devices reporting fullscreen support. The ride pauses on fullscreen loss and can request fullscreen again on resume.
- Request a screen wake lock during active rides where supported. Ignore zero-sized resize events and redraw after display changes.

## Crash replays and traffic

- Added a skippable impact sequence driven by speed, direction and contact type. The rider and motorcycle separate, tumble and slide with ground contact, sparks, smoke, scuffs and layered audio. Restart, Garage and Menu stay available.
- Updated traffic bodywork, lights, steering, suspension, spacing and braking. Added regression coverage for vehicle hits, roadside contact, rider articulation and replay exits.
- Auto starts at High on WebGL and adjusts distant detail after sustained frame pressure. Manual presets, existing saves, reflection safety checks and the separate Canvas fallback remain available.

## Adaptive graphics

### Findings

The initial run passed seven of nine test files. The dam harness lacked browser audio and the winter check omitted the 360 m Indus Ice Dam. Both continuous rides also compared longitudinal distance across opposing lanes. The original reflection test never created a framebuffer.

High was fixed. Mobile could allocate reflections. The ride redrew them every frame and recreated the target during resizes. The simulation could execute 15 catch-up steps. Both mirrors used 310 × 185 buffers and regenerated the scenery on refresh. Menu startup requested all four gallery images, and short audio effects created fresh players.

### Changes

- Settings cycles through Auto, Low, Medium and High. The new key is `fr-graphics`. Existing save keys remain in place.
- Auto samples three-second windows. Two slow windows trigger a reduction, four fast windows allow an increase. WebGL prepares visible terrain in stages. Only sustained low performance at the lowest Auto tier reduces world resolution. The cockpit stays independent.
- Low skips contact shadows and cinematic bloom, reduces weather, trees and vehicle lighting. Medium restores shadows and limits lighting and effects. High retains the detailed scene. Canvas uses Low or Medium and caps the world at 460,000 or 840,000 pixels.
- High desktop planar reflections use a reusable target up to 512 pixels on its longest side and refresh at most 25 times per second. The ride skips reflections in tunnels and outside play. The interactive garage keeps its own reflected floor on eligible devices.
- Simulation stays at 60 Hz with at most four catch-up steps per frame. Rendering uses cached texture bindings, scalar uniforms, mesh state, terrain tiles and a bounded visible vehicle list. Physics still considers all traffic.
- Cached mirror scenery, smaller mobile buffers and 15–20 Hz mirror updates reduce cockpit work. Effects share particle data and cached glow sprites. Gallery photos load when opened, and traffic meshes load on demand. Short effects reuse audio players.
- Added a loading overlay and opt-in diagnostics via `?debug=1`. Render CPU time covers preparation and draw submission. GPU completion and display latency are separate.

### Verification

Run `node --test --test-concurrency=3 tests/*.cjs` with Playwright and Chromium installed. Set `CHROME_BIN` to use a system browser. The smoke test uses a controlled frame clock, Chromium touch emulation, a simulated desktop capability check, and forced Canvas fallback. It checks application errors, WebGL errors and transitions. Hardware FPS, thermal behavior and physical tilt still need device testing.
