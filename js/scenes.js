/* Падар — манзараҳо (SVG-иллюстрации, собираются на лету) */
(function () {
  'use strict';

  const f = n => Math.round(n * 1000) / 1000;
  function rng(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /* ---------- градиенты ---------- */
  const defs = [];
  const stopTags = s => s.map(x => `<stop offset="${x[0]}" stop-color="${x[1]}" stop-opacity="${x[2] === undefined ? 1 : x[2]}"/>`).join('');
  function lin(id, stops, attrs) {
    defs.push(`<linearGradient id="${id}" ${attrs || 'x1="0" y1="0" x2="0" y2="1"'}>${stopTags(stops)}</linearGradient>`);
    return `url(#${id})`;
  }
  function rad(id, stops) {
    defs.push(`<radialGradient id="${id}" cx=".5" cy=".5" r=".5">${stopTags(stops)}</radialGradient>`);
    return `url(#${id})`;
  }
  rad('gWarm', [[0, '#fffaf0', .95], [.22, '#ffe9bd', .72], [.6, '#ffd28f', .2], [1, '#ffd28f', 0]]);
  lin('beamG', [[0, '#fff7e2', 0], [.25, '#fff7e2', .6], [1, '#fff1d6', .06]]);
  lin('soulG', [[0, '#fffdf5'], [1, '#ffe4b8', .6]]);
  lin('poolG', [[0, '#eaf6f4', .95], [1, '#cfe6e4', .85]]);

  /* ---------- рельеф ---------- */
  function ridge({ seed = 1, base = 600, amp = 150, freq = 3, sharp = true, from = -300, to = 1900, bottom = 1700, step = 14 }) {
    const r = rng(seed);
    const comps = [.52, .26, .14, .08].map((w, i) => ({ w, k: freq * (1 + i * 1.83 + r() * .5) * Math.PI / 1600, p: r() * Math.PI * 2 }));
    let d = `M${from},${bottom}`;
    for (let x = from; x <= to; x += step) {
      let v = 0;
      for (const c of comps) { const s = Math.sin(x * c.k + c.p); v += c.w * (sharp ? 1 - Math.abs(s) : .5 + .5 * s); }
      d += `L${x},${f(base - amp * v)}`;
    }
    return d + `L${to},${bottom}Z`;
  }
  function mountains(id, base, amp, seed, freq, col, snow) {
    const top = base - amp;
    const fill = lin(id, [[0, snow || '#ffffff'], [.2, snow || '#fffaf6', .95], [.46, col], [1, col]],
      `gradientUnits="userSpaceOnUse" x1="0" y1="${top}" x2="0" y2="${f(top + amp * 1.3)}"`);
    return `<path d="${ridge({ seed, base, amp, freq, sharp: true })}" fill="${fill}"/>`;
  }
  const hills = (base, amp, seed, freq, col) => `<path d="${ridge({ seed, base, amp, freq, sharp: false })}" fill="${col}"/>`;
  function mist(id, y, col, h = 280) {
    const g = lin(id, [[0, col, 0], [.55, col, .78], [1, col, 0]]);
    return `<rect x="-300" y="${f(y - h * .55)}" width="2200" height="${h}" fill="${g}"/>`;
  }
  const glow = (x, y, r, cls) => `<circle${cls ? ` class="${cls}"` : ''} cx="${x}" cy="${y}" r="${r}" fill="url(#gWarm)"/>`;

  /* ---------- люди ----------
     Фигуры в единичных координатах: ступни в (0,0), макушка около y=-1, лицом к +x.
     Ноги и руки — отдельные группы; их качает CSS, когда на предке стоит класс .walking */

  // ткани: полосатый чапан отца, чапан сына, атлас (икат) для детской рубашки
  function stripes(id, list) {
    let x = 0, r = '';
    for (const [w, c] of list) { r += `<rect x="${f(x)}" y="-1" width="${w}" height="2" fill="${c}"/>`; x += w; }
    defs.push(`<pattern id="${id}" patternUnits="userSpaceOnUse" width="${f(x)}" height="2" y="-1">${r}</pattern>`);
  }
  stripes('chF', [[.026, '#2f4b7c'], [.012, '#3f7a62'], [.004, '#e6c46e'], [.022, '#6b3456'], [.004, '#e6c46e'], [.012, '#3f7a62']]);
  stripes('chS', [[.03, '#24615a'], [.008, '#d4ab52'], [.022, '#1f3f63'], [.008, '#d4ab52']]);
  defs.push(`<pattern id="atlas" patternUnits="userSpaceOnUse" width=".1" height=".08"><rect width=".1" height=".08" fill="#d6454d"/>` +
    `<path d="M0,.02 L.025,.04 L.05,.02 L.075,.04 L.1,.02" stroke="#f3c54a" stroke-width=".014" fill="none"/>` +
    `<path d="M0,.06 L.025,.075 L.05,.06 L.075,.075 L.1,.06" stroke="#2e8f70" stroke-width=".01" fill="none"/></pattern>`);
  lin('shadeG', [[0, '#000', .32], [.55, '#000', 0], [1, '#000', .1]], 'x1="0" y1="0" x2="1" y2="0"');
  // тонирование под освещение сцены
  const tone = (id, m) => defs.push(`<filter id="t${id}" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values="${m}"/></filter>`);
  tone('Night', '.5 0 0 0 .03 0 .48 0 0 .03 0 0 .66 0 .08 0 0 0 1 0');
  tone('Dusk', '.62 0 0 0 .03 0 .55 0 0 .03 0 0 .72 0 .06 0 0 0 1 0');
  tone('Gold', '1 0 0 0 .03 0 .88 0 0 .01 0 0 .72 0 0 0 0 0 1 0');
  tone('Eve', '.82 0 0 0 .04 0 .68 0 0 .02 0 0 .74 0 .04 0 0 0 1 0');

  const PAL = {
    father: { skin: '#d8a07a', shade: '#b47a58', robe: 'url(#chF)', sleeve: '#33507e', trim: '#1d2c4e', shirt: '#f4eee3', belt: '#b8433b', knot: '#de7a52', pants: '#2c2a34', boots: '#1b181d', hat: '#18171b', orn: '#f3efe6', hair: '#241d1f', beard: '#2a2224' },
    son: { skin: '#d9a37e', shade: '#b67c5a', robe: 'url(#chS)', sleeve: '#2a5f63', trim: '#16403b', shirt: '#f4eee3', belt: '#d2a44c', knot: '#e9c46d', pants: '#2e2b36', boots: '#1b181d', hat: '#18171b', orn: '#f3efe6', hair: '#1e1a1c', beard: '#2a2224' },
    boy: { skin: '#e0ab86', shade: '#bf8664', robe: '#f4eee3', shirt: '#f4eee3', vest: '#3c6e5a', trim: '#d9b45a', sleeve: '#efe8dc', belt: '#b8433b', knot: '#de7a52', pants: '#3a3448', boots: '#211e26', hair: '#1e1a1c', beard: '#1e1a1c' },
    child: { skin: '#e8b590', shade: '#c88f6a', robe: 'url(#atlas)', sleeve: '#d9484f', pants: '#4b3f6e', boots: '#3a2a2a', hair: '#1e1a1c', beard: '#1e1a1c' }
  };
  PAL.fatherGrey = Object.assign({}, PAL.father, { hair: '#8f8a86', beard: '#b9b3ad' });
  PAL.fatherOld = Object.assign({}, PAL.father, { skin: '#d39c7a', hair: '#e4dfd8', beard: '#f3efe9' });
  const SOUL = 'url(#soulG)';

  const KIND = {
    man: {
      hr: .078, hy: -.905, sy: -.79, sx: .12, sw: .058, hip: -.47, lw: .06,
      arms: [[[-.15, -.6], [-.15, -.43]], [[.15, -.6], [.15, -.43]]],
      body: 'M-.075,-.81 C-.13,-.8 -.152,-.75 -.152,-.67 L-.178,-.2 Q0,-.17 .178,-.2 L.152,-.67 C.152,-.75 .13,-.8 .075,-.81Z',
      trim: 'M.075,-.81 C.13,-.8 .152,-.75 .152,-.67 L.178,-.2 M-.178,-.2 Q0,-.17 .178,-.2',
      shirt: 'M.015,-.812 L.085,-.81 L.14,-.56 L.112,-.56Z',
      belt: [-.165, -.53, .33, .045, 'M.13,-.5 L.175,-.37 L.125,-.385Z']
    },
    boy: {
      hr: .092, hy: -.89, sy: -.77, sx: .11, sw: .06, hip: -.43, lw: .066,
      arms: [[[-.14, -.6], [-.14, -.45]], [[.14, -.6], [.14, -.45]]],
      body: 'M-.07,-.8 C-.12,-.79 -.135,-.74 -.135,-.66 L-.15,-.38 Q0,-.35 .15,-.38 L.135,-.66 C.135,-.74 .12,-.79 .07,-.8Z',
      vest: 'M-.07,-.8 C-.12,-.79 -.135,-.74 -.135,-.66 L-.142,-.5 L.07,-.5 L.035,-.8Z',
      trim: 'M.035,-.8 L.07,-.5 L-.142,-.5',
      belt: [-.145, -.475, .29, .03, '']
    },
    child: {
      hr: .13, hy: -.845, sy: -.68, sx: .1, sw: .08, hip: -.35, lw: .088,
      arms: [[[-.14, -.52], [-.15, -.4]], [[.14, -.52], [.15, -.4]]],
      body: 'M-.06,-.71 C-.11,-.7 -.125,-.64 -.125,-.56 L-.14,-.31 Q0,-.28 .14,-.31 L.125,-.56 C.125,-.64 .11,-.7 .06,-.71Z'
    },
    sit: {
      hr: .14, hy: -.84, sy: -.65, sx: .17, sw: .088,
      arms: [[[-.27, -.45], [-.16, -.3]], [[.27, -.45], [.16, -.3]]],
      body: 'M-.1,-.72 C-.2,-.71 -.235,-.62 -.245,-.47 L-.3,-.14 Q-.44,-.1 -.42,0 L.42,0 Q.44,-.1 .3,-.14 L.245,-.47 C.235,-.62 .2,-.71 .1,-.72Z',
      trim: 'M.1,-.72 C.2,-.71 .235,-.62 .245,-.47 L.3,-.14 Q.44,-.1 .42,0',
      shirt: 'M.03,-.725 L.11,-.72 L.2,-.48 L.16,-.48Z',
      belt: [-.25, -.46, .5, .055, 'M.2,-.42 L.26,-.3 L.19,-.31Z'],
      feet: true
    }
  };

  /* o: x,y,h,kind,pal,tone,flip,lean,tilt,hat('kalpak'),beard(true=короткая|'white'=длинная),hair,arms,hold,after,walk */
  function person(o) {
    const C = KIND[o.kind || 'man'];
    const ghost = o.pal === 'ghost';
    const P = ghost ? new Proxy({}, { get: () => SOUL }) : PAL[o.pal || 'father'];
    const { hr, hy, sw } = C;
    const custom = o.arms || [];
    const T = o.tone ? ` filter="url(#t${o.tone})"` : '';

    const arm = side => {
      const i = side > 0 ? 1 : 0, a = custom[i] || C.arms[i], swing = !custom[i];
      const dx = a[1][0] - a[0][0], dy = a[1][1] - a[0][1], dl = Math.hypot(dx, dy) || 1;
      const hx = f(a[1][0] + dx / dl * sw * .45), hyy = f(a[1][1] + dy / dl * sw * .45);
      return `<g class="${swing ? (side > 0 ? 'arm-a' : 'arm-b') : ''}">` +
        `<path d="M${f(side * C.sx)},${C.sy} L${a[0][0]},${a[0][1]} L${a[1][0]},${a[1][1]}" fill="none" stroke="${P.sleeve}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"/>` +
        (C.trim && !ghost ? `<circle cx="${a[1][0]}" cy="${a[1][1]}" r="${f(sw * .52)}" fill="${P.trim}"/>` : '') +
        `<circle cx="${hx}" cy="${hyy}" r="${f(sw * .46)}" fill="${P.skin}"/></g>`;
    };

    let legs = '';
    if (C.hip) {
      const bh = C.lw * 1.9;
      const leg = (x, cls) =>
        `<g class="leg ${cls}"><path d="M${x},${C.hip} L${x},${f(-bh + .01)}" fill="none" stroke="${P.pants}" stroke-width="${C.lw}" stroke-linecap="round"/>` +
        `<path fill="${P.boots}" d="M${f(x - C.lw * .55)},${f(-bh)} L${f(x + C.lw * .5)},${f(-bh)} L${f(x + C.lw * .55)},${f(-C.lw * .7)} Q${f(x + C.lw * 1.6)},${f(-C.lw * .65)} ${f(x + C.lw * 1.55)},0 L${f(x - C.lw * .55)},0Z"/></g>`;
      legs = leg(-.04, 'leg-b') + leg(.04, 'leg-a');
    }

    let body = `<path d="${C.body}" fill="${P.robe}"/>`;
    if (!ghost) {
      if (C.shirt) body += `<path d="${C.shirt}" fill="${P.shirt}"/>`;
      if (C.vest) body += `<path d="${C.vest}" fill="${P.vest}"/>`;
      body += `<path d="${C.body}" fill="url(#shadeG)"/>`;
      if (C.trim) body += `<path d="${C.trim}" fill="none" stroke="${P.trim}" stroke-width="${f(sw * .38)}" stroke-linecap="round"/>`;
      if (C.belt) body += `<rect x="${C.belt[0]}" y="${C.belt[1]}" width="${C.belt[2]}" height="${C.belt[3]}" rx=".008" fill="${P.belt}"/>` +
        (C.belt[4] ? `<path d="${C.belt[4]}" fill="${P.knot}"/>` : '');
      if (C.feet) body += `<path d="M.3,-.07 Q.46,-.08 .47,0 L.3,0Z" fill="${P.boots}"/>`;
    }
    const neckTop = hy + hr * .7;
    const neck = `<rect x="${f(-hr * .38)}" y="${f(neckTop - .01)}" width="${f(hr * .76)}" height="${f(C.sy - neckTop + .04)}" fill="${P.skin}"/>` +
      (ghost ? '' : `<rect x="${f(-hr * .38)}" y="${f(neckTop - .01)}" width="${f(hr * .3)}" height="${f(C.sy - neckTop + .04)}" fill="${P.shade}" opacity=".5"/>`);

    const X = k => f(hr * k), Y = k => f(hy + hr * k);
    let head = `<circle cx="0" cy="${hy}" r="${hr}" fill="${P.skin}"/>`;
    head += `<path d="M${X(.9)},${Y(-.22)} Q${X(1.28)},${Y(.16)} ${X(1.02)},${Y(.3)} L${X(.82)},${Y(.3)}Z" fill="${P.skin}"/>`;
    if (!ghost) {
      head += `<path d="M${X(-.15)},${Y(-.95)} Q${X(-1.2)},${Y(-.85)} ${X(-1.02)},${Y(.25)} Q${X(-.8)},${Y(.55)} ${X(-.48)},${Y(.38)} Q${X(-.55)},${Y(-.2)} ${X(-.1)},${Y(-.55)}Z" fill="${P.hair}"/>`;
      if (o.hair) head += `<path d="M${X(-1.03)},${Y(.15)} Q${X(-1.14)},${Y(-1.16)} ${X(.15)},${Y(-1.1)} Q${X(.98)},${Y(-1.02)} ${X(1.0)},${Y(-.38)} Q${X(.62)},${Y(-.62)} ${X(.2)},${Y(-.55)} Q${X(-.3)},${Y(-.5)} ${X(-.55)},${Y(.05)}Z" fill="${P.hair}"/>`;
      head += `<ellipse cx="${X(-.14)}" cy="${Y(.05)}" rx="${X(.15)}" ry="${X(.22)}" fill="${P.shade}"/>`;
      head += `<circle cx="${X(.45)}" cy="${Y(.28)}" r="${X(.2)}" fill="#e98a78" opacity=".3"/>`;
      head += `<ellipse cx="${X(.56)}" cy="${Y(-.08)}" rx="${X(.085)}" ry="${X(.11)}" fill="#2a1d1d"/><circle cx="${X(.59)}" cy="${Y(-.12)}" r="${X(.03)}" fill="#fff" opacity=".8"/>`;
      head += `<path d="M${X(.36)},${Y(-.3)} Q${X(.58)},${Y(-.42)} ${X(.82)},${Y(-.31)}" fill="none" stroke="${P.beard}" stroke-width="${X(.09)}" stroke-linecap="round"/>`;
    }
    if (o.beard) {
      const chin = o.beard === 'white' ? 1.95 : 1.3;
      head += `<path d="M${X(-.08)},${Y(.12)} Q${X(-.15)},${Y(chin * .7)} ${X(.3)},${Y(chin)} Q${X(.85)},${Y(chin * .95)} ${X(1.02)},${Y(.72)} Q${X(1.04)},${Y(.45)} ${X(.9)},${Y(.42)} Q${X(.72)},${Y(.66)} ${X(.5)},${Y(.6)} Q${X(.22)},${Y(.52)} ${X(.14)},${Y(.18)}Z" fill="${P.beard}"/>`;
      head += `<path d="M${X(.5)},${Y(.43)} Q${X(.78)},${Y(.36)} ${X(1.0)},${Y(.42)}" fill="none" stroke="${P.beard}" stroke-width="${X(.13)}" stroke-linecap="round"/>`;
    }
    if (!ghost) head += `<path d="M${X(.68)},${Y(.56)} Q${X(.8)},${Y(.62)} ${X(.92)},${Y(.54)}" fill="none" stroke="#8a4b3e" stroke-width="${X(.05)}" stroke-linecap="round" opacity=".8"/>`;
    if (o.hat === 'kalpak') { // чёрная тюбетейка с белыми «перчиками» (чустская), как у дедушки на фото
      head += `<path d="M${X(-1.04)},${Y(-.28)} C${X(-1.04)},${Y(-.8)} ${X(-1.0)},${Y(-1.28)} ${X(-.82)},${Y(-1.4)} Q0,${Y(-1.5)} ${X(.82)},${Y(-1.4)} C${X(1.0)},${Y(-1.28)} ${X(1.04)},${Y(-.8)} ${X(1.04)},${Y(-.28)} Q0,${Y(-.46)} ${X(-1.04)},${Y(-.28)}Z" fill="${P.hat}"/>`;
      if (!ghost) {
        const pep = (cx, cy, rot) => `<path transform="translate(${X(cx)},${Y(cy)}) rotate(${rot}) scale(${X(.2)})" d="M0,-1 C.65,-.55 .6,.55 0,1 C-.28,.45 -.28,-.45 0,-1Z" fill="${P.orn}"/>`;
        head += pep(.45, -.88, 25) + pep(-.45, -.88, -25) + pep(0, -.95, 0);
        head += `<path d="M${X(-1.0)},${Y(-.42)} Q0,${Y(-.6)} ${X(1.0)},${Y(-.42)}" fill="none" stroke="${P.orn}" stroke-width="${X(.05)}" stroke-dasharray="${X(.07)} ${X(.06)}"/>`;
        head += `<path d="M${X(-.82)},${Y(-1.38)} Q0,${Y(-1.47)} ${X(.82)},${Y(-1.38)}" fill="none" stroke="${P.orn}" stroke-width="${X(.035)}" opacity=".7"/>`;
      }
    }
    head = `<g transform="rotate(${o.tilt || 0} 0 ${f(neckTop + .02)})">${head}</g>`;

    return `<g transform="translate(${o.x},${o.y}) scale(${o.flip ? -1 : 1},1) rotate(${o.lean || 0}) scale(${o.h})">` +
      `<g class="body" style="--step:${o.walk || .62}s">` +
      `<g${T}>${arm(-1)}${legs}${body}${neck}${arm(1)}</g>${o.hold || ''}<g${T}>${head}${o.after || ''}</g>` +
      `</g></g>`;
  }

  /* младенец — запелёнатый свёрток (в единицах фигуры): одеяльце с узором, лента-тасма,
     капюшон закрывает голову, видно только личико с глазками */
  defs.push(`<pattern id="swaddle" patternUnits="userSpaceOnUse" width=".14" height=".14">` +
    `<rect width=".14" height=".14" fill="#f8e6e3"/>` +
    `<circle cx=".035" cy=".035" r=".018" fill="#e9a3b2"/><circle cx=".035" cy=".035" r=".007" fill="#fff"/>` +
    `<circle cx=".105" cy=".105" r=".012" fill="#9fc7bd"/><circle cx=".105" cy=".035" r=".005" fill="#d9b45a"/><circle cx=".035" cy=".105" r=".005" fill="#d9b45a"/></pattern>`);
  rad('babyGlow', [[0, '#fff6e0', .7], [.6, '#ffe4b0', .25], [1, '#ffe4b0', 0]]);
  const baby = (x = .12, y = -.585, s = .29, rot = -10) =>
    `<g transform="translate(${x},${y}) rotate(${rot}) scale(${s})">` +
    `<ellipse class="pulse" cx=".05" cy="0" rx=".95" ry=".7" fill="url(#babyGlow)"/>` +
    // тело-свёрток
    `<path d="M-.52,.02 C-.54,-.17 -.3,-.23 .05,-.21 C.32,-.2 .5,-.14 .55,-.02 C.58,.1 .45,.21 .1,.22 C-.25,.23 -.5,.2 -.52,.02Z" fill="url(#swaddle)" stroke="#e3b9b4" stroke-width=".02"/>` +
    // складки одеяла
    `<path d="M-.4,-.12 Q-.2,-.02 -.42,.12 M.0,-.19 Q.1,.0 .02,.2" fill="none" stroke="#dcaaa8" stroke-width=".018" stroke-linecap="round"/>` +
    // лента-тасма с бантиком
    `<path d="M-.16,-.22 Q-.1,0 -.17,.22" fill="none" stroke="#c8423b" stroke-width=".06"/>` +
    `<path d="M-.15,-.02 l-.09,-.07 l.01,.12Z M-.13,-.02 l.09,-.07 l-.01,.12Z" fill="#d9574d"/><circle cx="-.14" cy="-.02" r=".025" fill="#b8362f"/>` +
    // капюшон
    `<path d="M.18,-.24 C.42,-.31 .66,-.18 .66,.0 C.66,.18 .44,.28 .2,.22 C.26,.1 .26,-.12 .18,-.24Z" fill="#f3d6d6" stroke="#e3b9b4" stroke-width=".02"/>` +
    `<path d="M.27,-.2 C.48,-.24 .6,-.1 .59,.0 C.58,.11 .46,.2 .3,.18" fill="none" stroke="#fff" stroke-width=".035" stroke-linecap="round" opacity=".9"/>` +
    // личико повёрнуто вверх-назад — к лицу отца; глазки смотрят на него
    `<ellipse cx=".41" cy="-.05" rx=".11" ry=".125" transform="rotate(-38 .41 -.05)" fill="#f1c3a0"/>` +
    `<ellipse cx=".47" cy=".02" rx=".05" ry=".028" transform="rotate(-38 .47 .02)" fill="#eaa08c" opacity=".45"/>` +
    `<path d="M.44,.02 Q.47,.035 .49,.015" fill="none" stroke="#b5655a" stroke-width=".012" stroke-linecap="round"/>` +
    `<ellipse cx=".35" cy="-.07" rx=".019" ry=".025" transform="rotate(-38 .35 -.07)" fill="#3a2a2a"/>` +
    `<ellipse cx=".42" cy="-.12" rx=".019" ry=".025" transform="rotate(-38 .42 -.12)" fill="#3a2a2a"/>` +
    `<circle cx=".343" cy="-.08" r=".007" fill="#fff"/><circle cx=".413" cy="-.13" r=".007" fill="#fff"/>` +
    `</g>`;
  /* руки отца: одна снизу под свёртком, вторая поддерживает голову */
  const CRADLE = [[[-.06, -.55], [.12, -.515]], [[.2, -.6], [.27, -.565]]];

  /* ---------- природа и архитектура ---------- */
  function chinar(x, y, s, col, trunk, seed, n = 17) {
    const r = rng(seed);
    let c = '', hl = '';
    for (let i = 0; i < n; i++) {
      const a = r() * Math.PI * 2, d = Math.sqrt(r());
      c += `<circle cx="${f(Math.cos(a) * d * .36)}" cy="${f(-.74 + Math.sin(a) * d * .19)}" r="${f(.12 + r() * .1)}"/>`;
    }
    for (let i = 0; i < 9; i++) hl += `<circle cx="${f(-.28 + r() * .42)}" cy="${f(-.88 + r() * .16)}" r="${f(.03 + r() * .035)}"/>`;
    return `<g transform="translate(${x},${y}) scale(${s})">` +
      `<path fill="${trunk}" d="M-.055,0 C-.03,-.18 -.045,-.32 -.02,-.56 L.025,-.56 C.04,-.32 .03,-.18 .065,0 Z"/>` +
      `<path d="M-.01,-.38 Q-.13,-.48 -.23,-.56 M.01,-.44 Q.12,-.55 .21,-.64" stroke="${trunk}" stroke-width=".022" fill="none" stroke-linecap="round"/>` +
      `<g class="sway" fill="${col}">${c}<g fill="#fff" opacity=".07">${hl}</g></g></g>`;
  }
  function apricot(x, y, s, col, trunk, seed) {
    const r = rng(seed);
    let c = '', b = '';
    for (let i = 0; i < 11; i++) {
      const a = r() * Math.PI * 2, d = Math.sqrt(r());
      c += `<circle cx="${f(Math.cos(a) * d * .3)}" cy="${f(-.62 + Math.sin(a) * d * .15)}" r="${f(.1 + r() * .08)}"/>`;
    }
    for (let i = 0; i < 90; i++) {
      const a = r() * Math.PI * 2, d = Math.sqrt(r());
      b += `<circle cx="${f(Math.cos(a) * d * .42)}" cy="${f(-.62 + Math.sin(a) * d * .25)}" r="${f(.008 + r() * .012)}" fill="${r() < .5 ? '#fff5f7' : '#ffc9d6'}"/>`;
    }
    return `<g transform="translate(${x},${y}) scale(${s})">` +
      `<path fill="${trunk}" d="M-.04,0 C-.02,-.2 -.05,-.35 -.08,-.5 L-.05,-.52 C-.01,-.4 .01,-.4 .03,-.5 L.06,-.49 C.03,-.35 .02,-.2 .05,0Z"/>` +
      `<g class="sway"><g fill="${col}">${c}</g>${b}</g></g>`;
  }
  const cypress = (x, y, h, col, w = .15) =>
    `<path transform="translate(${x},${y}) scale(${f(h * w)},${h})" fill="${col}" d="M0,0 C-.5,-.25 -.45,-.7 0,-1 C.45,-.7 .5,-.25 0,0Z"/>`;
  /* стрельчатая арка (для окон, дверей, айвона) */
  const archPath = (cx, y, w, h) => {
    const l = cx - w / 2, r = cx + w / 2, sh = y - h + w * .55;
    return `M${l},${y} L${l},${f(sh)} Q${l},${f(y - h + w * .18)} ${cx},${y - h} Q${r},${f(y - h + w * .18)} ${r},${f(sh)} L${r},${y}Z`;
  };
  /* таджикский дом с айвоном: резные колонны, стрельчатые окна */
  function house(x, y, w, h, col, win) {
    const l = x - w / 2;
    let cols = '';
    for (let i = 0; i < 4; i++) {
      const cx = l + w * .52 + i * w * .14;
      cols += `<rect x="${f(cx - 3)}" y="${y - h + 6}" width="6" height="${h - 6}"/><rect x="${f(cx - 8)}" y="${y - h + 6}" width="16" height="8" rx="3"/>`;
    }
    return `<g fill="${col}">` +
      `<rect x="${l}" y="${y - h}" width="${w}" height="${h}"/>` +
      `<rect x="${l - 16}" y="${y - h - 14}" width="${w + 32}" height="16" rx="3"/></g>` +
      `<rect x="${f(l + w * .46)}" y="${y - h + 2}" width="${f(w * .54)}" height="${h - 2}" fill="#000" opacity=".2"/>` +
      `<g fill="${col}">${cols}</g>` +
      (win ? glow(l + w * .22, y - h * .5, 90, 'pulse') : '') +
      `<path d="${archPath(f(l + w * .22), f(y - h * .28), f(w * .17), f(h * .5))}" fill="${win || '#000'}" opacity="${win ? 1 : .18}"/>`;
  }
  /* мечеть: купол, барабан, два минарета, полумесяцы */
  function mosque(x, y, s, col) {
    const crescent = (cx, cy, r) => `<path d="M${f(cx + r * .3)},${f(cy - r)} A${r},${r} 0 1,0 ${f(cx + r * .3)},${f(cy + r)} A${f(r * .8)},${f(r * .8)} 0 1,1 ${f(cx + r * .3)},${f(cy - r)}Z"/>`;
    const minaret = mx => `<rect x="${f(mx - .035)}" y="-1" width=".07" height="1"/><rect x="${f(mx - .065)}" y="-.78" width=".13" height=".035" rx=".01"/>` +
      `<rect x="${f(mx - .05)}" y="-1.03" width=".1" height=".04"/><path d="M${f(mx - .045)},-1.03 Q${mx},-1.16 ${f(mx + .045)},-1.03Z"/>` +
      `<path d="M${mx},-1.12 L${mx},-1.17" stroke="${col}" stroke-width=".008"/>` + crescent(mx, -1.19, .018);
    let arches = '';
    for (let i = -2; i <= 2; i++) arches += `<path d="${archPath(f(i * .16), -.03, .08, .18)}" fill="#000" opacity=".16"/>`;
    return `<g transform="translate(${x},${y}) scale(${s})" fill="${col}">` +
      `<rect x="-.45" y="-.34" width=".9" height=".34"/><rect x="-.48" y="-.37" width=".96" height=".04"/>` +
      `<rect x="-.2" y="-.48" width=".4" height=".12"/>` +
      `<path d="M-.22,-.48 C-.25,-.66 -.1,-.74 0,-.84 C.1,-.74 .25,-.66 .22,-.48Z"/>` +
      `<path d="M0,-.84 L0,-.9" stroke="${col}" stroke-width=".01"/>` + crescent(0, -.92, .025) +
      minaret(-.56) + minaret(.56) + arches + `</g>`;
  }
  function topchan(x1, x2, y, col, carpet) {
    const w = x2 - x1;
    let suz = '';
    for (let x = x1 + 22; x < x2 - 14; x += 22) suz += `<circle cx="${x}" cy="${y - 3.5}" r="2.6" fill="${(x / 22 | 0) % 2 ? '#f3d7a8' : '#5fb0a8'}"/>`;
    return `<g fill="${col}"><rect x="${x1}" y="${y - 2}" width="${w}" height="14" rx="3"/>` +
      `<rect x="${x1 + 8}" y="${y + 10}" width="9" height="46"/><rect x="${x2 - 17}" y="${y + 10}" width="9" height="46"/><rect x="${x1 + w / 2 - 4}" y="${y + 10}" width="9" height="40"/>` +
      `<rect x="${x1}" y="${y - 52}" width="6" height="52"/><rect x="${x2 - 6}" y="${y - 52}" width="6" height="52"/><rect x="${x1}" y="${y - 54}" width="${w}" height="5" rx="2"/></g>` +
      `<rect x="${x1 + 10}" y="${y - 8}" width="${w - 20}" height="9" rx="2" fill="${carpet}"/>` + suz;
  }
  function meadow(seed, n, x0, x1, y0, y1, cols) {
    const r = rng(seed); let s = '';
    for (let i = 0; i < n; i++) {
      const x = x0 + r() * (x1 - x0), y = y0 + r() * (y1 - y0), k = (y - y0) / (y1 - y0);
      s += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(1.4 + k * 3.6)}" fill="${cols[i % cols.length]}" opacity="${f(.5 + k * .45)}"/>`;
    }
    return s;
  }
  function tulips(seed, n, x0, x1, y0, y1) {
    const r = rng(seed); let s = '';
    for (let i = 0; i < n; i++) {
      const x = x0 + r() * (x1 - x0), y = y0 + r() * (y1 - y0), k = .6 + (y - y0) / (y1 - y0) * 1.1;
      const col = ['#e86a6a', '#f08a7a', '#f4b0a0', '#e9575f'][i % 4];
      s += `<g transform="translate(${f(x)},${f(y)}) scale(${f(k)})"><path d="M0,0 Q1,-10 0,-18" stroke="#7d9a68" stroke-width="1.6" fill="none"/>` +
        `<path d="M0,-4 Q-7,-10 -6,-16" stroke="#8aa874" stroke-width="2.2" fill="none" stroke-linecap="round"/>` +
        `<path fill="${col}" d="M-5,-17 Q-6,-27 -2.5,-30 L0,-25 L2.5,-30 Q6,-27 5,-17 Q0,-14 -5,-17Z"/></g>`;
    }
    return s;
  }
  function branch(x, y, s, flip, seed) {
    const r = rng(seed);
    const P = t => { const b = 2 * (1 - t) * t, c = t * t; return [b * .45 + c * .95, b * .02 + c * .36]; };
    let g = '';
    for (let i = 0; i < 9; i++) {
      const [x0, y0] = P(i / 9), [x1, y1] = P((i + 1) / 9);
      g += `<line x1="${f(x0)}" y1="${f(y0)}" x2="${f(x1)}" y2="${f(y1)}" stroke-width="${f(.034 * (1 - i / 9) + .006)}"/>`;
    }
    [.28, .48, .66, .82].forEach(t => {
      const [px, py] = P(t);
      g += `<line x1="${f(px)}" y1="${f(py)}" x2="${f(px + .05 + r() * .06)}" y2="${f(py + .05 + r() * .07)}" stroke-width=".008"/>`;
    });
    let fl = '';
    for (let i = 0; i < 38; i++) {
      const [px, py] = P(.1 + r() * .9), z = .013 + r() * .012;
      const cx = px + (r() - .5) * .14, cy = py + (r() - .25) * .12;
      const col = r() < .55 ? '#fff4f6' : '#ffd2dd';
      let pet = '';
      for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2 + r(); pet += `<circle cx="${f(cx + Math.cos(a) * z * .85)}" cy="${f(cy + Math.sin(a) * z * .85)}" r="${f(z * .72)}"/>`; }
      fl += `<g fill="${col}">${pet}</g><circle cx="${f(cx)}" cy="${f(cy)}" r="${f(z * .38)}" fill="#e494a9"/>`;
    }
    return `<g transform="translate(${x},${y}) scale(${flip ? -s : s},${s})"><g class="sway-b"><g stroke="#6e4c4f" stroke-linecap="round" opacity=".9">${g}</g>${fl}</g></g>`;
  }
  /* фонус — исламский фонарь */
  const lantern = (x, y, len) =>
    `<path d="M${x},${y} L${x},${y + len}" stroke="#4a3446" stroke-width="2"/>` + glow(x, y + len + 22, 85, 'pulse') +
    `<g transform="translate(${x},${y + len})"><path d="M-6,0 L6,0 L9,8 L-9,8Z" fill="#c89a5e"/>` +
    `<path d="M-9,8 Q-13,24 -7,38 L7,38 Q13,24 9,8Z" fill="#ffd894"/><path d="M-9,8 Q-13,24 -7,38 M9,8 Q13,24 7,38 M0,8 L0,38" stroke="#c89a5e" stroke-width="1.2" fill="none"/>` +
    `<path d="M-8,38 L8,38 L4,46 L-4,46Z" fill="#c89a5e"/><path d="M0,0 L0,-8" stroke="#c89a5e" stroke-width="2"/></g>`;

  const L = (depth, inner, cls) => `<svg class="layer${cls ? ' ' + cls : ''}" data-depth="${depth}" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMax slice">${inner}</svg>`;
  const anim = (o, inner) => `<g data-anim='${JSON.stringify(o)}'>${inner}</g>`;

  const S = [];

  /* 0 — Пролог: райский сад (чорбоғ) */
  S.push([
    L(.12, mountains('sn0', 610, 260, 3, 2.2, '#cbb9d6') + mist('m0', 600, '#fdeee2')),
    L(.3, hills(700, 80, 7, 4, '#e3c8c6') + mosque(1060, 712, 150, '#dcbcc0') + mist('m0b', 712, '#fff1e6', 170)),
    L(.7,
      [120, 215, 300, 1300, 1385, 1480].map((x, i) => cypress(x, 790, 250 + (i % 3) * 40, '#9aa58a')).join('') +
      [440, 1160].map((x, i) => cypress(x, 790, 190 + i * 15, '#a7b195')).join('') +
      hills(812, 34, 11, 3, '#cfd5af') +
      `<ellipse cx="800" cy="835" rx="250" ry="24" fill="url(#poolG)"/><ellipse cx="800" cy="835" rx="250" ry="24" fill="none" stroke="#e2c79e" stroke-width="3"/>` +
      meadow(12, 120, -100, 1700, 800, 900, ['#fff', '#ffd6df', '#fff1b8', '#ffffff']) +
      tulips(13, 26, 200, 1400, 830, 900) +
      `<g class="stroll walking">` +
      person({ x: 812, y: 802, h: 118, flip: true, hat: 'kalpak', beard: true, pal: 'father', walk: .7, arms: [null, [[.17, -.6], [.2, -.42]]] }) +
      person({ x: 765, y: 802, h: 64, kind: 'child', flip: true, hair: true, pal: 'child', walk: .45, arms: [[[-.16, -.74], [-.2, -.83]]] }) +
      `</g>`),
    L(1.7, branch(-40, -30, 760, false, 21) + branch(1640, -10, 620, true, 22), 'fore')
  ]);

  /* 1 — Таваллуд: предрассветная ночь */
  S.push([
    L(.12, mountains('sn1', 610, 240, 21, 2.4, '#7a6ca0', '#e4daf2') + mist('m1', 610, '#c9a2b9')),
    L(.3, hills(705, 70, 22, 3.6, '#66588a') + mosque(560, 716, 140, '#5c4f82') + mist('m1b', 720, '#b48fae', 200)),
    L(.75,
      chinar(1430, 808, 560, '#463b66', '#3c3258', 24) +
      house(1160, 806, 280, 160, '#4a3e68', '#ffd99a') +
      hills(820, 26, 25, 3, '#4d4170') +
      person({ x: 930, y: 808, h: 335, pal: 'father', tone: 'Night', hat: 'kalpak', beard: true, tilt: 16, arms: CRADLE, hold: baby() }), 'figs')
  ]);

  /* 2 — Қадамҳои аввал: весенний сад */
  S.push([
    L(.12, mountains('sn2', 590, 230, 31, 2.1, '#a9bdd6') + mist('m2', 590, '#f4ece4')),
    L(.3, hills(695, 80, 32, 3.4, '#b5cda6') + mist('m2b', 705, '#fbf1e6', 200)),
    L(.75,
      apricot(380, 812, 420, '#9fb98a', '#6d5a4c', 33) +
      apricot(1220, 812, 330, '#a7c092', '#6d5a4c', 34) +
      hills(822, 26, 35, 3, '#a7c493') +
      meadow(36, 140, -100, 1700, 805, 900, ['#fff', '#ffe2ea', '#fff3b0']) +
      tulips(37, 34, 100, 1500, 830, 900) +
      anim({ r: [.1, .9], f: [110, 0, 1, 1], t: [-110, 0, 1, 1], w: 1 },
        person({ x: 830, y: 808, h: 320, flip: true, pal: 'father', hat: 'kalpak', beard: true, tilt: 12, walk: .8, arms: [null, [[.22, -.6], [.3, -.36]]] }) +
        person({ x: 718, y: 808, h: 125, kind: 'child', flip: true, hair: true, pal: 'child', tilt: -10, walk: .4, arms: [[[-.14, -.78], [-.15, -.92]]] })), 'figs')
  ]);

  /* 3 — Дониш: под чинаром */
  const letters = ['ا', 'ب', 'پ', 'ت', 'ج', 'د', 'ر', 'س', 'ن'].map((ch, i) =>
    `<text class="float-letter" x="${905 + (i % 3) * 22 - 22}" y="${690 - (i % 2) * 10}" style="animation-delay:${i * .9}s">${ch}</text>`).join('');
  S.push([
    L(.12, mountains('sn3', 570, 210, 41, 2.3, '#a8bfd8') + mist('m3', 570, '#fbf2dc')),
    L(.3, hills(690, 70, 42, 3.2, '#bed3a8') + mist('m3b', 700, '#fff6e4', 200)),
    L(.75,
      chinar(965, 815, 650, '#86a173', '#6f5a48', 43, 19) +
      hills(822, 20, 44, 3, '#b2c795') +
      meadow(45, 90, -100, 1700, 812, 900, ['#fff', '#fff3b0', '#ffe2ea']) +
      topchan(820, 1120, 770, '#8a6a52', '#b8524a') +
      person({ x: 1050, y: 765, h: 195, kind: 'sit', flip: true, pal: 'father', hat: 'kalpak', beard: true, tilt: 10, arms: [null, [[.33, -.5], [.44, -.36]]] }) +
      person({
        x: 900, y: 765, h: 138, kind: 'sit', pal: 'boy', hair: true, tilt: 14,
        arms: [[[-.2, -.38], [.12, -.38]], [[.27, -.4], [.3, -.42]]],
        hold: `<g>${glow(.2, -.44, .32)}<path d="M.06,-.36 L.2,-.4 L.2,-.52 L.06,-.47Z M.2,-.4 L.34,-.36 L.34,-.47 L.2,-.52Z" fill="#fff8ea" stroke="#e8cfa6" stroke-width=".01"/></g>`
      }) + letters, 'figs')
  ]);

  /* 4 — Роҳ */
  const pop = (x, y, h, c) => cypress(x, y, h, c, .12);
  S.push([
    L(.12, mountains('sn4', 590, 260, 51, 2, '#c2b2cc') + mist('m4', 585, '#fde6cc')),
    L(.3, hills(705, 80, 52, 3, '#d8bba0') + mist('m4b', 710, '#fff0dc', 200)),
    L(.75,
      hills(830, 40, 53, 2.5, '#c9b48a') +
      `<path d="M500,1700 C600,1000 688,800 690,700 L702,700 C712,800 880,1000 1050,1700Z" fill="#f6e5c8" opacity=".92"/>` +
      [[612, 800, 300], [648, 765, 200], [670, 730, 120], [684, 712, 70]].map(p => pop(p[0], p[1], p[2], '#8d9a6e')).join('') +
      [[850, 840, 330], [772, 772, 210], [732, 736, 130], [712, 713, 72]].map(p => pop(p[0], p[1], p[2], '#93a073')).join('') +
      `<rect x="-200" y="740" width="650" height="90" fill="#b99a7c"/><rect x="-200" y="732" width="650" height="10" fill="#a98a6e"/>` +
      `<rect x="446" y="690" width="18" height="140" fill="#9a7b60"/><rect x="584" y="690" width="18" height="140" fill="#9a7b60"/>` +
      `<path d="M446,700 L446,668 Q446,640 524,612 Q602,640 602,668 L602,700" fill="none" stroke="#9a7b60" stroke-width="12"/>` +
      person({ x: 524, y: 832, h: 330, pal: 'fatherGrey', hat: 'kalpak', beard: 'white', tilt: -6, arms: [null, [[.25, -.92], [.24, -1.1]]] }) +
      anim({ r: [.22, .88], f: [0, 0, 1, 1], t: [-66, -128, .26, .35], w: 1 },
        person({ x: 762, y: 832, h: 290, kind: 'boy', pal: 'boy', hair: true, walk: .55, arms: [null, [[.1, -.66], [.02, -.78]]], after: `<circle cx="-.1" cy="-.66" r=".1" fill="#8a5a3c"/><path d="M-.1,-.76 Q-.1,-.7 -.06,-.66" fill="none" stroke="#c8954a" stroke-width=".012"/><path d="M-.04,-.78 L.06,-.5" stroke="#5a3a28" stroke-width=".018"/>` })), 'figs')
  ]);

  /* 5 — Бозгашт: золотой час */
  S.push([
    L(.12, mountains('sn5', 600, 240, 61, 2.2, '#d3a58e', '#fff1e2') + mist('m5', 600, '#fbd9b4')),
    L(.3, hills(705, 70, 62, 3.4, '#d29672') + mosque(330, 714, 130, '#c58a6c') + mist('m5b', 715, '#fde0bd', 200)),
    L(.75,
      chinar(560, 815, 620, '#8b6a4c', '#6e4f3a', 63) +
      house(1330, 812, 300, 170, '#a8735a', '#ffe1a8') +
      hills(826, 24, 64, 3, '#bf8a62') +
      meadow(65, 70, -100, 1700, 815, 900, ['#ffe9c2', '#fff', '#ffd1b5']) +
      person({ x: 900, y: 812, h: 305, pal: 'fatherOld', tone: 'Gold', hat: 'kalpak', beard: 'white', lean: 4, tilt: 18, arms: CRADLE, hold: baby() }) +
      anim({ r: [.05, .42], f: [300, 0, 1, 1], t: [0, 0, 1, 1], w: 1 },
        person({ x: 1035, y: 812, h: 338, flip: true, pal: 'son', tone: 'Gold', hair: true, beard: true, tilt: 10, walk: .65 })), 'figs')
  ]);

  /* 6 — Шом: чай на суфе */
  S.push([
    L(.12, mountains('sn6', 610, 220, 71, 2.3, '#b68aa2', '#ffe3d6') + mist('m6', 610, '#f2b99a')),
    L(.3, hills(708, 60, 72, 3, '#a97489') + mosque(1180, 718, 135, '#9a6a80') + mist('m6b', 718, '#f0b094', 200)),
    L(.75,
      chinar(740, 818, 720, '#5e4458', '#4a3446', 73, 20) +
      lantern(872, 452, 62) +
      hills(828, 22, 74, 3, '#86596c') +
      topchan(560, 900, 772, '#5a3e4c', '#9a4a55') +
      person({ x: 640, y: 768, h: 182, kind: 'sit', pal: 'fatherOld', tone: 'Eve', hat: 'kalpak', beard: 'white', lean: 6, tilt: 8, arms: [null, [[.25, -.42], [.31, -.32]]], after: `<path d="M.27,-.36 h.1 l-.015,.06 h-.07Z" fill="#f6e3c8"/>` }) +
      person({ x: 830, y: 768, h: 200, kind: 'sit', flip: true, pal: 'son', tone: 'Eve', hair: true, beard: true, tilt: 14, arms: [null, [[.25, -.5], [.33, -.53]]] }) +
      `<g fill="#e6e2ec"><ellipse cx="748" cy="666" rx="17" ry="13"/><rect x="740" y="650" width="16" height="6" rx="2"/><path d="M733,668 Q722,668 716,676 L719,678 Q726,673 735,674Z"/></g><g fill="#3a62a8"><circle cx="742" cy="664" r="2.4"/><circle cx="751" cy="670" r="2.4"/><circle cx="755" cy="661" r="2"/></g>` +
      `<path class="stream" d="M717,678 L717,754" stroke="#e9b77a" stroke-width="2.2" fill="none"/>` +
      `<path d="M708,754 h18 l-3,10 h-12Z" fill="#f6e3c8"/>` +
      `<path class="steam" d="M716,744 q-6,-12 0,-22 q6,-10 0,-22" stroke="#fff" stroke-width="2" fill="none" opacity=".6"/>` +
      `<path class="steam s2" d="M700,712 q-5,-10 0,-18 q5,-9 0,-18" stroke="#fff" stroke-width="2" fill="none" opacity=".5"/>`, 'figs')
  ]);

  /* 7 — Нур: уход отца */
  let motes = '';
  { const r = rng(77); for (let i = 0; i < 26; i++) motes += `<circle class="rise" cx="${f(960 + (r() - .5) * 220)}" cy="${f(520 + r() * 260)}" r="${f(1.5 + r() * 3)}" fill="#fff6dc" style="animation-delay:${f(r() * 6)}s;animation-duration:${f(5 + r() * 5)}s"/>`; }
  S.push([
    L(.12, mountains('sn7', 610, 230, 81, 2.4, '#4d4679', '#bcb0d9') + mist('m7', 610, '#9c82ad')),
    L(.3, hills(708, 60, 82, 3, '#3e3768') + mosque(560, 720, 150, '#3a3263') + glow(560, 650, 60, 'pulse-slow') + mist('m7b', 718, '#7f6a99', 200)),
    L(.5,
      `<path d="M935,-200 L1085,-200 L1150,820 L870,820Z" fill="url(#beamG)" opacity=".22"/>` +
      `<path d="M965,-200 L1055,-200 L1100,820 L920,820Z" fill="url(#beamG)" opacity=".3"/>` +
      `<path d="M990,-200 L1030,-200 L1055,820 L965,820Z" fill="url(#beamG)" opacity=".35"/>`, 'beam'),
    L(.75,
      chinar(1300, 818, 640, '#2f2953', '#28224a', 83, 12) +
      hills(828, 22, 84, 3, '#332c58') +
      topchan(1160, 1440, 772, '#28224a', '#4a3a6a') +
      person({ x: 880, y: 815, h: 332, pal: 'son', tone: 'Dusk', hair: true, beard: true, tilt: -20, arms: [null, [[.16, -.62], [.04, -.66]]] }) +
      anim({ r: [.3, .95], f: [0, 0, 1, .95], t: [0, -360, 1.06, 0] },
        glow(1010, 640, 260) +
        `<g opacity=".88">` + person({ x: 1010, y: 815, h: 325, flip: true, pal: 'ghost', hat: 'kalpak', beard: 'white', beardColor: '#ffffff', tilt: -6 }) + `</g>`) +
      motes, 'figs')
  ]);

  /* 8 — Идома: новый рассвет */
  S.push([
    L(.12, mountains('sn8', 600, 250, 91, 2.2, '#d5b2b5') + mist('m8', 600, '#fde8d8')),
    L(.3, hills(700, 70, 92, 3.3, '#c5cfa4') + mosque(1250, 712, 140, '#d2b6a8') + mist('m8b', 712, '#fff1e4', 200) + glow(520, 210, 230, 'pulse-slow')),
    L(.75,
      chinar(500, 818, 680, '#8aa476', '#6c5747', 93, 20) +
      hills(826, 24, 94, 3, '#aec28c') +
      `<path d="M880,820 L880,738 M880,770 Q865,758 857,746 M880,758 Q895,746 901,734" stroke="#6c5747" stroke-width="5" fill="none" stroke-linecap="round"/>` +
      `<g fill="#9cc07e" class="sway">${[[880, 730, 13], [861, 742, 10], [899, 730, 11], [870, 722, 9], [890, 718, 9]].map(c => `<circle cx="${c[0]}" cy="${c[1]}" r="${c[2]}"/>`).join('')}</g>` +
      glow(880, 735, 60) +
      meadow(95, 140, -100, 1700, 812, 900, ['#fff', '#ffdfe7', '#fff2b0']) +
      tulips(96, 40, 100, 1500, 832, 900) +
      anim({ r: [.08, .5], f: [-190, 0, 1, 1], t: [0, 0, 1, 1], w: 1 },
        person({ x: 735, y: 815, h: 338, pal: 'son', hat: 'kalpak', beard: true, tilt: 16, walk: .75, arms: CRADLE, hold: baby() })), 'figs'),
    L(1.7, branch(1640, -20, 700, true, 97), 'fore')
  ]);

  /* ---------- вставка в DOM ---------- */
  document.getElementById('defs').innerHTML = defs.join('');
  document.getElementById('stages').innerHTML =
    S.map((layers, i) => `<div class="stage" data-stage="${i}">${layers.join('')}</div>`).join('');
})();
