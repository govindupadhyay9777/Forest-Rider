# Forest Rider 🏍️

![Forest Rider logo](logo.png)

Forest Rider is an original first-person motorcycle racing game set on five looping highways. Dodge traffic, use nitro, and try to beat your personal best.

## 🎮 Live game

**[Play Forest Rider on Vercel](https://neon-rider-livid.vercel.app/)**

## Features

- Original mountain-road logo and cinematic motorcycle start screen with responsive controller selection, ride and garage actions

- Eight selectable motorcycles with different performance statistics, paint, cockpit designs and a first-person rider preview and speedometer
- Procedural WebGL highways with same-direction traffic with signaled lane changes, opposing-lane cars and trucks with headlights that begin after 5 km, plus a gradual traffic difficulty ramp, and GPU-instanced scenery
- Day/night mode with 3D roadside streetlights, motorcycle headlight, moving car headlights and red taillights, emissive lights, procedural PBR textures and road reflections
- Atmospheric haze, particle effects, contact shadows and speed-dependent motion trails
- User-provided racing soundtrack, layered engine and road ambience, a separate soft, repeating five-second nitro boost sound, gear, collision, traffic-pass and interface sound effects, plus browser voice announcements
- Selectable button/swipe or motion-sensor tilt steering, touchscreen controls, fullscreen and landscape orientation request
- Auto, Low, Medium and High graphics in Settings. [Performance notes and test instructions](CHANGELOG.md) · [Open diagnostics](https://neon-rider-livid.vercel.app/?debug=1)
- Pause, resume, exit confirmation, animated results, earned XP and local records

## Controls

| Action | Desktop | Mobile |
| --- | --- | --- |
| Steer | Left/right arrows or A/D | Tilt phone left/right, slide, or arrow buttons |
| Brake | S or down arrow | Brake icon |
| Nitro | Space | Lightning icon |
| Pause | P / pause icon | Pause icon |

Choose a map and **Buttons** or **Phone rotation** before starting a ride. During the ride, the HUD keeps only Settings and Pause. Settings contains graphics quality, day/evening/night, audio, fullscreen and steering controls. The preferred mode is saved locally. Buttons are the default and support swipe and keyboard steering too. Phone rotation hides the directional buttons once sensors are active; brake and nitro remain available. Allow motion access if prompted and hold the phone centered during the countdown. Use the Settings panel to switch modes or recalibrate phone rotation. If access is denied or motion data is unavailable, the game returns to button steering. Motion sensors require HTTPS and a compatible browser.

Open Settings to change time of day, graphics quality, audio, fullscreen or steering mode. Cars and trucks travel along the highway, flash the rear turn signal, then change into an adjacent lane. Steer around them to avoid a collision; regular lane traffic remains in place.

## Run locally

No npm installation or backend is required. From the project folder:

```bash
python -m http.server 8000
```

Open http://localhost:8000 in a modern browser.

## Technology

HTML5, CSS3, JavaScript, WebGL, GLSL, Canvas 2D, Web Audio API, Speech Synthesis and localStorage. Deployed using Vercel.

## Hosting and concurrency

Forest Rider is a static, client-side game: each player runs a separate game session in their own browser, with no shared gameplay server or multiplayer simulation. Vercel serves the static files through its CDN, and `vercel.json` enables short-lived caching for scripts, styles, images and audio. This architecture avoids per-player game-server work, but actual capacity for a specific traffic spike depends on the Vercel plan and has not been load-tested at 100 simultaneous visitors. High graphics performance also depends on each player's device; the game uses adaptive render resolution and can reduce reflections when frame rate drops.

Graphics use procedural assets and approximated lighting; performance varies by device. Browser support determines fullscreen, orientation locking and available speech voices.

## Author

Govind Upadhyay

### Visual overhaul

- Original AI-generated motorcycle cockpit artwork, with live instrument cluster and animated rear-view mirrors.
- Cached detailed pine, vehicle, sky and asphalt sprites for the Canvas compatibility renderer.
- Perspective-mapped road surface, continuous barriers, stronger headlights and night atmosphere.
- Fixed-step simulation and adaptive resolution scaling, plus a redesigned live score, gear and tachometer HUD.

## Alpine Loop upgrade

- Eight motorcycle models (sport, scrambler, café racer, roadster and cruiser). Each has distinct speed, acceleration and handling, locally saved selection and paint.
- A continuous 10.8 km periodic radial mountain loop with varied elevation, two tunnels, a valley bridge, lakeside highway, rocky passes, highland meadow, scenic overlook, minimap and accumulating laps.
- Hull-based swept collisions with road edges and traffic. Crash screen offers Restart, Garage and Menu.
- The classic original cockpit artwork is used for gameplay on both renderers. Paint and four tank-design presets are applied to the original artwork, preserving its lighting and detail, with a full rider-view garage preview.
- Black sports coupe and white multi-axle truck inspired by the references; no reference poster graphics, logos or photographs are embedded.

This is a browser-scale procedural game, not a photorealistic PC simulation. The route is one closed loop, not an open-world branching road network; bridge/tunnel geometry is WebGL-only. Lighting, mirror glass and reflections are approximations and actual mobile sensor/performance testing is device-dependent.

### Classic cockpit customization

The previous first-person cockpit is restored. Choose from paint colours and Factory, Racing, Carbon or Two-tone fuel-tank finishes in Garage. Choices persist independently for each bike. The full rider-view preview shows the exact in-game skin, including handlebars, mirrors, gloves and tank. The finish styles apply to the cockpit.

### Scenic cockpit and night rendering

The original cockpit now uses a fixed 3:2 aspect ratio and viewport-aware scaling rather than stretching across ultrawide screens. Opaque, extended sleeve contours, animated mirror lane markings, irregular instanced pine branches, detailed truck cargo doors, multi-scale asphalt texture and softer night halos improve visual consistency. The existing controls, route, garage and collision rules are unchanged.

The original glove artwork stays attached to the handlebars. Missing outer forearm texture is continued from the source sleeves, and the cockpit is anchored below the viewport during lean to prevent gaps.

### Motorcycle showroom and rider view

The garage opens in an original photographic showroom, with eight distinct factory motorcycle exterior photographs, four selectable photos per page and an expandable rider preview. Select a bike to see live custom paint and four cockpit finishes; selecting a paint or finish automatically opens Rider view. The factory exterior photographs are stills, not rotatable 3D models or live exterior repainting. The entire cockpit remains visible, including mirrors, handlebars, gloves and tank. Bike statistics and persistent selections are unchanged.

### Alpine Loop 10.8 km map

The closed route now has 90 reusable 120 m segments across twelve named regions, including the 480 m Granite Tunnel and 600 m Summit Tunnel. The expanded map adds varied terrain, guardrail reflectors, gravel shoulders, directional signs, rocks, forest density, bridge details and roadside fixtures. Tunnel interiors use segmented concrete lining, arches, service doors, ventilation grilles, cable conduits, reflective studs, portal frames and working warm ceiling lights in day and night mode. The minimap distinguishes tunnels and water-side sections. WebGL provides the detailed geometry; Canvas fallback approximates the tunnel surfaces and lighting.

### Vehicle-only road hazards

Standalone cones and obstacle collisions have been removed from both render paths and the simulation. Dynamic traffic (cars, vans, coaches and trucks) remains the only moving/placed road hazard; the existing road-edge collision boundary remains in place. Roadside scenery, tunnels, bridge details and the 10.8 km loop are unchanged.

Swipe across the showroom or use the arrow controls to switch pages. Compare class and top speed below each photo. Previewing a bike leaves the equipped bike unchanged until you choose Use Bike. Paint and finish preferences are saved per bike.


### Choose Region

Use **Choose Region** on the start screen or the map icon in the garage. Your selection stays in local storage on this browser. Riverside City measures 13.68 km and the other loops measure 10.8 km, with cumulative distance and lap counting.

- **Alpine Loop** follows the original forest highway.
- **Desert Highway** crosses dunes and red canyons with villages and petrol stations.
- **Hill Station Roads** winds past hillside cafés, two bridges and two lit tunnels.
- **Cold Desert** follows a 10.8 km snowy valley highway with irregular side mountains, chalets, snow-laden pines, wet asphalt and occasional police traffic.
- **Riverside City** follows Kolkata-inspired ghats, two 840 m steel crossings, two flyovers and three illuminated tunnels.

The two new routes integrate heading at one-metre intervals with half-lap symmetry. The renderer streams 120 m tiles and uploads a moving section of the road to WebGL. The Canvas fallback uses simpler scenery. The region cards use illustrative artwork.

### Dam & Reservoir

Choose Riverside City and follow the first steel crossing. At 0.96 km the 2.88 km stage begins. Climb past the hydro works, follow the reservoir, cross the 600 m crest, then enter the 480 m cliff tunnel. The spillway descent and promenade return to Market Avenue at 3.84 km. The minimap marks the approach and descent in turquoise, the crest in white and tunnels in amber. The 12 m carriageway retains the game's three traffic lanes.

### Winter highway upgrade

Cold Desert keeps its 10.8 km loop and existing controls. Its terrain uses a continuous periodic height field outside the carriageway, with a gentler centreline, snowbanks, alpine houses, snowy pines and utility lines. Police cars appear as ordinary traffic with roof lights. All winter vehicles share a smooth cruise-speed cycle to keep the spawn spacing stable. High quality adds wet-road reflections and more snowfall/spray. The Canvas fallback uses projected side terrain and simplified props. Run `node tests/winter.cjs` to check terrain clearance, the loop, traffic and collisions.

### Cold Desert glacier expansion
The existing 10.8 km loop now includes Frost Peak and Avalanche tunnels (840 m combined), Glacier River viaduct and Blue Glacier crossing (960 m combined), icy moraine fields, and winding cliffside passes. Bridge piers, frozen ravines, snow-covered tunnel overburden, concrete barriers and chevrons use the same road coordinates as traffic. Tunnel lights and minimap sections remain route-aligned.

### Bright winter materials
Cold Desert uses a dedicated seamless procedural snow texture (albedo, roughness and normal perturbations), cool diffuse winter light, selective snow exposure, smooth terrain normals, ploughed powder drifts, irregular snow-heavy pine branches and snowy roof eaves. Snowfall has layered flakes and stops inside tunnels. The basic renderer retains a simplified winter palette and geometry.

### Evening mode and scenic backdrop
Tap the sun/sunset/moon control to cycle Day → Evening → Night in any region. The setting is saved locally. Evening uses dusk sky colors, a lower warm directional sun, cooler shadow fill, and reduced-strength road and vehicle lighting; tunnels retain their existing illumination. All maps have more layered horizon detail, and Cold Desert includes additional hillside lodges, watchtowers, prayer flags and snow-covered outcrops placed outside the carriageway.

Riverside City now has an open river horizon, with spaced waterfront skyline clusters on the sides, low ghat silhouettes, riverside trees and ferry details. The central driving sightline is free of background towers in all three lighting modes.


### Rider-view garage and ride settings

Garage uses the full rider cockpit artwork as its main preview, with bike specifications, paint and finish controls in a compact side panel and all eight bikes in a horizontal carousel. Bike, paint and finish selections are saved locally. The selected map and steering mode are chosen before starting. In a ride, the two top HUD buttons open Settings and Pause; Settings groups graphics quality, day/evening/night lighting, audio, fullscreen and steering controls.

Run `node tests/studio.cjs` for geometry, framing, controls and customization regression checks.

Motorcycle mesh upgrade: smooth-normal swept body surfaces, forged split spokes, rounded tyre profiles, tread strips, sculpted fairings and tank, angular headlamp geometry, smoked screens, twin-stage forks and clearcoat paint shading. The software renderer uses reduced tessellation for smoother interaction.
All five regions include cars and trucks that signal at the rear before moving between adjacent lanes on the highway. The rider can steer to avoid them, and swept vehicle bounds trigger the existing crash flow.
