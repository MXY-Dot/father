/* Падар — скролл, параллакс, осмон, зарраҳо, навигатсия */
(function () {
  'use strict';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const mobileQ = matchMedia('(max-width: 820px)');
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const ease = t => t * t * (3 - 2 * t);
  const lerp = (a, b, t) => a + (b - a) * t;

  /* ---------- небо: ключевые кадры для каждой секции ---------- */
  const SKY = [
    { t: '#f3d3c6', m: '#fbe4d2', b: '#fff6ea', sx: 50, sy: 56, so: 1, ss: 1.25, sc: '#fff3d6', st: 0, mo: 0, cl: .85, pe: .7 },
    { t: '#3d3a72', m: '#8b76a8', b: '#f0bcab', sx: 80, sy: 96, so: .55, ss: 1.5, sc: '#ffc9a0', st: 1, mo: 1, cl: .25, pe: 0 },
    { t: '#b4d8ee', m: '#e6eeee', b: '#fde8da', sx: 72, sy: 24, so: 1, ss: 1, sc: '#fff8e6', st: 0, mo: 0, cl: .9, pe: 1 },
    { t: '#9ccbe8', m: '#d8ebee', b: '#fff0d0', sx: 58, sy: 13, so: 1, ss: .9, sc: '#ffffff', st: 0, mo: 0, cl: .9, pe: .3 },
    { t: '#a9c6de', m: '#f2dcc0', b: '#ffe8c8', sx: 30, sy: 28, so: 1, ss: 1, sc: '#fff2d8', st: 0, mo: 0, cl: .8, pe: .15 },
    { t: '#e3a27a', m: '#f5c597', b: '#fde2c0', sx: 24, sy: 50, so: 1, ss: 1.25, sc: '#ffe6b8', st: 0, mo: 0, cl: .6, pe: .1 },
    { t: '#8c6a9c', m: '#e0928a', b: '#f7c59a', sx: 74, sy: 70, so: .95, ss: 1.55, sc: '#ffc48e', st: .25, mo: 0, cl: .45, pe: 0 },
    { t: '#211f42', m: '#57467a', b: '#c49abb', sx: 62, sy: 112, so: 0, ss: 1, sc: '#ffd9b0', st: 1, mo: .9, cl: .15, pe: 0 },
    { t: '#efb79e', m: '#f8d6c2', b: '#fff3e4', sx: 36, sy: 66, so: 1, ss: 1.3, sc: '#fff0d8', st: 0, mo: 0, cl: .8, pe: .9 },
    { t: '#f2c6b0', m: '#fbe3d2', b: '#fff7ee', sx: 50, sy: 60, so: 1, ss: 1.5, sc: '#fff4e0', st: 0, mo: 0, cl: .7, pe: .7 }
  ];
  const hex = h => [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16));
  const mixC = (a, b, t) => { const A = hex(a), B = hex(b); return `rgb(${A.map((v, i) => Math.round(lerp(v, B[i], t))).join(',')})`; };

  const world = document.querySelector('.world');
  const sections = [...document.querySelectorAll('main [data-scene]')];
  const stages = [...document.querySelectorAll('.stage')];
  const stageLayers = stages.map(s => [...s.querySelectorAll('.layer')].map(el => ({ el, d: +el.dataset.depth })));
  const stageAnims = stages.map(s => [...s.querySelectorAll('[data-anim]')].map(el => Object.assign({ el, walking: false }, JSON.parse(el.dataset.anim))));
  const heroInner = document.querySelector('.hero-inner');
  const thread = document.querySelector('.thread span');
  const mbarTitle = document.querySelector('.mbar-title');
  const mbarProg = document.querySelector('.mbar-progress b');

  let lastAct = -1;

  /* ---------- оформление карточек: михраб, звезда, орнамент ---------- */
  const STAR = '<svg viewBox="-12 -12 24 24"><g fill="none" stroke="currentColor" stroke-width="1.1"><rect x="-7.5" y="-7.5" width="15" height="15"/><rect x="-7.5" y="-7.5" width="15" height="15" transform="rotate(45)"/></g><circle r="2.4" fill="currentColor"/></svg>';
  document.querySelectorAll('.card').forEach(card => {
    card.insertAdjacentHTML('afterbegin',
      '<svg class="arch-frame" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="M5 100V60C5 36 26 22 50 5C74 22 95 36 95 60V100"/><path d="M8 100V61C8 39 28 26 50 10C72 26 92 39 92 61V100"/></svg>' +
      `<div class="khatam" aria-hidden="true">${STAR}</div>`);
    const bayt = card.querySelector('.bayt');
    if (bayt) bayt.insertAdjacentHTML('beforebegin', `<div class="orn" aria-hidden="true">${STAR}</div>`);
    const prose = card.querySelector('.prose');
    if (prose && card.closest('.chapter')) {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'more';
      b.textContent = 'Бештар';
      b.setAttribute('aria-expanded', 'false');
      b.addEventListener('click', () => {
        const open = card.classList.toggle('open');
        b.setAttribute('aria-expanded', String(open));
        b.textContent = open ? 'Камтар' : 'Бештар';
      });
      const nx = document.createElement('button');
      nx.type = 'button'; nx.className = 'more next-in';
      nx.textContent = 'Баъдӣ';
      nx.addEventListener('click', () => goNext());
      const row = document.createElement('div');
      row.className = 'card-actions';
      row.append(b, nx);
      card.appendChild(row);
    }
  });

  /* ---------- звёзды ---------- */
  (function stars() {
    const box = document.querySelector('.stars');
    for (let g = 0; g < 3; g++) {
      const shadows = [];
      for (let i = 0; i < 60; i++) {
        const a = .4 + Math.random() * .6;
        shadows.push(`${(Math.random() * 100).toFixed(2)}vw ${(Math.random() * 62).toFixed(2)}vh 0 ${Math.random() < .15 ? 1 : 0}px rgba(255,248,230,${a.toFixed(2)})`);
      }
      const i = document.createElement('i');
      i.style.boxShadow = shadows.join(',');
      i.style.animationDelay = (g * 1.4) + 's';
      box.appendChild(i);
    }
  })();

  /* ---------- навигация: точки (ПК) и мундариҷа (телефон) ---------- */
  function goTo(i) {
    const s = sections[i], r = s.getBoundingClientRect();
    const y = i === 0 ? 0 : scrollY + r.top + r.height / 2 - innerHeight / 2;
    scrollTo({ top: y, behavior: reduce ? 'auto' : 'smooth' });
  }
  function goNext() {
    const i = lastAct < 0 ? 0 : lastAct;
    goTo(i >= sections.length - 1 ? 0 : i + 1);
  }
  const nextBtn = document.querySelector('.next');
  nextBtn.addEventListener('click', goNext);
  document.querySelector('.scroll-cue')?.addEventListener('click', () => goTo(1));
  const nav = document.querySelector('.dots');
  const dots = sections.map((s, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('aria-label', s.dataset.title);
    b.innerHTML = `<span>${s.dataset.title}</span>`;
    b.addEventListener('click', () => goTo(i));
    nav.appendChild(b);
    return b;
  });
  const toc = document.getElementById('toc'), tocBtn = document.querySelector('.mbar-btn');
  const tocItems = sections.map((s, i) => {
    const li = document.createElement('li');
    li.innerHTML = `<button type="button">${s.dataset.title}</button>`;
    li.firstChild.addEventListener('click', () => { closeToc(); goTo(i); });
    toc.querySelector('.toc-list').appendChild(li);
    return li;
  });
  function openToc() { toc.hidden = false; requestAnimationFrame(() => toc.classList.add('show')); tocBtn.setAttribute('aria-expanded', 'true'); }
  function closeToc() { toc.classList.remove('show'); tocBtn.setAttribute('aria-expanded', 'false'); setTimeout(() => { toc.hidden = true; }, 300); }
  tocBtn.addEventListener('click', () => (toc.hidden ? openToc() : closeToc()));
  toc.addEventListener('click', e => { if (e.target === toc || e.target.closest('.toc-close')) closeToc(); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && !toc.hidden) closeToc(); });

  /* ---------- появление текста ---------- */
  document.querySelectorAll('[data-words]').forEach(el => {
    let n = 0;
    el.innerHTML = el.innerHTML.split(/(<br\s*\/?>)/).map(part =>
      /^<br/.test(part) ? part : part.split(/(\s+)/).map(w => /^\s+$/.test(w) || !w ? w : `<span class="w" style="--i:${n++}">${w}</span>`).join('')
    ).join('');
  });
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (mobileQ.matches && e.target.closest('.chapter')) return; // на телефоне карточками управляет активная глава
    e.target.classList.toggle('in', e.isIntersecting);
  }), { threshold: .15 });
  document.querySelectorAll('.card').forEach(el => io.observe(el));

  /* ---------- мышь (только настоящая мышь, не палец) ---------- */
  let mx = 0, my = 0, tmx = 0, tmy = 0;
  if (!reduce) addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return;
    tmx = e.clientX / innerWidth * 2 - 1; tmy = e.clientY / innerHeight * 2 - 1;
  }, { passive: true });

  /* ---------- частицы ---------- */
  const cv = document.getElementById('particles'), cx = cv.getContext('2d');
  let W = 0, H = 0, petalLevel = 0;
  function resize() {
    const dpr = Math.min(devicePixelRatio || 1, mobileQ.matches ? 1.5 : 2);
    W = innerWidth; H = innerHeight;
    cv.width = W * dpr; cv.height = H * dpr;
    cx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resize(); addEventListener('resize', resize);
  const small = mobileQ.matches;
  const NM = reduce ? 12 : small ? 28 : 55, NP = reduce ? 0 : small ? 16 : 30;
  const mote = init => ({ x: Math.random() * W, y: init ? Math.random() * H : H + 10, r: .6 + Math.random() * 1.9, vy: .12 + Math.random() * .35, vx: (Math.random() - .5) * .15, ph: Math.random() * 6.28, sp: .01 + Math.random() * .02 });
  const petal = init => ({ x: Math.random() * W, y: init ? Math.random() * H : -20, s: 3 + Math.random() * 4.5, rot: Math.random() * 6.28, vr: (Math.random() - .5) * .04, vy: .35 + Math.random() * .6, ph: Math.random() * 6.28, c: Math.random() < .5 ? '255,210,222' : '255,246,248', a: 0 });
  const motes = Array.from({ length: NM }, () => mote(true));
  const petals = Array.from({ length: NP }, () => petal(true));

  function drawParticles() {
    cx.clearRect(0, 0, W, H);
    for (const m of motes) {
      m.y -= m.vy; m.x += m.vx + Math.sin(m.ph) * .15; m.ph += m.sp;
      if (m.y < -10) Object.assign(m, mote(false));
      const a = .35 + .35 * Math.sin(m.ph * 2);
      cx.fillStyle = `rgba(255,236,196,${(a * .25).toFixed(3)})`;
      cx.beginPath(); cx.arc(m.x, m.y, m.r * 4, 0, 6.283); cx.fill();
      cx.fillStyle = `rgba(255,250,236,${a.toFixed(3)})`;
      cx.beginPath(); cx.arc(m.x, m.y, m.r, 0, 6.283); cx.fill();
    }
    const N = Math.round(petalLevel * NP);
    petals.forEach((p, i) => {
      p.y += p.vy; p.ph += .02; p.x += Math.sin(p.ph) * .6 + .25; p.rot += p.vr;
      p.a = lerp(p.a, i < N ? .85 : 0, .03);
      if (p.y > H + 20 || p.x > W + 20) Object.assign(p, petal(false), { a: p.a });
      if (p.a < .02) return;
      cx.save(); cx.translate(p.x, p.y); cx.rotate(p.rot); cx.scale(1, .55 + .45 * Math.sin(p.ph * 1.7));
      cx.fillStyle = `rgba(${p.c},${p.a.toFixed(3)})`;
      cx.beginPath(); cx.ellipse(0, 0, p.s, p.s * .62, 0, 0, 6.283); cx.fill();
      cx.restore();
    });
  }

  /* ---------- главный цикл ---------- */
  function frame() {
    const vh = innerHeight, vc = vh / 2;
    mx = lerp(mx, tmx, .05); my = lerp(my, tmy, .05);

    const info = sections.map(s => {
      const r = s.getBoundingClientRect();
      return { c: r.top + r.height / 2 - vc, h: r.height, scene: +s.dataset.scene };
    });

    // небо
    let k = 0;
    for (let i = 0; i < info.length; i++) if (info[i].c <= 0) k = i;
    const j = Math.min(k + 1, info.length - 1);
    const t = j === k ? 0 : ease(clamp(-info[k].c / (info[j].c - info[k].c)));
    const A = SKY[k], B = SKY[j], st = world.style;
    st.setProperty('--sky-t', mixC(A.t, B.t, t));
    st.setProperty('--sky-m', mixC(A.m, B.m, t));
    st.setProperty('--sky-b', mixC(A.b, B.b, t));
    st.setProperty('--sc', mixC(A.sc, B.sc, t));
    ['sx', 'sy'].forEach(p => st.setProperty('--' + p, lerp(A[p], B[p], t).toFixed(2) + '%'));
    ['so', 'ss', 'st', 'mo', 'cl'].forEach(p => st.setProperty('--' + p, lerp(A[p], B[p], t).toFixed(3)));
    petalLevel = lerp(A.pe, B.pe, t);

    // сцены
    const op = stages.map(() => ({ o: 0, d: 0 }));
    info.forEach(s => {
      const d = s.c / s.h;
      const o = clamp(1 - (Math.abs(d) - .35) / .3);
      if (o > op[s.scene].o) op[s.scene] = { o, d };
    });
    const par = mobileQ.matches ? .6 : 1;
    stages.forEach((stg, i) => {
      const { o, d } = op[i];
      stg.style.opacity = o.toFixed(3);
      stg.style.visibility = o > .001 ? 'visible' : 'hidden';
      if (o <= .001) return;
      for (const l of stageLayers[i]) {
        const ty = reduce ? 0 : d * l.d * 170 * par + my * l.d * -10;
        const tx = reduce ? 0 : mx * l.d * -22;
        l.el.style.transform = `translate3d(${tx.toFixed(1)}px,${ty.toFixed(1)}px,0)`;
      }
      const p = clamp(.5 - d);
      for (const a of stageAnims[i]) {
        const e = ease(clamp((p - a.r[0]) / (a.r[1] - a.r[0])));
        const v = a.f.map((x, n) => lerp(x, a.t[n], e));
        a.el.style.transform = `translate(${v[0].toFixed(1)}px,${v[1].toFixed(1)}px) scale(${v[2].toFixed(3)})`;
        a.el.style.opacity = v[3].toFixed(3);
        if (a.w) {
          const w = e > .002 && e < .998;
          if (w !== a.walking) { a.walking = w; a.el.classList.toggle('walking', w); }
        }
      }
    });

    // пролог, прогресс, активная глава
    const sy = scrollY;
    if (heroInner) {
      heroInner.style.transform = `translateY(${(sy * .35).toFixed(1)}px)`;
      heroInner.style.opacity = clamp(1 - sy / (vh * .75)).toFixed(3);
    }
    const prog = clamp(sy / (document.documentElement.scrollHeight - vh));
    thread.style.transform = `scaleY(${prog.toFixed(4)})`;
    mbarProg.style.transform = `scaleX(${prog.toFixed(4)})`;
    let act = 0, best = 1e9;
    info.forEach((s, i) => { if (Math.abs(s.c) < best) { best = Math.abs(s.c); act = i; } });
    if (act !== lastAct) {
      lastAct = act;
      dots.forEach((b, i) => b.classList.toggle('on', i === act));
      tocItems.forEach((li, i) => li.classList.toggle('on', i === act));
      sections.forEach((s, i) => {
        s.classList.toggle('active', i === act);
        const c = s.querySelector('.chapter .card, .card');
        if (mobileQ.matches && s.classList.contains('chapter') && c) {
          c.classList.toggle('in', i === act);
          if (i !== act && c.classList.contains('open')) c.querySelector('.more')?.click();
        }
      });
      mbarTitle.textContent = sections[act].dataset.title;
      dispatchEvent(new CustomEvent('padar:scene', { detail: act }));
      const last = act === sections.length - 1;
      nextBtn.classList.toggle('up', last);
      nextBtn.querySelector('.next-label').textContent = last ? 'Ба аввал' : 'Манзараи навбатӣ';
      nextBtn.setAttribute('aria-label', last ? 'Ба аввал' : 'Манзараи навбатӣ');
    }

    drawParticles();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  /* фото в финале: если файла нет — показываем мягкую заглушку */
  const photo = document.querySelector('.photo img');
  if (photo) {
    const fail = () => photo.closest('.photo').classList.add('empty');
    photo.addEventListener('error', fail);
    if (photo.complete && !photo.naturalWidth) fail();
  }

  /* ---------- фоновая музыка ----------
     Браузеры не дают звуку стартовать без действия человека,
     поэтому музыка включается при первом касании/клике и плавно нарастает. */
  (function music() {
    const audio = document.getElementById('bgm'), btn = document.querySelector('.music');
    if (!audio || !btn) return;
    const KEY = 'padar-music';
    let wanted = localStorage.getItem(KEY) !== 'off', fadeT = 0;
    const fade = (to, done) => {
      cancelAnimationFrame(fadeT);
      const from = audio.volume, t0 = performance.now(), dur = to > from ? 2500 : 700;
      const step = now => {
        const k = Math.min(1, (now - t0) / dur);
        audio.volume = from + (to - from) * k;
        if (k < 1) fadeT = requestAnimationFrame(step); else if (done) done();
      };
      fadeT = requestAnimationFrame(step);
    };
    const setUi = on => { btn.classList.toggle('on', on); btn.setAttribute('aria-pressed', String(on)); };
    const play = () => {
      audio.volume = 0;
      audio.play().then(() => { setUi(true); fade(.55); }).catch(() => setUi(false));
    };
    const stop = () => { setUi(false); fade(0, () => audio.pause()); };
    btn.addEventListener('click', e => {
      e.stopPropagation();
      if (audio.paused || !btn.classList.contains('on')) { wanted = true; localStorage.setItem(KEY, 'on'); play(); }
      else { wanted = false; localStorage.setItem(KEY, 'off'); stop(); }
    });
    // автозапуск: пробуем сразу; если браузер запретил — подсказка и старт от первого действия
    const hint = document.querySelector('.music-hint');
    const auto = () => {
      if (!wanted || !audio.paused) return;
      audio.volume = 0;
      audio.play().then(() => { setUi(true); fade(.55); hint?.classList.remove('show'); })
        .catch(() => { setUi(false); setTimeout(() => { if (audio.paused) hint?.classList.add('show'); }, 1800); });
    };
    auto();
    const first = () => {
      ['pointerdown', 'keydown', 'touchend'].forEach(ev => removeEventListener(ev, first, true));
      hint?.classList.remove('show');
      if (wanted && audio.paused) play();
    };
    ['pointerdown', 'keydown', 'touchend'].forEach(ev => addEventListener(ev, first, true));
    audio.addEventListener('error', () => { btn.hidden = true; }); // файла нет — кнопку прячем
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && !audio.paused) audio.pause();
      else if (!document.hidden && btn.classList.contains('on')) audio.play().catch(() => {});
    });
  })();

  document.querySelector('.to-top')?.addEventListener('click', () => scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }));
  requestAnimationFrame(() => requestAnimationFrame(() => document.body.classList.add('ready')));
})();
