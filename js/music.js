/* Падар — генеративная музыка (Web Audio, без файлов).
   Лад «Шур» с четвертитонами, бурдон, дутар/рубоб (Карплус—Стронг), най, дойра.
   API: PadarMusic.start() → Promise<boolean>, .stop(), .setMood(sceneIndex), .on */
(function () {
  'use strict';

  const BPM = 64, BEAT = 60 / BPM, BAR = BEAT * 4;
  const ROOT = 146.83;                              // D3
  const SHUR = [0, 150, 300, 500, 700, 800, 1000];  // ре, ми-корон, фа, соль, ля, си-бемоль, до
  const hz = (deg, oct = 0) => {
    const n = SHUR.length, o = Math.floor(deg / n), i = ((deg % n) + n) % n;
    return ROOT * Math.pow(2, (SHUR[i] + 1200 * (o + oct)) / 1200);
  };
  // настроение по сценам (пролог, I..VIII, посвящение): громкость дойры и доля ная
  const MOOD = [
    { drum: 0, nay: .3 }, { drum: 0, nay: .6 }, { drum: 1, nay: .2 }, { drum: .8, nay: .3 },
    { drum: .9, nay: .4 }, { drum: .7, nay: .4 }, { drum: .4, nay: .6 }, { drum: 0, nay: .9 },
    { drum: .3, nay: .5 }, { drum: 0, nay: .7 }
  ];

  let seed = (Date.now() % 100000) | 0;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed & 0xffffff) / 0x1000000; };
  const pick = a => a[Math.floor(rnd() * a.length)];

  const M = {
    ctx: null, on: false, mood: MOOD[0], moodTarget: MOOD[0], timer: 0,
    cache: new Map(), mel: [], melT: 0, barT: 0, bar: 0,

    init() {
      const C = window.AudioContext || window.webkitAudioContext;
      if (!C) return false;
      const ctx = this.ctx = new C();
      this.master = ctx.createGain(); this.master.gain.value = 0;
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -20; comp.ratio.value = 3; comp.attack.value = .02; comp.release.value = .4;
      comp.connect(this.master); this.master.connect(ctx.destination);
      this.dry = ctx.createGain(); this.dry.gain.value = .75; this.dry.connect(comp);
      this.rev = ctx.createConvolver(); this.rev.buffer = this.impulse(4.2);
      const wet = ctx.createGain(); wet.gain.value = .6; this.rev.connect(wet); wet.connect(comp);
      this.bus = ctx.createGain(); this.bus.connect(this.dry); this.bus.connect(this.rev);
      this.drone();
      return true;
    },

    impulse(sec) {
      const ctx = this.ctx, len = Math.floor(sec * ctx.sampleRate), b = ctx.createBuffer(2, len, ctx.sampleRate);
      for (let c = 0; c < 2; c++) {
        const d = b.getChannelData(c);
        for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2);
      }
      return b;
    },

    /* щипок струны: Карплус—Стронг, кэшируется по частоте */
    string(f, dur = 3.2) {
      const key = f.toFixed(2);
      if (this.cache.has(key)) return this.cache.get(key);
      const ctx = this.ctx, sr = ctx.sampleRate, len = Math.floor(sr * dur), N = Math.max(2, Math.round(sr / f));
      const b = ctx.createBuffer(1, len, sr), d = b.getChannelData(0);
      for (let i = 0; i < N; i++) d[i] = Math.random() * 2 - 1;
      for (let i = 1; i < N; i++) d[i] = .55 * d[i] + .45 * d[i - 1];
      const k = .5 * Math.min(.9985, .9965 + f / 200000);
      for (let i = N; i < len; i++) d[i] = k * (d[i - N] + (i - N - 1 >= 0 ? d[i - N - 1] : 0));
      const fade = Math.floor(len * .15);
      for (let i = 0; i < fade; i++) d[len - 1 - i] *= i / fade;
      this.cache.set(key, b);
      return b;
    },
    pluck(f, t, vel = .5, pan = 0) {
      const ctx = this.ctx, src = ctx.createBufferSource(), g = ctx.createGain(), lp = ctx.createBiquadFilter(), p = ctx.createStereoPanner();
      src.buffer = this.string(f);
      lp.type = 'lowpass'; lp.frequency.value = 2600 + vel * 2200;
      g.gain.value = vel * .55; p.pan.value = pan;
      src.connect(lp); lp.connect(g); g.connect(p); p.connect(this.bus);
      src.start(t);
    },
    /* рубобное тремоло на длинной ноте */
    tremolo(f, t, dur, vel) {
      const step = .085;
      for (let x = 0; x < dur - .1; x += step) this.pluck(f, t + x, vel * (.55 + .25 * Math.sin(x * 9)) * (1 - x / dur * .5), .15);
    },

    /* най — флейта: треугольник + дыхание, вибрато нарастает */
    nay(f, t, dur, vel = .5) {
      const ctx = this.ctx, o = ctx.createOscillator(), o2 = ctx.createOscillator(), g = ctx.createGain();
      const vib = ctx.createOscillator(), vg = ctx.createGain(), lp = ctx.createBiquadFilter();
      o.type = 'triangle'; o.frequency.value = f; o2.type = 'sine'; o2.frequency.value = f * 2;
      vib.frequency.value = 5.2; vg.gain.setValueAtTime(0, t); vg.gain.linearRampToValueAtTime(f * .012, t + Math.min(1.2, dur * .6));
      vib.connect(vg); vg.connect(o.frequency); vg.connect(o2.frequency);
      lp.type = 'lowpass'; lp.frequency.value = 1800;
      const g2 = ctx.createGain(); g2.gain.value = .25;
      o.connect(lp); o2.connect(g2); g2.connect(lp); lp.connect(g);
      // дыхание
      const nb = ctx.createBufferSource(), bp = ctx.createBiquadFilter(), ng = ctx.createGain();
      nb.buffer = this.noise(); bp.type = 'bandpass'; bp.frequency.value = f * 2; bp.Q.value = 4; ng.gain.value = .18;
      nb.connect(bp); bp.connect(ng); ng.connect(g);
      const a = Math.min(.45, dur * .3), r = Math.min(.8, dur * .4), peak = vel * .16;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + a);
      g.gain.setValueAtTime(peak, t + dur - r); g.gain.linearRampToValueAtTime(0, t + dur + .05);
      const p = ctx.createStereoPanner(); p.pan.value = -.2;
      g.connect(p); p.connect(this.bus);
      [o, o2, vib, nb].forEach(n => { n.start(t); n.stop(t + dur + .1); });
    },

    noise() {
      if (this._noise) return this._noise;
      const ctx = this.ctx, len = ctx.sampleRate * 2, b = ctx.createBuffer(1, len, ctx.sampleRate), d = b.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      return (this._noise = b);
    },

    /* дойра: «дум» (низ), «так» (край), звон колечек */
    doira(kind, t, vel) {
      const ctx = this.ctx, out = ctx.createGain(); out.gain.value = vel; out.connect(this.bus);
      if (kind === 'dum') {
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.frequency.setValueAtTime(110, t); o.frequency.exponentialRampToValueAtTime(52, t + .25);
        g.gain.setValueAtTime(.5, t); g.gain.exponentialRampToValueAtTime(.001, t + .5);
        o.connect(g); g.connect(out); o.start(t); o.stop(t + .55);
      }
      const n = ctx.createBufferSource(), bp = ctx.createBiquadFilter(), g = ctx.createGain();
      n.buffer = this.noise(); bp.type = 'bandpass'; bp.frequency.value = kind === 'dum' ? 900 : 2400; bp.Q.value = 1.2;
      g.gain.setValueAtTime(kind === 'dum' ? .12 : .22, t); g.gain.exponentialRampToValueAtTime(.001, t + (kind === 'dum' ? .12 : .07));
      n.connect(bp); bp.connect(g); g.connect(out); n.start(t, rnd()); n.stop(t + .15);
      // колечки
      const j = ctx.createBufferSource(), hp = ctx.createBiquadFilter(), jg = ctx.createGain();
      j.buffer = this.noise(); hp.type = 'highpass'; hp.frequency.value = 7000;
      jg.gain.setValueAtTime(.05, t); jg.gain.exponentialRampToValueAtTime(.001, t + .22);
      j.connect(hp); hp.connect(jg); jg.connect(out); j.start(t, rnd()); j.stop(t + .25);
    },

    /* бурдон: ре + ля, мягко дышит */
    drone() {
      const ctx = this.ctx, lp = ctx.createBiquadFilter(), g = ctx.createGain();
      lp.type = 'lowpass'; lp.frequency.value = 520; lp.Q.value = .6;
      g.gain.value = .055;
      [[hz(0, -1), -4], [hz(0, -1), 5], [hz(4, -1), 0], [hz(0, -2), 0]].forEach(([f, det], i) => {
        const o = ctx.createOscillator(); o.type = i === 3 ? 'sine' : 'sawtooth'; o.frequency.value = f; o.detune.value = det;
        const og = ctx.createGain(); og.gain.value = i === 3 ? 1.4 : .5; o.connect(og); og.connect(lp); o.start();
      });
      const lfo = ctx.createOscillator(), lg = ctx.createGain();
      lfo.frequency.value = .07; lg.gain.value = 220; lfo.connect(lg); lg.connect(lp.frequency); lfo.start();
      const breath = ctx.createOscillator(), bg = ctx.createGain();
      breath.frequency.value = .11; bg.gain.value = .02; breath.connect(bg); bg.connect(g.gain); breath.start();
      lp.connect(g); g.connect(this.bus);
    },

    /* мелодия: фраза на 2 такта — шаги по ладу, опора на ре и ля, длинная нота в конце */
    phrase() {
      const RH = [[1.5, .5, 1, 1], [1, 1, 2], [.5, .5, 1, 2], [2, 1, 1], [1, .5, .5, 2], [1.5, .5, 2]];
      const notes = [];
      let deg = pick([2, 3, 4, 4, 5, 7]);
      const end = pick([0, 0, 4, 7]);
      const r1 = pick(RH), r2 = pick(RH);
      const beats = r1.concat(r2);
      beats.forEach((b, i) => {
        const left = beats.length - i;
        if (left <= 2) deg += Math.sign(end - deg) * Math.min(2, Math.abs(end - deg));
        else deg += pick([-2, -1, -1, 0, 1, 1, 2]) + (deg > 9 ? -2 : deg < -1 ? 2 : 0);
        notes.push({ deg: left === 1 ? end : deg, beats: b, rest: rnd() < .08 && left > 1 });
      });
      if (rnd() < .35) notes.push({ rest: true, beats: pick([2, 4]) });
      return notes;
    },

    scheduleBar(t) {
      const md = this.mood, sec = Math.floor(this.bar / 8) % 4;
      // дутар: перебор бурдонных струн
      const bass = this.bar % 4 === 2 ? hz(4, -1) : hz(0, -1);
      this.pluck(bass, t, .42, -.3);
      this.pluck(hz(4, -1), t + BEAT * 2, .26, -.25);
      if (sec > 0) { this.pluck(hz(0), t + BEAT * 1.5, .18, -.2); this.pluck(hz(0), t + BEAT * 3.5, .16, -.2); }
      // дойра
      if (md.drum > .05 && sec > 0) {
        const v = md.drum * .5;
        this.doira('dum', t, v);
        this.doira('tak', t + BEAT * 1.5, v * .7);
        this.doira('tak', t + BEAT * 2, v * .55);
        this.doira('dum', t + BEAT * 2.5, v * .6);
        this.doira('tak', t + BEAT * 3.5, v * .7);
      }
    },

    scheduleMelody(horizon) {
      while (this.melT < horizon) {
        if (!this.mel.length) this.mel = this.phrase();
        const n = this.mel.shift(), dur = n.beats * BEAT, t = this.melT;
        if (!n.rest && this.bar >= 2) {
          const f = hz(n.deg, 1);
          const useNay = rnd() < this.mood.nay;
          if (useNay) this.nay(f / 2, t, dur * 1.05, .55 + rnd() * .2);
          else if (n.beats >= 2) { this.pluck(f, t, .5); this.tremolo(f, t + .09, dur - .1, .32); }
          else this.pluck(f, t, .38 + rnd() * .2, .1);
        }
        this.melT += dur;
      }
    },

    tick() {
      const ctx = this.ctx, horizon = ctx.currentTime + .6;
      // плавная смена настроения
      this.mood = {
        drum: this.mood.drum + (this.moodTarget.drum - this.mood.drum) * .2,
        nay: this.mood.nay + (this.moodTarget.nay - this.mood.nay) * .2
      };
      while (this.barT < horizon) { this.scheduleBar(this.barT); this.barT += BAR; this.bar++; }
      this.scheduleMelody(horizon);
    },

    async start() {
      if (!this.ctx && !this.init()) return false;
      const ctx = this.ctx;
      try { await Promise.race([ctx.resume(), new Promise(r => setTimeout(r, 400))]); } catch (e) { /* заблокировано */ }
      if (ctx.state !== 'running') return false;
      if (!this.timer) {
        this.barT = this.melT = ctx.currentTime + .1;
        this.timer = setInterval(() => this.tick(), 100);
      }
      const g = this.master.gain, now = ctx.currentTime;
      g.cancelScheduledValues(now); g.setValueAtTime(g.value, now); g.linearRampToValueAtTime(.8, now + 3.5);
      this.on = true;
      return true;
    },

    stop() {
      if (!this.ctx) return;
      const ctx = this.ctx, g = this.master.gain, now = ctx.currentTime;
      g.cancelScheduledValues(now); g.setValueAtTime(g.value, now); g.linearRampToValueAtTime(0, now + .8);
      this.on = false;
      setTimeout(() => { if (!this.on) { clearInterval(this.timer); this.timer = 0; ctx.suspend(); } }, 900);
    },

    setMood(i) { this.moodTarget = MOOD[Math.max(0, Math.min(MOOD.length - 1, i))] || MOOD[0]; }
  };

  window.PadarMusic = M;
})();
