// Velonix Home (index.html): drives the live 3D studio behind the page.
// The studio is customize.html?showroom=1 in a same-origin iframe; its window.velonix API
// moves the camera (show/nudge/scrub/kick), swaps vehicles and runs the wheels. Customizing stays in the Lab.
(() => {
  const root = document.documentElement;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // phones, and tablets held upright, stack the copy above the vehicle (matches site.css)
  const stacked = matchMedia('(max-width: 760px), (max-width: 1100px) and (orientation: portrait)');
  const isMobile = () => stacked.matches;
  const fmt = n => '$' + Math.round(n).toLocaleString('en-US');
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  };

  // Kept here too so the page (and the Engine Room) works before or without the 3D studio.
  // Stats are the Lab's standard spec (carModels + perf() in lab.js); keep them in step if those change.
  const MODELS = {
    spectre:  { name: 'Velonix Spectre',    short: 'Spectre',  type: 'car',   eyebrow: 'Grand Touring Coupé', price: 85000,  hp: 510, zero: 3.9, top: 290 },
    vortex:   { name: 'Apex Vortex',        short: 'Vortex',   type: 'car',   eyebrow: 'Mid-Engine Hypercar', price: 250000, hp: 820, zero: 2.6, top: 340 },
    // special editions: price and stats are for their launch spec
    raijin:   { name: 'Raijin GT-R',        short: 'Raijin',   type: 'car',   eyebrow: 'Twin-Turbo Street Legend', price: 160000, hp: 640, zero: 2.9, top: 313 },
    stallion: { name: 'Stallion 427',       short: 'Stallion', type: 'car',   eyebrow: 'Fastback Muscle Car', price: 115000, hp: 720, zero: 3.4, top: 295 },
    zenith:   { name: 'Zenith LM',          short: 'Zenith',   type: 'car',   eyebrow: 'Le Mans Hypercar',    price: 1850000, hp: 1050, zero: 2.3, top: 367 },
    kestrel:  { name: 'Kestrel WRX-R',      short: 'Kestrel',  type: 'car',   eyebrow: 'Gravel Rally Hatch',  price: 90000, hp: 410, zero: 3.1, top: 229 },
    kitsune:  { name: 'Kitsune 20B',        short: 'Kitsune',  type: 'car',   eyebrow: 'Rotary Drift Coupe',  price: 108000, hp: 520, zero: 3.3, top: 279 },
    vesuvio:  { name: 'Vesuvio V12',        short: 'Vesuvio',  type: 'car',   eyebrow: 'Italian V12 Berlinetta', price: 320000, hp: 800, zero: 2.9, top: 340 },
    ostwind:  { name: 'Ostwind GT',         short: 'Ostwind',  type: 'car',   eyebrow: 'German Grand Tourer', price: 180000, hp: 730, zero: 3.2, top: 316 },
    falke:    { name: 'Falke ST6',          short: 'Falke',    type: 'car',   eyebrow: 'German Sports Saloon', price: 133000, hp: 620, zero: 3.4, top: 305 },
    basalt:   { name: 'Basalt 4x4',         short: 'Basalt',   type: 'car',   eyebrow: 'Luxury Off-Roader',   price: 178000, hp: 585, zero: 4.5, top: 220 },
    behemoth: { name: 'Cyberdyne Behemoth', short: 'Behemoth', type: 'car',   eyebrow: 'Performance SUV',     price: 110000, hp: 625, zero: 4.1, top: 250 },
    hauler:   { name: 'Cyber Hauler',       short: 'Hauler',   type: 'truck', eyebrow: 'Long-Haul Tractor',   price: 150000, hp: 650, zero: 0,   top: 120 },
    titan:    { name: 'Titan Edge Bike',    short: 'Titan',    type: 'bike',  eyebrow: 'Superbike',           price: 45000,  hp: 210, zero: 3.1, top: 303 }
  };
  const ORDER = Object.keys(MODELS);

  // Camera goals per section (see driveShowroom in customize.html). x/y slide the vehicle across the screen.
  // span = share of the screen width beside the chapter's text that the vehicle is framed into
  const PRESETS = {
    hero:   { az: 0.85, el: 0.23, dist: 1.14, ty: 0, x: 0.23, y: 0.08, span: 0.55, drift: 0.1 },
    about:  { az: 1.2,  el: 0.24, dist: 1.08, ty: 0, x: 0.2,  y: 0,    span: 0.6,  drift: 0.05 },
    engine: { az: 0.5,  el: 0.07, dist: 1.22, ty: 0, x: -0.21, y: 0.02, span: 0.58, drift: 0.03 },
    lab:    { az: -2.3, el: 0.2,  dist: 1.1,  ty: 0, x: 0.26, y: 0,    span: 0.5,  drift: 0.08 }
  };
  const MOBILE = {
    hero: { x: 0, y: 0.15, dist: 1, span: 1 },
    about: { x: 0, y: -0.2, dist: 1.1, span: 1 }, engine: { x: 0, y: -0.3, dist: 1.6, span: 1 }, lab: { x: 0, y: -0.22, dist: 1.15, span: 1 }
  };
  const TYPE_DIST = { bike: 1.3, truck: 1.12 };  // the bike's fit radius is tall for its length, the truck's cab is tall: pull back a little
  const RAIL_MS = 9000;

  let V = null;               // studio API once ready
  let modelId = 'spectre';
  let chapter = 'hero';
  let railP = 0, railStopped = reduce;

  /* ---------- split text ---------- */
  $$('.split-text').forEach(el => {
    const parent = el.closest('.hero-title') || el;
    const start = parent._ci || 0;
    let i = 0;
    const text = el.textContent;
    // words stay unbreakable so lines only wrap between them
    el.innerHTML = text.split(' ').map(w => `<span class="word">${[...w].map(ch => `<span class="char" style="--ci:${start + i++}">${ch}</span>`).join('')}</span>`).join('<span class="space"> </span>');
    parent._ci = start + i + 3;
    el.setAttribute('aria-label', text);
  });

  /* ---------- theme ---------- */
  const toggle = $('[data-theme-toggle]');
  function paintToggle() {
    const light = root.dataset.theme === 'light';
    toggle.setAttribute('aria-pressed', String(light));
    toggle.title = light ? 'Switch to dark theme' : 'Switch to light theme';
    toggle.innerHTML = `<span aria-hidden="true">${light ? '☾' : '☼'}</span><span class="theme-label">${light ? 'Dark' : 'Light'}</span>`;
  }
  paintToggle();
  toggle.addEventListener('click', () => {
    const light = root.dataset.theme !== 'light';
    root.dataset.theme = light ? 'light' : 'dark';
    try { localStorage.setItem('velonix-theme', root.dataset.theme); } catch (e) {}
    document.cookie = 'velonix-theme=' + root.dataset.theme + '; path=/; max-age=31536000; SameSite=Lax';
    paintToggle();
    if (V) { V.theme(light); applyChapter(chapter); }
  });
  const themeEnv = () => root.dataset.theme === 'light' ? 1 : 0;

  /* ---------- smooth scroll ---------- */
  const lenis = window.Lenis && !reduce ? new Lenis({ lerp: 0.09, smoothWheel: true }) : null;
  if (lenis) lenis.stop();
  $$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
    const id = a.getAttribute('href');
    const target = id === '#top' ? 0 : $(id);
    if (target === null) return;
    e.preventDefault();
    if (lenis) lenis.scrollTo(target, { duration: 1.5 });
    else if (target === 0) scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
    else target.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
  }));

  /* ---------- boot ---------- */
  const bootBar = $('.boot-bar span'), bootPct = $('[data-boot-pct]'), bootStep = $('[data-boot-step]');
  const bootStart = performance.now();
  let booted = false, bootRaf;
  function bootTick(now) {
    const t = (now - bootStart) / 1000, pct = V ? 100 : 90 * (1 - Math.exp(-t / 2.2));
    bootBar.style.transform = `scaleX(${pct / 100})`;
    bootPct.textContent = Math.round(pct) + '%';
    bootStep.textContent = V ? 'Studio online' : pct < 30 ? 'Linking 3D studio' : pct < 60 ? 'Compiling shaders' : pct < 82 ? 'Building vehicle' : 'Materializing';
    if (!booted && !V) bootRaf = requestAnimationFrame(bootTick);
  }
  bootRaf = requestAnimationFrame(bootTick);
  function endBoot() {
    if (booted) return;
    booted = true;
    cancelAnimationFrame(bootRaf);
    root.classList.remove('booting');
    root.classList.add('go');
    if (lenis) lenis.start();
  }
  // Slow device or no WebGL: show the poster and let the page through; the studio fades in if it arrives later
  const bootTimeout = setTimeout(() => { if (!V) { root.classList.add('no3d'); endBoot(); } }, 9000);

  /* ---------- studio bridge ---------- */
  const frame = $('#studio');
  function studioApi() { try { const v = frame.contentWindow.velonix; return v && v.ready ? v : null; } catch (e) { return null; } }
  function onReady() {
    if (V) return;
    V = studioApi(); if (!V) return;
    clearTimeout(bootTimeout);
    root.classList.remove('no3d');
    root.classList.add('studio-ready');
    if (V.state.model.id !== modelId) V.setModel(V.models.find(m => m.id === modelId));
    updateHud(true); applyChapter(chapter);
    bootTick(performance.now());
    setTimeout(endBoot, 450);
  }
  function onFail() { clearTimeout(bootTimeout); root.classList.add('no3d'); endBoot(); }
  addEventListener('message', e => {
    if (e.origin !== location.origin || !e.data) return;
    if (e.data.velonix === 'ready') onReady();
    else if (e.data.velonix === 'error') onFail();
  });
  frame.addEventListener('load', () => { if (studioApi()) onReady(); });

  function applyChapter(name) {
    if (!V) return;
    const p = Object.assign({}, PRESETS[name], isMobile() ? MOBILE[name] : null);
    // beside a chapter panel, frame the vehicle into the space the panel actually leaves
    const panel = !isMobile() && name !== 'hero' && $(`.chapter[data-chapter="${name}"] .panel`);
    if (panel) {
      const r = panel.getBoundingClientRect(), vw = innerWidth, left = panel.closest('.chapter').dataset.side !== 'right';
      const a = left ? r.right + 12 : 12, b = left ? vw - 56 : r.left - 12;
      if (b - a > vw * 0.25) { p.x = (a + b) / 2 / vw - 0.5; p.span = (b - a) / vw; }
    }
    if (p.dist) p.dist *= TYPE_DIST[MODELS[modelId].type] || 1;
    V.show(p);
    V.set(EN.busy() ? { env: themeEnv() } : { env: themeEnv(), lights: 'drl', drive: false });
  }

  /* ---------- text effects ---------- */
  const GLYPHS = '<>/\\[]{}=+*#_-01ABCDEFXV';
  function decode(el, text) {
    cancelAnimationFrame(el._dec);
    if (reduce) { el.textContent = text; return; }
    const start = performance.now(), dur = 420 + text.length * 22;
    const step = now => {
      const p = Math.min(1, (now - start) / dur);
      el.textContent = p < 1 ? [...text].map((c, i) => c === ' ' || i / text.length < p * 1.2 - 0.15 ? c : GLYPHS[(Math.random() * GLYPHS.length) | 0]).join('') : text;
      if (p < 1) el._dec = requestAnimationFrame(step);
    };
    el._dec = requestAnimationFrame(step);
  }
  function countTo(el, value, format = v => Math.round(v)) {
    if (el._val === value) return;
    cancelAnimationFrame(el._cnt);
    const from = el._val ?? 0, start = performance.now();
    el._val = value;
    if (reduce) { el.textContent = format(value); return; }
    const step = now => {
      const p = Math.min(1, (now - start) / 800), e = 1 - Math.pow(1 - p, 3);
      el.textContent = format(from + (value - from) * e);
      if (p < 1) el._cnt = requestAnimationFrame(step);
    };
    el._cnt = requestAnimationFrame(step);
  }
  const oneDp = v => v ? v.toFixed(1) : '—';

  /* ---------- hero HUD + model rail ---------- */
  function updateHud(first) {
    // Without the studio (still loading, or no WebGL) fall back to the standard-spec stats above.
    // The very first call skips this: the markup already shows the Spectre.
    if (V || !first) {
      const m = V ? V.state.model : MODELS[modelId], p = V ? V.perf() : m;
      const nameEl = $('[data-hud="name"]');
      if (first) nameEl.textContent = m.name; else decode(nameEl, m.name);
      decode($('[data-hud="eyebrow"]'), m.eyebrow);
      nameEl.classList.remove('glitch'); void nameEl.offsetWidth; nameEl.classList.add('glitch');
      countTo($('[data-hud="hp"]'), p.hp);
      countTo($('[data-hud="zero"]'), p.zero, oneDp);
      countTo($('[data-hud="top"]'), p.top);
      countTo($('[data-hud="price"]'), p.price ?? m.price, fmt);  // the studio's price includes a special edition's launch spec
    }
    $$('[data-model-short]').forEach(el => el.textContent = MODELS[modelId].short);
    $$('.model-rail button').forEach(b => b.setAttribute('aria-selected', String(b.dataset.model === modelId)));
    // keep the chosen card in view when the rail scrolls sideways (sideways only: never moves the page)
    const rail = $('.model-rail'), act = $('.model-rail [aria-selected="true"]');
    if (rail) rail.classList.toggle('scrolls', rail.scrollWidth > rail.clientWidth + 1);  // fade the cut-off edges
    if (rail && act && rail.scrollWidth > rail.clientWidth + 1) {
      rail.scrollTo({ left: act.offsetLeft - (rail.clientWidth - act.offsetWidth) / 2, behavior: reduce || first ? 'auto' : 'smooth' });
    }
    EN.onModel();
  }
  function setModel(id) {
    if (id === modelId) return;
    modelId = id;
    railP = 0;
    if (V) V.setModel(V.models.find(m => m.id === id));
    updateHud(false); applyChapter(chapter);
  }
  $$('.model-rail button').forEach(b => b.addEventListener('click', () => { railStopped = true; setModel(b.dataset.model); }));

  /* ---------- Engine Room: free-rev the engine, crackle on lift-off, horn, light flash, burnout ---------- */
  const EN = (() => {
    const box = $('[data-engine]');
    const q = k => $(`[data-en-${k}]`, box);
    const btn = q('rev'), needle = q('needle'), limitLight = q('limit'), pops = q('pops'), vol = q('vol');
    const ENGINES = VelonixAudio.ENGINES;  // shared with the Lab (engine-audio.js)
    const SEGMENTS = 18;
    let eng = ENGINES[modelId];
    const sim = new VelonixAudio.Sim(eng);
    sim.onPop = strength => { if (!reduce || Math.random() < 0.3) popText(strength > 0.7); };
    let peak = 0, burn = 0, level = 0, gaugeMax = eng.max;
    let volume = store.get('velonix-volume', 70);

    meter();
    function meter() {
      const m = q('meter');
      m.innerHTML = Array.from({ length: SEGMENTS }, (_, i) => `<i class="${i >= SEGMENTS - 3 ? 'r' : i >= SEGMENTS - 7 ? 'a' : ''}"></i>`).join('');
    }
    const segs = $$('[data-en-meter] i', box);

    function buildGauge(M = eng.max) {
      gaugeMax = M;
      const pt = (r, rad) => { const a = Math.PI * (1 - r / M); return [100 + rad * Math.cos(a), 110 - rad * Math.sin(a)]; };
      const [x0, y0] = pt(eng.limit, 80), [x1, y1] = pt(M, 80);
      q('red').setAttribute('d', `M${x0.toFixed(1)} ${y0.toFixed(1)} A80 80 0 0 1 ${x1.toFixed(1)} ${y1.toFixed(1)}`);
      let h = '';
      const step = M === eng.max ? eng.step : M / 10;
      for (let v = 0; v <= M; v += step) {
        const [a0, b0] = pt(v, 72), [a1, b1] = pt(v, 80), [tx, ty] = pt(v, 60), k = v / 1000;
        h += `<line x1="${a0.toFixed(1)}" y1="${b0.toFixed(1)}" x2="${a1.toFixed(1)}" y2="${b1.toFixed(1)}"></line><text x="${tx.toFixed(1)}" y="${(ty + 3).toFixed(1)}">${Number.isInteger(k) ? k : k.toFixed(1)}</text>`;
      }
      q('ticks').innerHTML = h;
    }

    /* sound: the engine itself is the per-cylinder synth in engine-audio.js; tyre screech and horn live here.
       Everything goes volume -> compressor -> limiter so MAX is loud without clipping. */
    const sound = {
      ctx: null,
      init() {
        if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
        const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
        const c = this.ctx = new AC();
        this.master = c.createGain(); this.master.gain.value = 0;
        const comp = c.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 6; comp.attack.value = 0.004; comp.release.value = 0.2;
        const limit = c.createDynamicsCompressor(); limit.threshold.value = -2; limit.knee.value = 0; limit.ratio.value = 20; limit.attack.value = 0.001; limit.release.value = 0.08;
        this.master.connect(comp); comp.connect(limit); limit.connect(c.destination);
        VelonixAudio.create(c).then(e => {
          if (!e) return;
          this.engine = e; e.output.connect(this.master);
          e.setProfile(eng.sound, eng); sim.attach(e);
        });
        const buf = c.createBuffer(1, c.sampleRate, c.sampleRate), d = buf.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
        const src = c.createBufferSource(); src.buffer = buf; src.loop = true;
        this.screechF = c.createBiquadFilter(); this.screechF.type = 'bandpass'; this.screechF.Q.value = 7;
        this.screech = c.createGain(); this.screech.gain.value = 0;
        src.connect(this.screechF); this.screechF.connect(this.screech); this.screech.connect(this.master); src.start();
        this.setVolume();
      },
      setVolume() { if (this.ctx) this.master.gain.setTargetAtTime(Math.pow(volume / 100, 1.6) * 2.2, this.ctx.currentTime, 0.05); },
      profile() { if (this.engine) this.engine.setProfile(eng.sound, eng); },
      update() {
        if (!this.ctx) return;
        const t = this.ctx.currentTime;
        this.screech.gain.setTargetAtTime(burn > 0 ? 0.3 : 0, t, 0.08);
        this.screechF.frequency.setTargetAtTime(2300 + Math.sin(t * 11) * 600, t, 0.05);
      },
      horn(on) {
        const c = this.ctx; if (!c) return;
        const t = c.currentTime;
        if (on && !this.hornNodes) {
          const type = MODELS[modelId].type, tones = { car: [415, 523], truck: [185, 233, 277], bike: [554, 698] }[type];
          const g = c.createGain(), lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2600;
          g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.2, t + 0.02);
          const os = tones.map(fr => { const o = c.createOscillator(); o.type = type === 'truck' ? 'sawtooth' : 'square'; o.frequency.value = fr; o.connect(lp); o.start(); return o; });
          lp.connect(g); g.connect(this.master);
          this.hornNodes = { g, os };
        } else if (!on && this.hornNodes) {
          const { g, os } = this.hornNodes; this.hornNodes = null;
          g.gain.setTargetAtTime(0, t, 0.03); os.forEach(o => o.stop(t + 0.25));
        }
      }
    };

    function label(text, icon) { btn.innerHTML = `<i class="fas ${icon}"></i> <span>${text}</span>`; }
    function paintVolume() {
      vol.value = volume;
      vol.style.setProperty('--v', volume + '%');
      q('volval').textContent = volume >= 100 ? 'MAX' : volume;
      q('volicon').className = 'fas ' + (volume === 0 ? 'fa-volume-xmark' : volume < 45 ? 'fa-volume-low' : 'fa-volume-high');
      box.classList.toggle('maxed', volume >= 100);
    }
    vol.addEventListener('input', () => { volume = +vol.value; store.set('velonix-volume', volume); paintVolume(); sound.init(); sound.setVolume(); });
    paintVolume();

    function start() {
      sim.start();
      box.classList.add('running');
      label('Hold to accelerate', 'fa-gauge-high');
      if (V) V.set({ lights: 'on' });
    }
    function stop() {
      sim.stop();
      if (burn > 0) endBurnout();
      sound.horn(false);
      box.classList.remove('running');
      btn.classList.remove('held');
      $$('[data-en-act]', box).forEach(b => b.classList.remove('on'));
      label('Start & rev', 'fa-power-off');
      if (V) { V.set({ lights: 'drl', drive: false }); V.kick({ dist: 1, el: 0, shake: 0, speed: 0 }); }
    }
    function press() {
      sound.init();
      if (!sim.started) start();
      sim.throttle(true);
      btn.classList.add('held');
    }
    function release() {
      sim.throttle(false);
      btn.classList.remove('held');
      sound.init();
    }

    function popText(big) {
      if (pops.childElementCount > 5) return;
      const w = ['POP', 'BANG', 'CRACK', 'BRAP'][(Math.random() * 4) | 0];
      const el = document.createElement('span');
      el.textContent = w;
      el.style.cssText = `left:${10 + Math.random() * 80}%;top:${10 + Math.random() * 55}%;--r:${(Math.random() * 40 - 20).toFixed(0)}deg;--s:${big ? 1.25 : 0.9}`;
      pops.appendChild(el);
      setTimeout(() => el.remove(), 650);
    }

    let flashing = 0;
    function flash() {
      if (!V || flashing) return;
      const base = sim.started ? 'on' : 'drl';
      ['off', 'on', 'off', 'on', 'off', base].forEach((l, i) => { flashing++; setTimeout(() => { flashing--; V.set({ lights: l }); }, i * 95); });
    }
    function burnout() {
      sound.init();
      if (!sim.started) start();
      burn = 2.8;
      sim.burnout = true;
      $('[data-en-act="burnout"]', box).classList.add('on');
    }
    function endBurnout() {
      burn = 0;
      sim.burnout = false;
      sim.crackle = 0.9;
      $('[data-en-act="burnout"]', box).classList.remove('on');
    }
    function act(name, down) {
      if (name === 'horn') {
        sound.init();
        sound.horn(down);
        $('[data-en-act="horn"]', box).classList.toggle('on', down);
      } else if (down && name === 'flash') flash();
      else if (down && name === 'burnout' && burn <= 0) burnout();
    }

    btn.addEventListener('pointerdown', e => { e.preventDefault(); btn.setPointerCapture(e.pointerId); press(); });
    btn.addEventListener('pointerup', release);
    btn.addEventListener('pointercancel', release);
    btn.addEventListener('lostpointercapture', release);
    btn.addEventListener('contextmenu', e => e.preventDefault());
    $$('[data-en-act]', box).forEach(b => {
      const name = b.dataset.enAct;
      b.addEventListener('pointerdown', e => { e.preventDefault(); if (name === 'horn') b.setPointerCapture(e.pointerId); act(name, true); });
      if (name === 'horn') ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(t => b.addEventListener(t, () => act('horn', false)));
      b.addEventListener('contextmenu', e => e.preventDefault());
      b.addEventListener('keydown', e => { if (e.code === 'Enter') { e.preventDefault(); if (!e.repeat) act(name, true); } });
      b.addEventListener('keyup', e => { if (e.code === 'Enter') act(name, false); });
    });
    $$('[data-en-pick]', box).forEach(b => b.addEventListener('click', () => setModel(b.dataset.enPick)));

    // keyboard while the section is on screen: Space revs, H horn, F flash, B burnout
    const KEYS = { KeyH: 'horn', KeyF: 'flash', KeyB: 'burnout' };
    addEventListener('keydown', e => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || (chapter !== 'engine' && !box.contains(document.activeElement))) return;
      if (e.target.closest('textarea, input:not([type=range])')) return;
      if (e.code === 'Space') {
        if (e.target.closest('a, button, input') && !box.contains(e.target)) return;
        e.preventDefault(); press();
      } else if (KEYS[e.code]) act(KEYS[e.code], true);
    });
    addEventListener('keyup', e => {
      if (e.code === 'Space') release();
      if (e.code === 'KeyH') act('horn', false);
    });

    // Mobile browsers only unlock audio on pointerup/touchend/keydown, so open it on the first such gesture anywhere
    const unlock = () => { sound.init(); ['pointerup', 'touchend', 'keydown'].forEach(t => removeEventListener(t, unlock, true)); };
    ['pointerup', 'touchend', 'keydown'].forEach(t => addEventListener(t, unlock, true));
    // rAF stops in a background tab, so switch the engine off with it
    document.addEventListener('visibilitychange', () => { if (document.hidden) { stop(); sim.park(); if (V) V.motion(null); if (sound.ctx) sound.ctx.suspend(); } });

    function tick(dt) {
      if (sim.started && chapter !== 'engine') stop();
      if (burn > 0) {
        burn -= dt;
        if (burn <= 0) endBurnout();
      }
      sim.step(dt);
      const rpm = sim.rpm, started = sim.started;
      peak = Math.max(peak, rpm);

      const frac = rpm / eng.limit;
      level += ((started ? (volume / 100) * (0.28 + 0.72 * Math.min(1, frac)) : 0) - level) * Math.min(1, dt * 10);
      sound.update();

      if (rpm > gaugeMax * 0.94) buildGauge(Math.ceil(rpm / eng.max) * eng.max * 2);
      needle.setAttribute('transform', `rotate(${(rpm / gaugeMax * 180 - 90).toFixed(2)} 100 110)`);
      limitLight.classList.toggle('on', rpm > eng.limit);
      q('speed').textContent = Math.round(sim.speed * 3.6).toLocaleString('en-US');
      q('rpm').textContent = Math.round(rpm / 10) * 10;
      q('peak').textContent = Math.round(peak / 10) * 10;
      const lit = Math.round(level * SEGMENTS);
      segs.forEach((s, i) => s.classList.toggle('on', i < lit));
      box.style.setProperty('--throb', (level * Math.min(1.5, frac)).toFixed(3));

      if (V) {
        V.motion(chapter === 'engine' && (started || rpm > 0 || sim.speed > 0) ? sim.motion() : null);
        if (started) V.kick(reduce ? {} : { shake: Math.pow(Math.min(1.5, frac), 1.7) * 0.012 + (burn > 0 ? 0.008 : 0), dist: 1 + Math.min(1, sim.speed / 100) * 0.12 });
      }
    }

    buildGauge();
    label('Start & rev', 'fa-power-off');
    return {
      tick,
      busy: () => sim.started,
      onModel() {
        const next = ENGINES[modelId];
        if (next !== eng) {
          if (burn > 0) endBurnout();
          sim.configure(next);
          eng = next; peak = 0;
          sound.profile();
          sound.horn(false);
        }
        buildGauge();
        q('model').textContent = MODELS[modelId].name;
        q('spec').textContent = `${eng.label} · unlimited revs`;
        $$('[data-en-pick]', box).forEach(b => b.classList.toggle('on', b.dataset.enPick === modelId));
      }
    };
  })();

  /* ---------- sections ---------- */
  const chapters = $$('.chapter');
  const io = new IntersectionObserver(entries => {
    for (const en of entries) {
      if (!en.isIntersecting) continue;
      const el = en.target, name = el.dataset.chapter;
      if (!el.classList.contains('in')) {
        el.classList.add('in');
        $$('[data-count]', el).forEach(dd => countTo(dd, +dd.dataset.count, v => Math.round(v) + (dd.dataset.suffix || '')));
      }
      if (name === chapter) continue;
      chapter = name;
      document.body.dataset.chapter = name;
      document.body.dataset.side = el.dataset.side || '';
      $$('.rail a').forEach(a => a.classList.toggle('on', a.dataset.for === name));
      $$('.site-nav a').forEach(a => a.classList.toggle('on', a.getAttribute('href') === '#' + name));
      applyChapter(name);
    }
  }, { rootMargin: '-45% 0px -45% 0px' });
  chapters.forEach(c => io.observe(c));
  $('.rail a[data-for="hero"]').classList.add('on');
  updateHud(true);

  let resizeT;
  addEventListener('resize', () => {
    clearTimeout(resizeT);
    resizeT = setTimeout(() => { applyChapter(chapter); const r = $('.model-rail'); r.classList.toggle('scrolls', r.scrollWidth > r.clientWidth + 1); }, 200);
  });

  /* ---------- drag to rotate (hero) ---------- */
  const hero = $('.hero');
  let drag = null;
  hero.addEventListener('pointerdown', e => {
    if (e.button !== 0 || e.target.closest('a, button, .spec-hud, .hero-copy')) return;
    drag = { x: e.clientX, y: e.clientY, touch: e.pointerType === 'touch' };
    railStopped = true;
    hero.classList.add('dragging');
    if (!drag.touch) hero.setPointerCapture(e.pointerId);
  });
  hero.addEventListener('pointermove', e => {
    if (!drag || !V) return;
    V.nudge(e.clientX - drag.x, drag.touch ? 0 : e.clientY - drag.y);
    drag.x = e.clientX; drag.y = e.clientY;
  });
  const endDrag = () => { drag = null; hero.classList.remove('dragging'); };
  hero.addEventListener('pointerup', endDrag);
  hero.addEventListener('pointercancel', endDrag);

  /* ---------- links into the Lab open the vehicle on screen ---------- */
  $$('[data-build-link]').forEach(a => a.addEventListener('click', e => {
    a.href = 'customize.html?model=' + modelId;
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0 || reduce) return;
    e.preventDefault();
    $('.curtain').classList.add('cover');
    setTimeout(() => { location.href = a.href; }, 480);
  }));
  addEventListener('pageshow', e => { if (e.persisted) $('.curtain').classList.remove('cover'); });

  /* ---------- frame loop ---------- */
  const header = $('.site-header'), progress = $('.progress');
  let last = performance.now();
  function loop(now) {
    const dt = Math.min(100, now - last) / 1000; last = now;
    if (lenis) lenis.raf(now);
    const y = scrollY, max = document.documentElement.scrollHeight - innerHeight;
    progress.style.transform = `scaleX(${max > 0 ? y / max : 0})`;
    header.classList.toggle('scrolled', y > 40);
    EN.tick(dt);
    if (V) {
      // gentle scroll-linked orbit inside the current section
      const el = chapters.find(c => c.dataset.chapter === chapter);
      if (el && !reduce) {
        const r = el.getBoundingClientRect();
        const off = (innerHeight / 2 - (r.top + r.height / 2)) / innerHeight;
        V.scrub(Math.max(-0.6, Math.min(0.6, off * 0.45)));
      }
      // hero auto-advances through the lineup until the visitor takes over
      if (chapter === 'hero' && !railStopped && booted && !document.hidden) {
        railP += dt * 1000 / RAIL_MS;
        if (railP >= 1) setModel(ORDER[(ORDER.indexOf(modelId) + 1) % ORDER.length]);
      }
      const active = $('.model-rail [aria-selected="true"]');
      if (active) active.style.setProperty('--p', railStopped ? 1 : Math.min(1, railP));
    }
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);

  $$('[data-year]').forEach(el => el.textContent = new Date().getFullYear());
})();
