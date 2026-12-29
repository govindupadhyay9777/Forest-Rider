# Forest Rider 🏍️

![Forest Rider logo](logo.png)

Forest Rider is an original first-person motorcycle racing game set on an seamlessly repeating Alpine Loop mountain highway. Dodge traffic, use nitro, and try to beat your personal best.

## 🎮 Live game

**[Play Forest Rider on Vercel](https://neon-rider-livid.vercel.app/)**

## Features

- Original mountain-road logo and cinematic motorcycle start screen with responsive controller selection, ride and garage actions

- Eight original procedural 3D motorcycles with selectable paint, rotating garage preview, articulated wheels and handlebars, plus a first-person cockpit camera and speedometer
- Procedural WebGL highway, traffic, detailed vehicles and GPU-instanced scenery
- Day/night mode with 3D roadside streetlights, motorcycle headlight, moving car headlights and red taillights, emissive lights, procedural PBR textures and road reflections
- Atmospheric haze, particle effects, contact shadows and speed-dependent motion trails
- Original racing music, synthesized engine sound and browser voice announcements
- Selectable button/swipe or motion-sensor tilt steering, touchscreen controls, fullscreen and landscape orientation request
- Low, Medium and High graphics settings; Canvas fallback for browsers without WebGL
- Pause, resume, exit confirmation, animated results, earned XP and local records

## Controls

| Action | Desktop | Mobile |
| --- | --- | --- |
| Steer | Left/right arrows or A/D | Tilt phone left/right, slide, or arrow buttons |
| Brake | S or down arrow | Brake icon |
| Nitro | Space | Lightning icon |
| Pause | P / pause icon | Pause icon |

Choose **Buttons** or **Phone rotation** on the start screen or in the pause menu. The preferred mode is saved locally. Buttons are the default and support swipe and keyboard steering too. Phone rotation hides the directional buttons once sensors are active; brake and nitro remain available. Allow motion access if prompted and hold the phone centered during the countdown. Tap the rotating-phone icon to switch modes, or the crosshair to recalibrate. If access is denied or motion data is unavailable, the game returns to button steering. Motion sensors require HTTPS and a compatible browser.

Tap the moon/sun icon to change time of day, the cube to switch graphics quality, and the speaker to mute audio.

## Run locally

No npm installation or backend is required. From the project folder:

```bash
python -m http.server 8000
```

Open http://localhost:8000 in a modern browser.

## Technology

HTML5, CSS3, JavaScript, WebGL, GLSL, Canvas 2D, Web Audio API, Speech Synthesis and localStorage. Deployed using Vercel.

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
- A continuous 2.16 km periodic radial mountain road with elevation, a tunnel, valley bridge, scenic zone, minimap and accumulating laps.
- Hull-based swept collisions with road edges, traffic and cones. Crash screen offers Restart, Garage and Menu.
- Procedural motorcycle models share a root with animated wheels, forks and suspension. The classic original cockpit artwork is restored for gameplay on both renderers. Paint and four tank-design presets are applied to the original artwork, preserving its lighting and detail, with a live rider-view garage preview. The optional 3D garage view shows the exterior model.
- Black sports coupe and white multi-axle truck inspired by the references; no reference poster graphics, logos or photographs are embedded.

This is a browser-scale procedural game, not a photorealistic PC simulation. The route is one closed loop, not an open-world branching road network; bridge/tunnel geometry is WebGL-only. Lighting, mirror glass and reflections are approximations and actual mobile sensor/performance testing is device-dependent.

### Classic cockpit customization

The previous first-person cockpit is restored. Choose from paint colours and Factory, Racing, Carbon or Two-tone fuel-tank finishes in Garage. Choices persist independently for each bike. The rider-view preview shows the exact in-game skin; the 3D model preview shows the exterior and selected paint. The extra finish styles are cockpit-only.

### Scenic cockpit and night rendering

The original cockpit now uses a fixed 3:2 aspect ratio and viewport-aware scaling rather than stretching across ultrawide screens. Opaque, extended sleeve contours, animated mirror lane markings, irregular instanced pine branches, detailed truck cargo doors, multi-scale asphalt texture and softer night halos improve visual consistency. The existing controls, route, garage and collision rules are unchanged.

The original glove artwork stays attached to the handlebars. Missing outer forearm texture is continued from the source sleeves, and the cockpit is anchored below the viewport during lean to prevent gaps.

### Full-bike garage preview

The garage opens in full-bike 3D view. Inspect every motorcycle with automatic rotation or drag to orbit (left/right arrows on desktop). Use the expand icon to hide the setup panel for a larger preview; Escape or the restore icon returns to the garage. The camera fits the rotating mesh bounds and the available viewport, including portrait and landscape phone layouts. First-person Rider view remains available.
