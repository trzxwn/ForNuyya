/* =========================================================
   ONE LITTLE LIGHT · New Year 2027
   1. CONFIG      <- ubah teks, tahun, surat, audio di sini
   2. Core        clock, timer, event cleanup
   3. Particles   satu canvas, satu requestAnimationFrame
   4. Audio       synth bawaan, bisa diganti file
   5. Scenes      satu objek per scene
   6. Director    goToScene, transisi, replay
   ========================================================= */

/* Konfigurasi Tailwind CDN (preflight dimatikan, reset ada di style.css) */
if (window.tailwind) window.tailwind.config = { corePlugins: { preflight: false } };

(() => {
  'use strict';

  /* ================= 1. CONFIG ================= */
  const CONFIG = {
    targetYear: 2027,
    portalYears: [2023, 2024, 2025, 2026, 2027],
    subtitle: "Idk what's next, but hope it's kinder, brighter, and full of good surprises.",

    notYetReplies: [
      "That's okay. Some endings need a little more time.",
      "No rush. The new year can wait.",
      "Take a slow breath. The light's not going anywhere.",
      "Still here, still glowing. Whenever ur ready."
    ],

    memories: [
      { word: 'Growth', text: "U're not the same person who started this year. Some changes were so quiet, u almost missed 'em." },
      { word: 'Lessons', text: "Not everything went to plan, but it still taught u what to hold onto and what to let go." },
      { word: 'Memories', text: 'A laugh that made ur stomach hurt. A meal. A late walk home. The little things were the big things.' },
      { word: 'Courage', text: "There were mornings u didn't wanna get up, but u did. That counts. It always did." },
      { word: 'Hope', text: 'Even on the hard days, some part of u kept looking for the light. Keep that part close.' },
      { word: 'New beginnings', text: "U don't need a perfect day to start. One tiny step is a beginning, fr." }
    ],

    /* SURAT RAHASIA: satu string = satu paragraf. Pakai \n untuk baris baru. */
    secretMessage: [
      'Terimakasihhhh Banyakk Bnayakk Banyak sekaliiiiii Sudah Bertahannnn Sejauhh iniiii.',
      'Mau nanggissss............*tapi benerann Akhhhakkk aku sama naylaaa >///< aku 🍀, KAMU TAU',
      'Dimanaaa tahunnn 2026 Paling Sangat VEryy So So Muchhh Berkesannnn Di akuuuu Karnaaa Aku Bisaaa Menjalanii Hidupp Bersama Nuyyaaaa.',
      'Akuu BerHope Kamuuu Kedepannn nyaaa Masalah Yangg kamuu tidak bisa kontrolll Perlahannn Mulaiii Membaikk Yaa karnaa Itu semuaa Diluar kontroll muu Dannn INGETT AJAAA AKUUU ALWAYSS IN YOUR SIDE',
      'Aku agak sedikit kecewa sih pas kamu memendam cerita yang menurut mu itu itu ajaa, Kayak Untukk Penyakit muu Rasa Irii Mu Dll , Aku takut kamu Minder lagi kalo aku nanya/khawatir dan ya kamu tidak jdi bercerita deh Makanyaa Aku cuman Menemani Dan Mendengarkan.',
      'Eh Kamu Kiraaa Itu Hal Yang lumrahh untuk di Normalisaikan????',
      'But sorry kemarin pas kamu cerita begitu aku malah "jawab Coba Kita serumahh" , tapi kalo Beneran bisa yaa GAssss dah asoy 😜, ga berani aku speak up lebih. Truss Aku minta Maafff  AKHIR AKHIR INI kayak ga ngertiin kamu dikit dikit udahh Khawatir Ga Dengerin kamu Ga notice Ga Ngehargain Perasaan mu kamuuu Likee ahghgggggg :) jangan gara gara ini kamu merasa bersalah trus jadi ga enakan',
      'Kalooo kamuu juga butuh pelukannn akuu bisaaa dateng kecualiii di luar pulau untuk saat ini.',
      'MISALKAN KALAU DITANYAA Perasaan Ku Saat Di Hug, Sampe ga bisa nafas aku kaget nyaa kamu tauuuuuu!!!',
      'Dan Jugaaa ImpiannnMuuu Semogaaa Berhasilll. IK ga bakalann semudah Mengetikkk Itu punnn pastii bakalannn capeee bangetttt KAN????',
      'Fyi Cara Mengatasiii Nyaaa LAKUKANNN HALLL-Hall Yangg Enak di Hati muu',
      '#PadahalNailaaSudahTau Jangan Senyummmm senyumm!!!',
      'Takutnyaa Senyuman Mu truss yang Kebawa Ke End Of The World tapii Kalo itu Nuyyaa Sangat Tidak Apa apa.',
      'Apa lagii yaa hmmm , SANKYUUUU Kamu Sudahh Banyak Membantu Aku Apalagi Ketika Downnn , Semoga Aku kedepanya Bisaaa Bener bener Ngebantu Kamuu juga Syangggg Lovely Kluyutttttt Kerennn 💖.',
      'Yeah and then i Hope tahun ini bakalan semuaaa perlahan membaikk meskipun sedikit demi dikit?? , mungkin hanya itu ajaaaa',
      'Loveee U In universe :3'
    ],

    audio: {
      /* Kosongkan = musik sintetis bawaan.
         Untuk memakai lagu sendiri: 'assets/audio/ambient.mp3' */
      ambientFile: 'assets/audio/Kita usahakan rumah itu.mp3',
      effects: {
        door: 'assets/audio/door.mp3',
        bubble: 'assets/audio/bubble.mp3',
        letter: 'assets/audio/surat.mp3'
      },
      volume: 0.6
    }
  };

  /* ================= 2. CORE ================= */
  const $ = (sel, root = document) => root.querySelector(sel);
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const mobile = window.matchMedia('(max-width: 767px), (pointer: coarse)').matches;
  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = list => list[(Math.random() * list.length) | 0];

  /* Waktu hanya berjalan saat tab terlihat, jadi semua timer ikut pause. */
  const clock = { now: 0, last: 0, timers: new Set() };

  function createScope() {
    const timers = new Set();
    const cleanups = [];
    return {
      later(ms, fn) {
        const t = { at: clock.now + ms, fn, owner: timers };
        timers.add(t); clock.timers.add(t);
        return t;
      },
      cancel(t) { if (t) { timers.delete(t); clock.timers.delete(t); } },
      on(target, type, fn, opts) {
        target.addEventListener(type, fn, opts);
        cleanups.push(() => target.removeEventListener(type, fn, opts));
      },
      add(fn) { cleanups.push(fn); },
      dispose() {
        timers.forEach(t => clock.timers.delete(t)); timers.clear();
        cleanups.splice(0).forEach(fn => fn());
      }
    };
  }

  function runTimers() {
    clock.timers.forEach(t => {
      if (t.at <= clock.now && clock.timers.has(t)) {
        clock.timers.delete(t); t.owner.delete(t); t.fn();
      }
    });
  }

  /* ================= 3. PARTICLES ================= */
  const fx = (() => {
    const canvas = $('#fx');
    const ctx = canvas.getContext('2d');
    const density = (mobile ? 0.45 : 1) * (reduced ? 0.3 : 1);
    const MAX = mobile ? 650 : 1500;
    const sprites = {};
    let parts = [], w = 0, h = 0, dirty = false;

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, mobile ? 1.5 : 2);
      w = window.innerWidth; h = window.innerHeight;
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    /* Glow digambar sekali lalu dipakai ulang (jauh lebih ringan dari shadowBlur). */
    function sprite(color) {
      if (!sprites[color]) {
        const c = document.createElement('canvas'); c.width = c.height = 64;
        const g = c.getContext('2d');
        const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
        grad.addColorStop(0, color); grad.addColorStop(0.18, color);
        grad.addColorStop(0.45, color + '55'); grad.addColorStop(1, color + '00');
        g.fillStyle = grad; g.fillRect(0, 0, 64, 64);
        sprites[color] = c;
      }
      return sprites[color];
    }

    function add(p) {
      if (parts.length >= MAX) return;
      parts.push(Object.assign({
        type: 'dot', x: 0, y: 0, vx: 0, vy: 0, g: 0, drag: 1, size: 3, color: '#d9f99d',
        life: Infinity, age: 0, delay: 0, alpha: 1, rot: 0, vr: 0, phase: rand(0, 6.28), twinkle: 0, wrap: false
      }, p));
    }

    /* Latar bergerak: dot, star, leaf */
    function createParticles(type, count, opts = {}) {
      const n = Math.round(count * density);
      for (let i = 0; i < n; i++) {
        const base = { type, x: rand(0, w), y: rand(0, h), wrap: true, color: pick(opts.colors || ['#d9f99d', '#bbf7d0', '#86efac']) };
        if (type === 'leaf') Object.assign(base, { vx: rand(-14, 14), vy: rand(12, 34), size: rand(6, 13), rot: rand(0, 6.28), vr: rand(-0.7, 0.7), alpha: rand(0.45, 0.85) });
        else if (type === 'star') Object.assign(base, { size: rand(1.2, 3.6), twinkle: rand(0.8, 2.4), alpha: rand(0.4, 1) });
        else Object.assign(base, { vx: rand(-7, 7), vy: rand(-16, -3), size: rand(1.5, 5), twinkle: rand(0.4, 1.4), alpha: rand(0.25, 0.85) });
        add(base);
      }
    }

    function sparkle(x, y, n = 18, colors = ['#d9f99d', '#86efac', '#ffffff']) {
      for (let i = 0; i < Math.round(n * Math.max(density, 0.5)); i++) {
        const a = rand(0, 6.28), s = rand(30, 190);
        add({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, drag: 0.93, size: rand(1.5, 5), color: pick(colors), life: rand(0.6, 1.4) });
      }
    }

    function firework(x, y, power = 1) {
      const colors = ['#d9f99d', '#bbf7d0', '#86efac', '#ffffff'];
      add({ type: 'ring', x, y, size: 260 * power, color: '#d9f99d', life: 1.4 });
      for (let i = 0; i < Math.round(110 * power * density); i++) {
        const a = rand(0, 6.28), s = rand(60, 520) * power;
        add({ type: 'trail', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, drag: 0.955, g: 55, size: rand(1, 2.6), color: pick(colors), life: rand(1.1, 2.4) });
      }
      sparkle(x, y, 40 * power);
    }

    function explode() {
      const cx = w / 2, cy = h * 0.45;
      firework(cx, cy, 1.6);
      add({ type: 'ring', x: cx, y: cy, size: Math.max(w, h) * 0.8, color: '#ffffff', life: 2 });
      for (let i = 0; i < Math.round(60 * density); i++) {
        const a = rand(0, 6.28), s = rand(500, 1200);
        add({ type: 'streak', x: cx, y: cy, vx: Math.cos(a) * s, vy: Math.sin(a) * s, drag: 0.95, size: rand(1, 2.5), color: pick(['#ffffff', '#d9f99d']), life: rand(0.6, 1.3) });
      }
      confetti(150);
      createParticles('star', 90);
    }

    function confetti(count) {
      for (let i = 0; i < Math.round(count * density); i++) {
        add({ type: pick(['leaf', 'leaf', 'spark']), x: rand(0, w), y: rand(-h * 0.8, -20), vx: rand(-30, 30), vy: rand(60, 150),
          size: rand(5, 11), rot: rand(0, 6.28), vr: rand(-2.5, 2.5), color: pick(['#d9f99d', '#86efac', '#bbf7d0', '#ffffff']), life: rand(7, 12), delay: rand(0, 1.2) });
      }
    }

    /* Ubah tulisan menjadi titik cahaya yang terbang ke atas */
    function textToLight(text, rect) {
      const off = document.createElement('canvas');
      const width = Math.max(1, Math.round(Math.min(w - 32, 640))), height = 110;
      off.width = width; off.height = height;
      const g = off.getContext('2d', { willReadFrequently: true });
      let size = 46;
      do { g.font = `${size}px Fraunces, Georgia, serif`; size -= 2; } while (g.measureText(text).width > width - 12 && size > 14);
      g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(text, width / 2, height / 2);
      const data = g.getImageData(0, 0, width, height).data;
      const points = [];
      for (let y = 0; y < height; y += 3) for (let x = 0; x < width; x += 3) if (data[(y * width + x) * 4 + 3] > 120) points.push([x, y]);
      const limit = mobile ? 420 : 900;
      const step = Math.max(1, points.length / limit);
      parts = parts.filter(p => p.wrap);
      const ox = rect.left + rect.width / 2 - width / 2, oy = rect.top + rect.height / 2 - height / 2;
      for (let i = 0; i < points.length; i += step) {
        const [x, y] = points[i | 0];
        add({ type: 'rise', x: ox + x, y: oy + y, size: rand(0.8, 1.4), color: pick(['#d9f99d', '#ffffff', '#86efac']), life: rand(3.6, 5.4), delay: 0.9 + (x / width) * 0.8 });
      }
    }

    function leafPath(s) {
      ctx.beginPath();
      ctx.moveTo(-s, 0);
      ctx.quadraticCurveTo(0, -s * 0.85, s, 0);
      ctx.quadraticCurveTo(0, s * 0.85, -s, 0);
    }
    function starPath(s) {
      ctx.beginPath();
      ctx.moveTo(0, -s);
      ctx.quadraticCurveTo(0, 0, s, 0); ctx.quadraticCurveTo(0, 0, 0, s);
      ctx.quadraticCurveTo(0, 0, -s, 0); ctx.quadraticCurveTo(0, 0, 0, -s);
    }

    function draw(dt, force = false) {
      if (!force && !parts.length && !dirty) return;
      ctx.clearRect(0, 0, w, h);
      const f = dt * 60;
      let keep = 0;
      for (const p of parts) {
        if (p.delay > 0) {
          p.delay -= dt; parts[keep++] = p;
          if (p.type === 'rise') { ctx.globalAlpha = 1; ctx.drawImage(sprite(p.color), p.x - p.size * 2, p.y - p.size * 2, p.size * 4, p.size * 4); }
          continue;
        }
        p.age += dt;
        if (p.age >= p.life) continue;
        if (p.type === 'rise') {
          p.vx += Math.sin(p.phase + p.age * 3) * 36 * dt;
          p.vy -= rand(50, 130) * dt;
        }
        if (p.drag !== 1) { const d = Math.pow(p.drag, f); p.vx *= d; p.vy *= d; }
        p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
        if (p.wrap) {
          if (p.y < -20) p.y = h + 20; else if (p.y > h + 20) p.y = -20;
          if (p.x < -20) p.x = w + 20; else if (p.x > w + 20) p.x = -20;
        }
        parts[keep++] = p;

        const fade = p.life === Infinity ? 1 : Math.min(1, (p.life - p.age) / (p.life * 0.4));
        const tw = p.twinkle ? 0.65 + 0.35 * Math.sin(p.phase + p.age * p.twinkle * 3) : 1;
        ctx.globalAlpha = Math.max(0, p.alpha * fade * tw);

        if (p.type === 'leaf' || p.type === 'spark') {
          ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.fillStyle = p.color;
          if (p.type === 'leaf') { ctx.scale(1, 0.35 + 0.65 * Math.abs(Math.sin(p.phase + p.age * 2))); leafPath(p.size); }
          else starPath(p.size);
          ctx.fill(); ctx.restore();
        } else if (p.type === 'ring') {
          const t = p.age / p.life;
          ctx.strokeStyle = p.color; ctx.lineWidth = 2 * (1 - t) + 0.5; ctx.globalAlpha = (1 - t) * 0.8;
          ctx.beginPath(); ctx.arc(p.x, p.y, p.size * (1 - Math.pow(1 - t, 3)), 0, 6.283); ctx.stroke();
        } else if (p.type === 'trail' || p.type === 'streak') {
          const len = p.type === 'streak' ? 0.11 : 0.07;
          ctx.strokeStyle = p.color; ctx.lineWidth = p.size; ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx * len, p.y - p.vy * len); ctx.stroke();
        } else {
          const r = p.size * 3;
          ctx.drawImage(sprite(p.color), p.x - r, p.y - r, r * 2, r * 2);
          if (p.type === 'star' && p.size > 2.8) { ctx.fillStyle = p.color; ctx.save(); ctx.translate(p.x, p.y); starPath(p.size * 2.6); ctx.fill(); ctx.restore(); }
        }
      }
      parts.length = keep;
      ctx.globalAlpha = 1;
      dirty = keep > 0;
    }

    resize();
    let resizeQueued = false;
    window.addEventListener('resize', () => {
      if (resizeQueued) return;
      resizeQueued = true;
      requestAnimationFrame(() => { resizeQueued = false; resize(); dirty = true; });
    }, { passive: true });

    return {
      draw, add, createParticles, sparkle, firework, explode, confetti, textToLight, sprite,
      get ctx() { return ctx; }, get size() { return { w, h }; },
      clear() { parts = []; ctx.clearRect(0, 0, w, h); }
    };
  })();

  /* ================= 4. AUDIO ================= */
  const audio = (() => {
    const AC = window.AudioContext || window.webkitAudioContext;
    let ac, master, music, sfxBus, echo, track, on = false, hushed = false, volume = CONFIG.audio.volume, nextNote = 0, step = 0;
    const effects = {};
    const SCALE = [261.63, 293.66, 329.63, 392, 440, 523.25, 587.33, 659.25, 783.99];
    const CHORDS = [[130.81, 196, 329.63], [110, 164.81, 261.63], [87.31, 174.61, 220], [98, 146.83, 246.94]];

    function build() {
      if (ac || !AC) return;
      ac = new AC();
      master = ac.createGain(); master.gain.value = 0; master.connect(ac.destination);
      music = ac.createGain(); music.connect(master);
      sfxBus = ac.createGain(); sfxBus.connect(master);
      echo = ac.createDelay(1); echo.delayTime.value = 0.42;
      const fb = ac.createGain(); fb.gain.value = 0.34;
      echo.connect(fb); fb.connect(echo); echo.connect(master);
      Object.keys(CONFIG.audio.effects).forEach(name => {
        effects[name] = new Audio(CONFIG.audio.effects[name]);
        effects[name].preload = 'auto';
      });
      if (CONFIG.audio.ambientFile) {
        track = new Audio(CONFIG.audio.ambientFile);
        track.loop = true;
        /* Lewat Web Audio agar volume juga bekerja di iOS (hanya via http/https). */
        if (location.protocol.startsWith('http')) ac.createMediaElementSource(track).connect(music);
        track.addEventListener('error', () => { track = null; });
      }
    }

    function tone(freq, when, dur, peak, type, bus, wet = false, attack = 0.012) {
      const o = ac.createOscillator(), g = ac.createGain();
      o.type = type; o.frequency.value = freq;
      g.gain.setValueAtTime(0.0001, when);
      g.gain.exponentialRampToValueAtTime(peak, when + attack);
      g.gain.exponentialRampToValueAtTime(0.0001, when + dur);
      o.connect(g); g.connect(bus); if (wet) g.connect(echo);
      o.start(when); o.stop(when + dur + 0.05);
    }

    function stopEffects() {
      Object.keys(effects).forEach(name => {
        effects[name].pause();
        effects[name].currentTime = 0;
      });
    }

    function playEffect(name, startAt = 0) {
      const effect = effects[name];
      if (!on || hushed || document.hidden || !effect) return;
      effect.pause();
      effect.currentTime = startAt;
      effect.volume = volume;
      effect.play().catch(error => console.error(`Could not play the ${name} audio effect.`, error));
    }

    function stopEffect(name) {
      if (effects[name]) effects[name].pause();
    }

    /* Piano lembut + pad, dijadwalkan sedikit di depan dari loop utama */
    function tick() {
      if (!on || !ac || track || hushed || ac.state !== 'running') return;
      if (nextNote < ac.currentTime) nextNote = ac.currentTime + 0.1;
      while (nextNote < ac.currentTime + 0.3) {
        if (step % 8 === 0) CHORDS[(step / 8) % CHORDS.length].forEach(f => tone(f, nextNote, 6.5, 0.045, 'sine', music, false, 2));
        if (step % 2 === 0 || Math.random() < 0.3) {
          const f = pick(SCALE);
          tone(f, nextNote, 2.6, 0.11, 'triangle', music, true);
          tone(f * 2, nextNote, 1.2, 0.018, 'sine', music);
        }
        step++; nextNote += 0.68;
      }
    }

    function sfx(name) {
      if (!on || !ac) return;
      const t = ac.currentTime;
      if (name === 'chime') [659.25, 987.77, 1318.5].forEach((f, i) => tone(f, t + i * 0.09, 1.4, 0.07, 'sine', sfxBus, true));
      if (name === 'magic') SCALE.forEach((f, i) => tone(f * 2, t + i * 0.07, 1.6, 0.055, 'sine', sfxBus, true));
      if (name === 'soft') tone(392, t, 0.5, 0.08, 'sine', sfxBus, true);
      if (name === 'whoosh' || name === 'boom') {
        const len = name === 'boom' ? 2.4 : 1.3;
        const buf = ac.createBuffer(1, ac.sampleRate * len, ac.sampleRate);
        const d = buf.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
        const src = ac.createBufferSource(), filt = ac.createBiquadFilter(), g = ac.createGain();
        src.buffer = buf; filt.type = 'bandpass'; filt.Q.value = 0.8;
        filt.frequency.setValueAtTime(name === 'boom' ? 900 : 300, t);
        filt.frequency.exponentialRampToValueAtTime(name === 'boom' ? 90 : 2600, t + len);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(name === 'boom' ? 0.4 : 0.14, t + (name === 'boom' ? 0.03 : len * 0.55));
        g.gain.exponentialRampToValueAtTime(0.0001, t + len);
        src.connect(filt); filt.connect(g); g.connect(sfxBus); src.start(t);
        if (name === 'boom') { tone(65.4, t, 2.5, 0.3, 'sine', sfxBus); sfx('magic'); }
      }
    }

    function applyGain() {
      if (!ac) return;
      master.gain.setTargetAtTime(on ? volume : 0, ac.currentTime, 0.08);
      if (track && !location.protocol.startsWith('http')) track.volume = volume;
    }

    function syncTrack() {
      if (!track) return;
      if (on && !hushed && !document.hidden) track.play().catch(() => {});
      else track.pause();
    }

    return {
      tick, sfx, playEffect, stopEffect,
      toggleAudio() {
        build();
        if (!ac) return false;
        on = !on;
        if (on) { ac.resume(); nextNote = 0; }
        else stopEffects();
        applyGain(); syncTrack();
        return on;
      },
      setVolume(v) {
        volume = v; applyGain();
        Object.keys(effects).forEach(name => { effects[name].volume = volume; });
      },
      hush(v) {
        hushed = v; syncTrack();
        if (v) stopEffects();
        if (ac) music.gain.setTargetAtTime(v ? 0 : 1, ac.currentTime, v ? 0.05 : 0.6);
      },
      pause(v) {
        if (!ac) return;
        if (v) stopEffects();
        if (v) ac.suspend(); else if (on) ac.resume();
        syncTrack();
      }
    };
  })();

  /* ================= 5. SCENES =================
     Tiap scene: init(el, scope, ref). Scope dibersihkan otomatis saat pindah. */
  const Scenes = {};
  let actions = {};   // aksi klik milik scene aktif (event delegation)
  let frameHook = null;

  function renderAlienWithTransparentBackground(video, canvas, scope) {
    const width = canvas.width, height = canvas.height, count = width * height;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    const mask = new Uint8Array(count), queue = new Uint32Array(count), fringe = new Uint32Array(count);
    const usesVideoFrames = typeof video.requestVideoFrameCallback === 'function';
    let stopped = false, callbackId = 0, lastTime = -1;
    ctx.imageSmoothingEnabled = false;
    video.muted = true; video.loop = true; video.playsInline = true;

    function addWhiteBackground(index, pixels, tail) {
      if (mask[index]) return tail;
      const offset = index * 4;
      const r = pixels[offset], g = pixels[offset + 1], b = pixels[offset + 2];
      if (r <= 210 || g <= 210 || b <= 210 || Math.max(r, g, b) - Math.min(r, g, b) >= 38) return tail;
      mask[index] = 1;
      queue[tail] = index;
      return tail + 1;
    }

    function drawFrame() {
      if (stopped) return;
      if (video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA && video.currentTime !== lastTime) {
        lastTime = video.currentTime;
        try {
          ctx.drawImage(video, 0, 0, width, height);
          const frame = ctx.getImageData(0, 0, width, height), pixels = frame.data;
          mask.fill(0);
          let head = 0, tail = 0;
          for (let x = 0; x < width; x++) {
            tail = addWhiteBackground(x, pixels, tail);
            tail = addWhiteBackground((height - 1) * width + x, pixels, tail);
          }
          for (let y = 1; y < height - 1; y++) {
            tail = addWhiteBackground(y * width, pixels, tail);
            tail = addWhiteBackground(y * width + width - 1, pixels, tail);
          }
          while (head < tail) {
            const index = queue[head++], x = index % width, y = (index / width) | 0;
            if (x > 0) tail = addWhiteBackground(index - 1, pixels, tail);
            if (x < width - 1) tail = addWhiteBackground(index + 1, pixels, tail);
            if (y > 0) tail = addWhiteBackground(index - width, pixels, tail);
            if (y < height - 1) tail = addWhiteBackground(index + width, pixels, tail);
          }
          for (let i = 0; i < tail; i++) pixels[queue[i] * 4 + 3] = 0;
          let fringeCount = 0;
          for (let i = 0; i < tail; i++) {
            const index = queue[i], x = index % width, y = (index / width) | 0;
            for (let dy = -1; dy <= 1; dy++) {
              for (let dx = -1; dx <= 1; dx++) {
                const nx = x + dx, ny = y + dy;
                if (!dx && !dy || nx < 0 || nx >= width || ny < 0 || ny >= height) continue;
                const neighbor = ny * width + nx;
                if (!mask[neighbor]) {
                  mask[neighbor] = 2;
                  fringe[fringeCount++] = neighbor;
                }
              }
            }
          }
          for (let i = 0; i < fringeCount; i++) {
            const index = fringe[i], offset = index * 4;
            const alpha = 255 - Math.min(pixels[offset], pixels[offset + 1], pixels[offset + 2]);
            if (alpha < 16) {
              pixels[offset + 3] = 0;
              continue;
            }
            const background = 255 - alpha;
            for (let channel = 0; channel < 3; channel++) {
              pixels[offset + channel] = Math.max(0, Math.min(255, Math.round((pixels[offset + channel] - background) * 255 / alpha)));
            }
            pixels[offset + 3] = alpha;
          }
          ctx.putImageData(frame, 0, 0);
        } catch (error) {
          stopped = true;
          console.error('Could not remove the white background from the alien video.', error);
          return;
        }
      }
      if (usesVideoFrames) callbackId = video.requestVideoFrameCallback(drawFrame);
      else callbackId = requestAnimationFrame(drawFrame);
    }

    scope.on(video, 'error', () => console.error('Could not load the alien video.', video.error));
    video.play().then(
      () => { if (!stopped) drawFrame(); },
      error => { if (!stopped) console.error('Could not play the alien video.', error); }
    );
    scope.add(() => {
      stopped = true;
      if (usesVideoFrames && callbackId) video.cancelVideoFrameCallback(callbackId);
      else if (callbackId) cancelAnimationFrame(callbackId);
      video.pause();
    });
  }

  /* ---- 01 ---- */
  Scenes.arrival = (el, s, ref) => {
    let replies = 0;
    renderAlienWithTransparentBackground($('.alien-source', el), $('.alien-render', el), s);
    ref.intro.classList.add('is-on'); ref.ask.classList.remove('is-on');
    ref.reply.textContent = '';
    fx.createParticles('dot', 26, { colors: ['#86efac', '#bbf7d0'] });
    s.later(4600, () => { ref.intro.classList.remove('is-on'); ref.ask.classList.add('is-on'); audio.sfx('soft'); });
    actions = {
      'not-yet': () => {
        ref.reply.textContent = CONFIG.notYetReplies[replies++ % CONFIG.notYetReplies.length];
        audio.sfx('soft');
      },
      begin: () => {
        const r = $('.seed', el).getBoundingClientRect();
        audio.sfx('whoosh');
        goToScene('door', 'iris', { x: r.left + r.width / 2, y: r.top + r.height / 2 });
      }
    };
  };

  /* ---- 02 ---- */
  Scenes.door = (el, s, ref) => {
    let opened = false;
    const door = $('.doorway', el);
    el.classList.remove('is-opening'); ref.camera.classList.remove('is-entering'); door.classList.remove('is-peek');
    fx.createParticles('dot', 40, { colors: ['#ffffff', '#4ade80', '#a3e635'] });
    /* Di layar sentuh tidak ada hover, jadi pintu "mengintip" sendiri */
    if (window.matchMedia('(hover: none)').matches) {
      const peek = () => { if (opened) return; door.classList.toggle('is-peek'); s.later(door.classList.contains('is-peek') ? 1100 : 2600, peek); };
      s.later(2200, peek);
    }
    actions = {
      'open-door': () => {
        if (opened) return;
        opened = true;
        door.classList.remove('is-peek');
        el.classList.add('is-opening');
        audio.playEffect('door');
        const r = door.getBoundingClientRect();
        const cx = r.left + r.width / 2, cy = r.top + r.height * 0.6;
        s.later(700, () => fx.sparkle(cx, cy, 50));
        s.later(1500, () => ref.camera.classList.add('is-entering'));
        s.later(2700, () => goToScene('garden', 'flash'));
      }
    };
  };

  /* ---- 03 ---- */
  Scenes.garden = (el, s, ref) => {
    const seen = new Set();
    let idle = null, opener = null, night = false;
    el.classList.remove('is-night');
    [ref.g1, ref.g2, ref.g3].forEach((n, i) => n.classList.toggle('is-on', i === 0));
    ref.memory.hidden = true;
    ref.count.textContent = 'Tap a bubble';
    ref.nightBtn.classList.add('is-hidden');

    ref.bubbles.replaceChildren(...CONFIG.memories.map((m, i) => {
      const wrap = document.createElement('div');
      wrap.className = 'float';
      wrap.style.setProperty('--delay', `${-i * 1.3}s`);
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'bubble'; b.textContent = m.word;
      b.dataset.action = 'memory'; b.dataset.index = i;
      wrap.append(b);
      return wrap;
    }));

    fx.createParticles('leaf', 26);
    fx.createParticles('dot', 55);
    fx.createParticles('star', 40, { colors: ['#ffffff', '#d9f99d'] });
    s.later(3800, () => { ref.g1.classList.remove('is-on'); ref.g2.classList.add('is-on'); });

    function nightfall() {
      if (night) return;
      night = true;
      s.cancel(idle);
      ref.memory.hidden = true;
      el.classList.add('is-night');
      ref.g1.classList.remove('is-on'); ref.g2.classList.remove('is-on'); ref.g3.classList.add('is-on');
      fx.createParticles('star', 130, { colors: ['#ffffff', '#f0fdf4', '#d9f99d'] });
      audio.sfx('chime');
      s.later(5200, () => goToScene('fake', 'cut'));
    }
    function arm(ms) { s.cancel(idle); idle = s.later(ms, nightfall); }
    arm(45000);

    function close() {
      ref.memory.hidden = true;
      if (opener) opener.focus({ preventScroll: true });
      if (seen.size === CONFIG.memories.length) s.later(1200, nightfall);
      else arm(30000);
    }

    s.on(document, 'keydown', e => { if (e.key === 'Escape' && !ref.memory.hidden) close(); });

    actions = {
      memory: btn => {
        if (night) return;
        s.cancel(idle);
        const m = CONFIG.memories[btn.dataset.index];
        const r = btn.getBoundingClientRect();
        fx.sparkle(r.left + r.width / 2, r.top + r.height / 2, 26);
        audio.playEffect('bubble');
        opener = btn;
        seen.add(m.word); btn.classList.add('is-seen');
        ref.memoryTitle.textContent = m.word;
        ref.memoryText.textContent = m.text;
        ref.memory.hidden = false;
        $('[data-action="close-memory"]', ref.memory).focus({ preventScroll: true });
        ref.count.textContent = `${seen.size}/${CONFIG.memories.length} bubbles opened`;
        ref.nightBtn.classList.remove('is-hidden');
      },
      'close-memory': close,
      nightfall
    };
  };

  /* ---- 04 ---- */
  Scenes.fake = (el, s, ref) => {
    let clicked = false;
    const text = ref.fakeText;
    const setText = t => { text.textContent = t; text.dataset.text = t; };
    setText("That's it.");
    text.classList.remove('is-glitching');
    ref.backBtn.classList.remove('is-hidden');
    /* Semuanya berhenti: partikel hilang, musik diam */
    fx.clear();
    audio.hush(true);
    document.body.classList.add('is-still');
    s.add(() => { audio.hush(false); document.body.classList.remove('is-still'); });

    actions = {
      'go-back': () => {
        if (clicked) return;
        clicked = true;
        ref.backBtn.classList.add('is-hidden');
        if (!reduced) el.animate([{ opacity: 1 }, { opacity: 0.15 }, { opacity: 1 }, { opacity: 0.5 }, { opacity: 1 }], { duration: 650 });
        audio.sfx('soft');
        s.later(350, () => { setText('Wait... u thought that was all?'); text.classList.add('is-glitching'); });
        s.later(2300, () => { text.classList.remove('is-glitching'); void text.offsetWidth; text.classList.add('is-glitching'); });
        s.later(3700, () => { audio.hush(false); audio.sfx('whoosh'); goToScene('portal', 'split'); });
      }
    };
  };

  /* ---- 05 ---- */
  Scenes.portal = (el, s, ref) => {
    const { portal, years } = ref;
    portal.classList.remove('is-open');
    ref.p1.classList.add('is-on'); ref.p2.classList.remove('is-on');
    fx.createParticles('dot', 60);
    fx.createParticles('star', 60);

    function showYear(y, last) {
      const next = document.createElement('span');
      next.textContent = y;
      const prev = years.lastElementChild;
      years.append(next);
      if (!reduced) {
        next.animate([{ opacity: 0, transform: 'scale(.55) translateY(.35em)', filter: 'blur(14px)' }, { opacity: 1, transform: 'none', filter: 'blur(0)' }],
          { duration: 750, easing: 'cubic-bezier(.22,1,.36,1)' });
      }
      if (prev) {
        const out = prev.animate([{ opacity: 1, transform: 'none', filter: 'blur(0)' }, { opacity: 0, transform: 'scale(1.6) translateY(-.3em)', filter: 'blur(14px)' }],
          { duration: reduced ? 1 : 650, fill: 'forwards', easing: 'ease-in' });
        out.onfinish = () => prev.remove();
      }
      audio.sfx(last ? 'chime' : 'soft');
    }

    years.replaceChildren();
    const list = CONFIG.portalYears;
    list.forEach((y, i) => s.later(500 + i * 1100, () => showYear(y, i === list.length - 1)));
    const done = 500 + list.length * 1100;
    s.later(3400, () => { ref.p1.classList.remove('is-on'); ref.p2.classList.add('is-on'); });
    s.later(done + 1400, () => {
      const r = portal.getBoundingClientRect();
      portal.style.setProperty('--cover', (Math.hypot(window.innerWidth, window.innerHeight) * 1.4 / r.width).toFixed(2));
      ref.p2.classList.remove('is-on');
      portal.classList.add('is-open');
      audio.sfx('whoosh');
    });
    s.later(done + 3700, () => goToScene('burst', 'flash'));
    actions = {};
  };

  /* ---- 06 ---- */
  Scenes.burst = (el, s, ref) => {
    const { hny, bigyear, subtitle, moreBtn } = ref;
    let i = 0;
    hny.replaceChildren(...'HAPPY NEW YEAR'.split(' ').map(word => {
      const w = document.createElement('span');
      w.className = 'word'; w.setAttribute('aria-hidden', 'true');
      [...word].forEach(c => {
        const span = document.createElement('span');
        span.className = 'char'; span.textContent = c;
        span.style.setProperty('--d', `${i++ * 0.08}s`);
        w.append(span);
      });
      return w;
    }));
    subtitle.replaceChildren(...CONFIG.subtitle.split(' ').flatMap((word, n) => {
      const span = document.createElement('span');
      span.className = 'w'; span.textContent = word;
      span.style.setProperty('--d', `${n * 0.09}s`);
      return [span, ' '];
    }));
    bigyear.textContent = CONFIG.targetYear;
    [hny, bigyear, subtitle].forEach(n => n.classList.remove('is-on'));
    moreBtn.classList.add('is-hidden');

    s.later(100, () => { fx.explode(); audio.sfx('boom'); });
    s.later(900, () => hny.classList.add('is-on'));
    s.later(2400, () => bigyear.classList.add('is-on'));
    s.later(3600, () => subtitle.classList.add('is-on'));
    s.later(6200, () => moreBtn.classList.remove('is-hidden'));

    let shots = 0;
    const show = () => {
      const { w, h } = fx.size;
      fx.firework(rand(w * 0.12, w * 0.88), rand(h * 0.12, h * 0.45), rand(0.45, 0.8));
      if (++shots % 4 === 0) fx.confetti(40);
      if (shots < 14) s.later(rand(600, 1200), show);
    };
    s.later(1500, show);
    s.later(22000, () => goToScene('letter', 'zoom'));

    actions = { 'to-letter': () => { audio.sfx('whoosh'); goToScene('letter', 'zoom'); } };
  };

  /* ---- 07 ---- */
  Scenes.letter = (el, s, ref) => {
    const { envView, envelope, letterView, paper, letterBody, againBtn, nextBtn } = ref;
    let opened = false, chars = [], at = 0, typer = null;
    el.classList.remove('is-open');
    envelope.classList.remove('is-open'); envView.classList.remove('is-gone');
    envView.hidden = false; letterView.hidden = true;
    fx.createParticles('dot', 30);

    /* Semua huruf sudah ada di DOM (transparan), jadi tidak ada layout shift saat mengetik */
    function prepare() {
      chars = [];
      letterBody.replaceChildren(...CONFIG.secretMessage.map(par => {
        const p = document.createElement('p');
        par.split(/(\s+)/).forEach(token => {
          if (/^\s+$/.test(token)) {
            const space = document.createElement('span');
            space.className = 'c'; space.textContent = token; chars.push(space); p.append(space);
            return;
          }
          const word = document.createElement('span');
          word.style.display = 'inline-block';
          [...token].forEach(c => {
            const span = document.createElement('span');
            span.className = 'c'; span.textContent = c; chars.push(span); word.append(span);
          });
          p.append(word);
        });
        p.setAttribute('aria-label', par);
        [...p.children].forEach(n => n.setAttribute('aria-hidden', 'true'));
        return p;
      }));
    }

    function finish() {
      s.cancel(typer); typer = null;
      chars.forEach(c => c.classList.add('on'));
      at = chars.length;
      againBtn.classList.remove('is-hidden'); nextBtn.classList.remove('is-hidden');
    }

    function type() {
      if (at >= chars.length) return finish();
      const node = chars[at++];
      node.classList.add('on');
      const c = node.textContent;
      if (at % 14 === 0 && paper.scrollHeight > paper.clientHeight) {
        const bottom = node.getBoundingClientRect().bottom - paper.getBoundingClientRect().bottom + 40;
        if (bottom > 0) paper.scrollBy({ top: bottom, behavior: 'smooth' });
      }
      typer = s.later(/[.!?]/.test(c) ? 340 : c === ',' ? 180 : 34, type);
    }

    function startTyping(delay) {
      s.cancel(typer);
      prepare(); at = 0; paper.scrollTop = 0;
      againBtn.classList.add('is-hidden'); nextBtn.classList.add('is-hidden');
      if (reduced) return finish();
      typer = s.later(delay, type);
    }

    actions = {
      'open-envelope': () => {
        if (opened) return;
        opened = true;
        const sheet = $('.env-sheet', envelope);
        s.on(sheet, 'transitionend', event => {
          if (event.propertyName === 'transform') audio.stopEffect('letter');
        }, { once: true });
        envelope.classList.add('is-open');
        audio.playEffect('letter', 4);
        s.later(1900, () => { envView.classList.add('is-gone'); el.classList.add('is-open'); });
        s.later(2600, () => {
          envView.hidden = true; letterView.hidden = false;
          fx.clear(); fx.createParticles('leaf', 14, { colors: ['#22c55e', '#86efac', '#a3e635'] });
          startTyping(1300);
          paper.focus({ preventScroll: true });
        });
      },
      'skip-typing': () => { if (at < chars.length) finish(); },
      'read-again': () => { audio.sfx('soft'); startTyping(400); },
      'to-wish': () => goToScene('wish', 'blur')
    };
  };

  /* ---- 08 ---- */
  Scenes.wish = (el, s, ref) => {
    const steps = [ref.w1, ref.w2, ref.w3, ref.w4];
    const show = n => steps.forEach(x => x.classList.toggle('is-on', x === n));
    const star = { on: false, x: 0, y: 0, tx: 0, ty: 0, t: 0, trail: 0, moved: false };
    let released = false;
    el.classList.remove('is-dark');
    show(ref.w1);
    ref.form.classList.remove('is-gone'); ref.input.value = ''; ref.input.disabled = false;
    ref.wishNote.textContent = '';
    ref.seeyou.classList.remove('is-on'); ref.endActions.classList.add('is-hidden');
    ref.keepYear.textContent = CONFIG.targetYear;

    const aim = e => { star.tx = e.clientX; star.ty = e.clientY; star.moved = true; };
    s.on(window, 'pointermove', aim, { passive: true });
    s.on(window, 'pointerdown', aim, { passive: true });
    s.add(() => { frameHook = null; });

    function drawStar(dt) {
      if (!star.on) return;
      const { w, h } = fx.size;
      star.t += dt;
      /* Sebelum disentuh, bintang melayang sendiri */
      if (!star.moved) { star.tx = w / 2 + Math.sin(star.t * 0.8) * w * 0.14; star.ty = h * 0.24 + Math.sin(star.t * 1.7) * 18; }
      const k = 1 - Math.pow(0.001, dt);
      star.x += (star.tx - star.x) * k; star.y += (star.ty - star.y) * k;
      star.trail += dt;
      if (star.trail > 0.05 && !reduced) {
        star.trail = 0;
        fx.add({ x: star.x + rand(-4, 4), y: star.y + rand(-4, 4), vy: rand(6, 26), size: rand(1, 2.6), life: rand(0.5, 1.1), color: '#d9f99d' });
      }
      const c = fx.ctx;
      const pulse = 1 + Math.sin(star.t * 3) * 0.12;
      c.save();
      c.translate(star.x, star.y);
      c.drawImage(fx.sprite('#d9f99d'), -34 * pulse, -34 * pulse, 68 * pulse, 68 * pulse);
      c.fillStyle = '#ffffff';
      c.beginPath();
      const r = 13 * pulse;
      c.moveTo(0, -r);
      c.quadraticCurveTo(0, 0, r, 0); c.quadraticCurveTo(0, 0, 0, r);
      c.quadraticCurveTo(0, 0, -r, 0); c.quadraticCurveTo(0, 0, 0, -r);
      c.fill();
      c.restore();
    }

    function makeWish(text) {
      released = true;
      const rect = ref.input.getBoundingClientRect();
      ref.input.blur(); ref.input.disabled = true;
      ref.form.classList.add('is-gone');
      ref.wishNote.textContent = '';
      star.on = false;
      fx.clear();
      fx.textToLight(text, rect);
      audio.sfx('magic');
      s.later(900, () => show(null));
      s.later(3200, () => {
        fx.createParticles('star', 240, { colors: ['#ffffff', '#f0fdf4', '#d9f99d', '#bbf7d0'] });
        audio.sfx('chime');
      });
      s.later(4200, () => show(ref.w3));
      s.later(6600, () => ref.seeyou.classList.add('is-on'));
      s.later(8200, () => ref.endActions.classList.remove('is-hidden'));
    }

    s.on(ref.form, 'submit', e => {
      e.preventDefault();
      if (released) return;
      const text = ref.input.value.trim();
      if (!text) { ref.wishNote.textContent = 'Type just one word first.'; ref.input.focus(); return; }
      makeWish(text);
    });

    actions = {
      'make-wish': btn => {
        const r = btn.getBoundingClientRect();
        star.x = star.tx = r.left + r.width / 2; star.y = star.ty = r.top;
        star.moved = false;
        show(null);
        el.classList.add('is-dark');
        fx.clear();
        audio.sfx('whoosh');
        s.later(2000, () => { star.on = true; frameHook = drawStar; audio.sfx('chime'); });
        s.later(2900, () => show(ref.w2));
      },
      keep: () => {
        show(ref.w4);
        const { w, h } = fx.size;
        fx.sparkle(w / 2, h * 0.3, 60);
        audio.sfx('magic');
      },
      replay: () => replayExperience()
    };
  };

  /* ================= 6. DIRECTOR ================= */
  const stage = $('#stage');
  let currentScene = null, scope = null, busy = false;

  function collectRefs(el) {
    const ref = {};
    el.querySelectorAll('[data-ref]').forEach(n => { ref[n.dataset.ref] = n; });
    return ref;
  }
  const sceneEl = name => $(`.scene[data-scene="${name}"]:not(.split-half)`, stage);

  function initScene(name) {
    scope = createScope();
    const el = sceneEl(name);
    Scenes[name](el, scope, collectRefs(el));
  }
  function destroyScene() {
    if (scope) scope.dispose();
    scope = null; actions = {}; frameHook = null;
  }

  function flash(peak = 1) {
    $('#flash').animate([{ opacity: 0 }, { opacity: peak, offset: 0.28 }, { opacity: 0 }], { duration: reduced ? 250 : 1200, easing: 'ease-out' });
  }

  function transitionToScene(prev, next, type, origin) {
    const ease = 'cubic-bezier(.7,0,.2,1)';
    const done = [];
    const run = (el, frames, duration, extra = {}) => {
      const a = el.animate(frames, { duration, easing: ease, fill: 'both', ...extra });
      done.push(a.finished.then(() => a.cancel()));
    };
    if (reduced && type !== 'cut') type = 'fade';

    if (type === 'iris') {
      const { x, y } = origin || { x: window.innerWidth / 2, y: window.innerHeight / 2 };
      run(next, [{ clipPath: `circle(0px at ${x}px ${y}px)` }, { clipPath: `circle(150vmax at ${x}px ${y}px)` }], 1500);
      run(prev, [{ transform: 'scale(1)' }, { transform: 'scale(1.15)' }], 1500);
    } else if (type === 'flash') {
      flash();
      run(next, [{ opacity: 0, transform: 'scale(1.25)' }, { opacity: 1, transform: 'scale(1)' }], 1200, { delay: 200 });
    } else if (type === 'zoom') {
      run(next, [{ opacity: 0, transform: 'scale(.7)', filter: 'blur(12px)' }, { opacity: 1, transform: 'scale(1)', filter: 'blur(0)' }], 1600);
      run(prev, [{ opacity: 1, transform: 'scale(1)' }, { opacity: 0, transform: 'scale(1.5)' }], 1400);
    } else if (type === 'blur') {
      run(next, [{ opacity: 0, filter: 'blur(24px)' }, { opacity: 1, filter: 'blur(0)' }], 1600);
    } else if (type === 'split') {
      /* Layar lama dibelah dua: dua salinan yang bergeser membuka scene baru */
      prev.classList.remove('is-leaving');
      [['inset(0 50% 0 0)', '-52%'], ['inset(0 0 0 50%)', '52%']].forEach(([clip, to]) => {
        const half = prev.cloneNode(true);
        half.classList.remove('is-active');
        half.classList.add('split-half');
        half.setAttribute('aria-hidden', 'true');
        half.inert = true;
        half.querySelectorAll('[data-ref],[data-action]').forEach(n => { n.removeAttribute('data-ref'); n.removeAttribute('data-action'); });
        half.style.clipPath = clip;
        stage.append(half);
        const a = half.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(0)', offset: 0.18 }, { transform: `translateX(${to})` }],
          { duration: 2000, easing: ease, fill: 'forwards' });
        done.push(a.finished.then(() => half.remove()));
      });
      run(next, [{ transform: 'scale(.82)' }, { transform: 'scale(1)' }], 2200);
    } else if (type === 'fade') {
      run(next, [{ opacity: 0 }, { opacity: 1 }], reduced ? 300 : 1200);
    }
    return Promise.all(done);
  }

  /* goToScene(nama, jenisTransisi, titikAwal) */
  function goToScene(name, type = 'fade', origin) {
    if (busy || name === currentScene) return;
    busy = true;
    const prev = currentScene && sceneEl(currentScene);
    const next = sceneEl(name);
    destroyScene();
    fx.clear();
    currentScene = name;
    document.body.dataset.current = name;

    if (prev) { prev.classList.remove('is-active'); prev.classList.add('is-leaving'); prev.inert = true; }
    next.classList.add('is-active'); next.inert = false;
    next.querySelectorAll('.scene-inner').forEach(n => { n.scrollTop = 0; });
    next.classList.add('is-resetting');
    initScene(name);
    void next.offsetWidth;
    next.classList.remove('is-resetting');

    const finish = () => {
      if (prev) prev.classList.remove('is-leaving');
      busy = false;
      /* Pindahkan fokus keyboard ke scene baru */
      next.tabIndex = -1; next.focus({ preventScroll: true });
    };
    if (prev && type !== 'cut') transitionToScene(prev, next, type, origin).then(finish, finish);
    else finish();
  }

  function replayExperience() {
    audio.sfx('whoosh');
    goToScene('arrival', 'iris');
  }

  /* Event delegation: satu listener untuk seluruh tombol */
  document.addEventListener('click', e => {
    const target = e.target.closest('[data-action]');
    if (!target) return;
    const name = target.dataset.action;
    if (name === 'toggle-audio') {
      const isOn = audio.toggleAudio();
      target.setAttribute('aria-pressed', String(isOn));
      target.setAttribute('aria-label', isOn ? 'Mute sound' : 'Turn sound on');
      $('.sound-label', target).textContent = isOn ? 'Audio on' : 'Audio off';
      return;
    }
    if (actions[name]) actions[name](target);
  });
  $('#volume').addEventListener('input', e => audio.setVolume(e.target.value / 100));

  /* Satu loop untuk semuanya */
  let raf = 0;
  function loop(ts) {
    const dt = Math.min((ts - (clock.last || ts)) / 1000, 0.05);
    clock.last = ts;
    clock.now += dt * 1000;
    runTimers();
    fx.draw(dt, !!frameHook);
    if (frameHook) frameHook(dt);
    audio.tick();
    raf = requestAnimationFrame(loop);
  }
  document.addEventListener('visibilitychange', () => {
    const hidden = document.hidden;
    document.body.classList.toggle('is-paused', hidden);
    document.getAnimations().forEach(a => {
      if (a instanceof CSSAnimation || a instanceof CSSTransition) return;
      if (hidden) a.pause(); else if (a.playState === 'paused') a.play();
    });
    audio.pause(hidden);
    cancelAnimationFrame(raf);
    clock.last = 0;
    if (!hidden) raf = requestAnimationFrame(loop);
  });

  /* Mulai */
  stage.querySelectorAll('.scene').forEach(n => { n.inert = true; });
  goToScene('arrival');
  raf = requestAnimationFrame(loop);
})();
