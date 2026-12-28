# Forest Rider 🏍️

Forest Rider is an original first-person motorcycle racing game set on an endless forest highway. Dodge traffic, use nitro, and try to beat your personal best.

## 🎮 Live game

**[Play Forest Rider on Vercel](https://neon-rider-livid.vercel.app/)**

## Features

- First-person motorcycle cockpit, working speedometer and mirrors
- Procedural WebGL highway, traffic, detailed vehicles and GPU-instanced scenery
- Day/night mode, headlights, emissive lights, procedural PBR textures and road reflections
- Atmospheric haze, particle effects, contact shadows and speed-dependent motion trails
- Original racing music, synthesized engine sound and browser voice announcements
- Mobile slide-to-steer and touch controls, fullscreen and landscape orientation request
- High and performance graphics settings; Canvas fallback for browsers without WebGL
- Pause, resume, exit confirmation, animated results, earned XP and local records

## Controls

| Action | Desktop | Mobile |
| --- | --- | --- |
| Steer | Left/right arrows or A/D | Slide or arrow buttons |
| Brake | S or down arrow | Brake icon |
| Nitro | Space | Lightning icon |
| Pause | P / pause icon | Pause icon |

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
