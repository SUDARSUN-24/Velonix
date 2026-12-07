# Velonix Customs: 3D Car Showroom and Configurator

[![Tests](https://github.com/SUDARSUN-24/Velonix/actions/workflows/test.yml/badge.svg)](https://github.com/SUDARSUN-24/Velonix/actions/workflows/test.yml)

An interactive 3D vehicle customization platform that allows users to design and visualize vehicles in real-time.

**Live demo: [velonixsun.vercel.app](https://velonixsun.vercel.app)**

| | |
| --- | --- |
| **What it is** | A 3D vehicle showroom and configurator in the browser, with a synthesised engine sound for each vehicle |
| **Live demo** | https://velonixsun.vercel.app |
| **Case study** | https://sudasun.vercel.app/work/velonix |
| **Stack** | HTML, CSS and JavaScript, Three.js r160, Lenis, Web Audio API with an AudioWorklet |
| **Run it** | No build step. Serve the folder with any static server, for example `npx serve .`, and open the address it prints |
| **Tests** | `npm ci --prefix tests`, then `node --test tests/engine-audio.test.cjs tests/browser.test.cjs` (55 tests). They run on GitHub Actions for every push |
| **What I built** | I built all of it myself: the design, the 3D scenes, the configurator, the engine sound and the tests |

![Velonix demo: live 3D showroom, model switching, revving in the Engine Room and the configurator](screenshots/demo.gif)

*Live 3D hero → drag to rotate and switch models → rev it in the Engine Room, crank the volume to MAX, flash the lights and do a burnout → open the vehicle in the configurator.*

## Overview
Velonix is a futuristic web-based configurator where users can:
- Select different vehicle models
- Customize colors, wheels, and engine types
- View real-time price updates
- Interact with a dynamic 3D environment

The home page is a live 3D showroom: the same Three.js studio that powers the configurator runs full-screen behind the page and the camera glides to a new angle for each section. It introduces the studio and has an **Engine Room** where you can rev each vehicle; all customizing happens in the configurator (the Lab).

This project demonstrates front-end development, UI/UX design, and 3D rendering using JavaScript.

---

## Tech Stack

- HTML5
- CSS3
- JavaScript (ES6)
- Three.js r160 (3D Rendering, self-hosted in `lib/`)
- Lenis 1.1.13 (smooth scrolling, self-hosted in `lib/`)
- Font Awesome (Icons)

---

## Features

- Real-time vehicle customization
- Multiple vehicle types (cars, bikes, trucks, and SUVs)
- Fourteen vehicles, including nine special editions: **Raijin GT-R** (twin-turbo JDM legend), **Stallion 427** (fastback muscle car with hood scoop and racing stripes), **Zenith LM** (Le Mans-style hypercar with a shark fin), **Kestrel WRX-R** (gravel rally hatch with a light pod, roof scoop and mud flaps) **Kitsune 20B** (rotary drift coupe), **Vesuvio V12** (Italian V12 berlinetta), **Ostwind GT** (German grand tourer), **Falke ST6** (German sports saloon) and **Basalt 4x4** (luxury off-roader with side pipes and a spare wheel). They are original designs inspired by famous car types, with no real brand names or logos, each with its own launch spec
- A different synthesised engine for every vehicle: twin-turbo V8, V12, supercharged V8, diesel, straight-six, big-block V8, V10 with a race gearbox whine, a turbo boxer-four with anti-lag bangs, a twin-rotor rotary, a screaming naturally aspirated V12, a crackling hot-V V8, a high-revving straight-six, a side-exit off-roader V8 and a superbike four
- Dynamic pricing system
- Live performance stats (speed, acceleration, handling)
- Live 3D home page: drag to rotate, switch models, scroll-driven camera
- Engine Room: a per-cylinder engine synth. The starter cranks, the engine catches, revs keep climbing without a limiter and it crackles on lift-off. Each vehicle sounds different: cross-plane V8 burble with turbo flutter, screaming V12, supercharger whine, diesel clatter with a blow-off hiss, high-revving inline-4. Volume goes up to MAX, plus horn, headlight flash and burnout
- Sound check in the Lab: start your build and rev it; the power core (combustion, Ion Drive whine, Dark Matter drone) and the exhaust option change the sound
- Signature looks (six one-click themes), Surprise me, undo/redo and reset
- Hover a colour to try it on the car; any custom colour by picker or hex
- My Garage: save builds on your device, share a link to the exact build, export a branded image
- Keyboard shortcuts in the Lab (press `?`)
- The vehicle on screen opens straight in the configurator
- Interactive 3D rendering with orbit controls, interior views and materialize effects
- Dark and light themes shared across pages
- Responsive design

---

## Screenshots

### Home: live 3D showroom

![Velonix home page with a live 3D car](screenshots/home.jpg)

### Engine Room
Hold to accelerate (or press Space): revs and speed keep climbing with no rev limiter or speed cap. The tachometer expands as needed. Lift off to coast and hear the crackle, or turn the volume all the way to MAX. Horn (H), Flash (F) and Burnout (B) make the 3D car react: the headlights blink, the driven wheels break traction and the camera shakes with the revs. All vehicles roll their wheels at their road speed, with tyre radius taken into account; the floor, neon streaks and dust move past as you accelerate. Both Home and the Lab show live speed in km/h.

The engine sound is synthesized live in an AudioWorklet (`engine-audio.js`). Every cylinder firing is a pressure pulse sent down tuned exhaust pipes; a cross-plane V8 splits its pulses unevenly across two banks, which gives it the burble. On top of that are intake roar, turbo whistle and compressor flutter, supercharger whine, diesel clatter, the starter motor, tuned firing harmonics, overrun pops and a short garage reverb.

| Revving | Volume at MAX + burnout |
|---------|-------------------------|
| ![Engine Room revving with exhaust crackle](screenshots/engine.jpg) | ![Engine Room at max volume during a burnout](screenshots/engine-max.jpg) |

### About and the Lab

| About | The Lab |
|-------|---------|
| ![About section](screenshots/about.jpg) | ![The Lab section](screenshots/lab.jpg) |

### 3D Configurator Lab
Paint, wheels, lighting, interior and engine options with live pricing and performance stats. Step through the tabs with Back / Next, pick a signature look, hover colours to preview them, then start the engine in the Power tab to hear your build and accelerate with unlimited revs. Wheels, body movement and the moving road follow your speed. The Summary tab saves builds to My Garage, copies a share link and exports an image.

![3D configurator](screenshots/configurator.jpg)

### Light Theme
The theme choice is shared between the home page and the configurator.

![Home page in light theme](screenshots/home-light.jpg)

### Mobile

<p align="center"><img src="screenshots/mobile.jpg" alt="Home page on mobile" width="520"></p>

---

## Live Demo

**[velonixsun.vercel.app](https://velonixsun.vercel.app)**, deployed on Vercel from the `main` branch.

| Page | Link |
|------|------|
| Home | [velonixsun.vercel.app](https://velonixsun.vercel.app) |
| Configurator | [velonixsun.vercel.app/customize.html](https://velonixsun.vercel.app/customize.html) |

---

## Project Structure
```
velonix-car-configurator/
│── index.html        # Home: live 3D showroom, About, Engine Room, Lab intro
│── customize.html    # 3D configurator lab page (?showroom=1 = canvas-only mode used by Home)
│── lab.css           # Lab styles
│── lab.js            # Lab logic: Three.js scene, options, pricing, garage, sound check (ES module)
│── site.css          # Home page styles
│── site.js           # Home page logic: drives the embedded 3D studio and the Engine Room
│── engine-audio.js   # Engine sound synth (AudioWorklet) and rev model, shared by Home and the Lab
│── customcar1.webp   # Poster shown if WebGL is unavailable (.jpg fallback)
│── favicon.svg       # Site icon
│── lib/              # Self-hosted Three.js (core + the add-ons the Lab uses) and Lenis, with their licences
│── tests/            # Engine audio tests + browser smoke tests (see Testing)
└── screenshots/      # README screenshots
```


---

## Testing

```bash
npm ci --prefix tests                                   # one-off: installs puppeteer-core
node --test tests/engine-audio.test.cjs tests/browser.test.cjs
```

- **Engine audio:** renders every engine offline and checks the rev model.
- **Browser smoke tests:** start Home and the Lab in headless Chrome or Edge. They check that the 3D studio boots, that shared links open the right vehicle, that the Lab shows an error instead of hanging when Three.js can't load, and that Home still works without WebGL. Set `CHROME_PATH` to choose the browser; the tests are skipped if none is found.
- GitHub Actions runs both on every push to `main` and on every pull request.

---

## What I Learned

- Working with 3D graphics using Three.js  
- Managing application state in JavaScript  
- Building interactive UI components  
- Driving an embedded 3D scene from page scroll  
- Synthesizing engine sound with the Web Audio API and an AudioWorklet

---

## Future Improvements

- Backend integration for real orders
- User authentication system
- Database for storing builds
- Improved mobile responsiveness

---

## Author

Sudasun
- GitHub: https://github.com/SUDARSUN-24

---

## License
All rights reserved. Reuse needs my written permission. See [LICENSE](LICENSE).

## Validation

Run `node --test tests/engine-audio.test.cjs` to check uncapped acceleration, coasting, all power cores, and AudioWorklet output at extreme revs.
