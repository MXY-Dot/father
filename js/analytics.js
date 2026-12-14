/* Простая анонимная аналитика посещений → таблица events в Supabase.
   Никаких имён, IP и cookie: случайный id посетителя (localStorage),
   id сессии, откуда пришёл, устройство, язык, часовой пояс,
   до какой сцены дочитал и сколько пробыл. */
(function () {
  const C = window.PADAR_ANALYTICS || {};
  if (!C.url || !C.anonKey) return;
  if (navigator.doNotTrack === '1' || localStorage.getItem('padar-no-track')) return;

  const rid = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2));
  let visitor = localStorage.getItem('padar-vid');
  const returning = !!visitor;
  if (!visitor) { visitor = rid(); localStorage.setItem('padar-vid', visitor); }
  const session = rid();
  const t0 = Date.now();

  const ua = navigator.userAgent;
  const os = /Android/i.test(ua) ? 'Android' : /iPhone|iPad|iPod/i.test(ua) ? 'iOS'
    : /Windows/i.test(ua) ? 'Windows' : /Mac OS X/i.test(ua) ? 'macOS' : /Linux/i.test(ua) ? 'Linux' : 'Другое';
  const browser = /YaBrowser/i.test(ua) ? 'Яндекс' : /Edg\//.test(ua) ? 'Edge' : /OPR\//.test(ua) ? 'Opera'
    : /SamsungBrowser/i.test(ua) ? 'Samsung' : /Firefox|FxiOS/i.test(ua) ? 'Firefox'
    : /Chrome|CriOS/i.test(ua) ? 'Chrome' : /Safari/i.test(ua) ? 'Safari' : 'Другое';
  const device = /iPad|Tablet/i.test(ua) || (/Android/i.test(ua) && !/Mobile/i.test(ua)) ? 'Планшет'
    : /Mobi|iPhone|Android/i.test(ua) ? 'Телефон' : 'Компьютер';
  let ref = '';
  try { if (document.referrer) { const r = new URL(document.referrer); if (r.host !== location.host) ref = r.host.replace(/^www\./, ''); } } catch (e) {}
  const qs = new URLSearchParams(location.search);
  if (qs.get('utm_source')) ref = qs.get('utm_source');

  const base = {
    session_id: session, visitor_id: visitor, is_returning: returning,
    referrer: ref.slice(0, 120), lang: (navigator.language || '').slice(0, 16),
    tz: (Intl.DateTimeFormat().resolvedOptions().timeZone || '').slice(0, 48),
    screen: `${screen.width}x${screen.height}`, device, browser, os
  };
  const endpoint = C.url.replace(/\/$/, '') + '/rest/v1/events';
  const send = (type, extra, keepalive) => {
    const body = JSON.stringify(Object.assign({}, base, { type }, extra));
    return fetch(endpoint, {
      method: 'POST', keepalive: !!keepalive,
      headers: Object.assign({ apikey: C.anonKey, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
        /^eyJ/.test(C.anonKey) ? { Authorization: 'Bearer ' + C.anonKey } : {}), // старый anon-ключ (JWT) или новый sb_publishable_
      body
    }).catch(() => {});
  };
  const dur = () => Math.round((Date.now() - t0) / 1000);
  const musicOn = () => !!document.querySelector('.music.on');

  send('visit', { scene: 0, duration: 0 });

  // новая самая дальняя сцена — отдельное событие (так глубина видна, даже если «уход» не дошёл)
  let maxScene = 0;
  addEventListener('padar:scene', e => {
    const s = +e.detail || 0;
    if (s > maxScene) { maxScene = s; send('scene', { scene: s, duration: dur(), music: musicOn() }); }
  });

  let left = false;
  const leave = () => {
    if (left) return; left = true;
    send('leave', { scene: maxScene, duration: dur(), music: musicOn() }, true);
  };
  addEventListener('pagehide', leave);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') leave();
    else left = false; // вернулся на вкладку — следующий уход запишется снова (с большей длительностью)
  });
})();
