/* =============================================================
   Chronos — clock logic, 3D tilt, moving light, particles, theme
   Plain JS, no dependencies.
   ============================================================= */
(function () {
  'use strict';

  var root = document.documentElement;
  var body = document.body;

  var clock = document.getElementById('clock');
  var dial = document.getElementById('dial');
  var tiltEl = document.getElementById('tilt');
  var hourHand = document.getElementById('hourHand');
  var minuteHand = document.getElementById('minuteHand');
  var secondHand = document.getElementById('secondHand');
  var sheen = document.getElementById('sheen');
  var digitalTime = document.getElementById('digitalTime');
  var meridiem = document.getElementById('meridiem');
  var digitalDate = document.getElementById('digitalDate');
  var phaseLabel = document.getElementById('phaseLabel');
  var canvas = document.getElementById('particles');

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  var motionOK = !reduceMotion.matches;

  /* ---------------------------------------------------------
     Dial — 60 ticks and the four main numerals
     --------------------------------------------------------- */
  (function buildDial() {
    var frag = document.createDocumentFragment();
    var i, tick, numeral, inner, label;

    for (i = 0; i < 60; i++) {
      tick = document.createElement('span');
      tick.className = 'tick' + (i % 5 === 0 ? ' tick--major' : '');
      tick.style.setProperty('--a', i * 6);
      frag.appendChild(tick);
    }

    [12, 3, 6, 9].forEach(function (n) {
      numeral = document.createElement('span');
      numeral.className = 'numeral';
      numeral.style.setProperty('--a', n * 30);
      inner = document.createElement('span');
      label = document.createTextNode(String(n));
      inner.appendChild(label);
      numeral.appendChild(inner);
      frag.appendChild(numeral);
    });

    dial.appendChild(frag);
  })();

  /* ---------------------------------------------------------
     Time helpers
     --------------------------------------------------------- */
  var DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'];

  function pad2(n) {
    return n < 10 ? '0' + n : '' + n;
  }

  var lastSecondKey = -1;
  var lastMinuteKey = '';
  var lastTheme = '';

  function setTheme(isDay) {
    var theme = isDay ? 'day' : 'night';
    if (theme === lastTheme) return;
    lastTheme = theme;
    body.classList.toggle('theme-day', isDay);
    body.classList.toggle('theme-night', !isDay);
    if (phaseLabel) phaseLabel.textContent = isDay ? 'Day' : 'Night';
  }

  function updateClock() {
    var now = new Date();
    var ms = now.getMilliseconds();
    var secs = now.getSeconds() + ms / 1000;
    var mins = now.getMinutes() + secs / 60;
    var hrs12 = (now.getHours() % 12) + mins / 60;

    /* smooth sweeping hands — no steps, updated every frame */
    secondHand.style.setProperty('--deg', (secs * 6).toFixed(2));
    minuteHand.style.setProperty('--deg', (mins * 6).toFixed(2));
    hourHand.style.setProperty('--deg', (hrs12 * 30).toFixed(2));

    /* digital readout, date and theme — only when the second changes */
    var secKey = now.getSeconds();
    if (secKey !== lastSecondKey) {
      lastSecondKey = secKey;

      var h24 = now.getHours();
      var h12 = h24 % 12 || 12;

      digitalTime.textContent = pad2(h12) + ':' + pad2(now.getMinutes()) + ':' + pad2(now.getSeconds());
      meridiem.textContent = h24 < 12 ? 'AM' : 'PM';
      digitalDate.textContent = DAYS[now.getDay()] + ', ' + now.getDate() + ' ' +
        MONTHS[now.getMonth()] + ' ' + now.getFullYear();

      /* day: 06:00 – 17:59, night: 18:00 – 05:59 */
      setTheme(h24 >= 6 && h24 < 18);
    }

    var minuteKey = now.getHours() + ':' + now.getMinutes();
    if (minuteKey !== lastMinuteKey) {
      lastMinuteKey = minuteKey;
      clock.setAttribute('aria-label',
        'Analog clock showing ' + digitalTime.textContent + ' ' + meridiem.textContent);
    }
  }

  /* ---------------------------------------------------------
     3D tilt + moving light reflection
     --------------------------------------------------------- */
  var tilt = {
    x: 0, y: 0,          // current rotation (deg)
    tx: 0, ty: 0,        // target rotation
    sx: 0, sy: 0,        // current sheen offset (px)
    tsx: 0, tsy: 0       // target sheen offset
  };
  var MAX_TILT = 8;
  var LERP = 0.075;

  function onPointerMove(e) {
    var rect = clock.getBoundingClientRect();
    if (!rect.width) return;

    var cx = rect.left + rect.width / 2;
    var cy = rect.top + rect.height / 2;
    var dx = e.clientX - cx;
    var dy = e.clientY - cy;

    var nx = Math.max(-1, Math.min(1, dx / (rect.width * 0.75)));
    var ny = Math.max(-1, Math.min(1, dy / (rect.height * 0.75)));

    tilt.tx = -ny * MAX_TILT;
    tilt.ty = nx * MAX_TILT;

    /* sheen can travel 18% of the dial from centre — stays inside the glass */
    var limit = rect.width * 0.18;
    tilt.tsx = Math.max(-limit, Math.min(limit, dx * 0.26));
    tilt.tsy = Math.max(-limit, Math.min(limit, dy * 0.26));
  }

  function resetTilt() {
    tilt.tx = 0;
    tilt.ty = 0;
    tilt.tsx = 0;
    tilt.tsy = 0;
  }

  window.addEventListener('pointermove', onPointerMove, { passive: true });
  document.addEventListener('pointerleave', resetTilt);
  window.addEventListener('blur', resetTilt);

  function applyTilt() {
    tilt.x += (tilt.tx - tilt.x) * LERP;
    tilt.y += (tilt.ty - tilt.y) * LERP;
    tilt.sx += (tilt.tsx - tilt.sx) * 0.1;
    tilt.sy += (tilt.tsy - tilt.sy) * 0.1;

    tiltEl.style.transform = 'rotateX(' + tilt.x.toFixed(3) + 'deg) rotateY(' +
      tilt.y.toFixed(3) + 'deg)';
    sheen.style.transform = 'translate3d(' + tilt.sx.toFixed(2) + 'px, ' +
      tilt.sy.toFixed(2) + 'px, 0)';
  }

  /* ---------------------------------------------------------
     Floating particles (canvas)
     --------------------------------------------------------- */
  var ctx = canvas.getContext('2d');
  var W = 0;
  var H = 0;
  var particles = [];

  function makeParticles() {
    var count = Math.max(24, Math.min(80, Math.round((W * H) / 30000)));
    particles = [];
    for (var i = 0; i < count; i++) {
      particles.push({
        x: Math.random() * W,
        y: Math.random() * H,
        r: Math.random() * 1.5 + 0.5,
        vy: -(Math.random() * 0.16 + 0.04),
        vx: (Math.random() - 0.5) * 0.08,
        a: Math.random() * 0.45 + 0.15,
        phase: Math.random() * Math.PI * 2,
        speed: Math.random() * 0.018 + 0.006,
        gold: Math.random() < 0.65
      });
    }
  }

  function resizeCanvas() {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth;
    H = window.innerHeight;

    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    canvas.style.width = W + 'px';
    canvas.style.height = H + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    makeParticles();
  }

  function drawParticles() {
    ctx.clearRect(0, 0, W, H);
    for (var i = 0; i < particles.length; i++) {
      var p = particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.phase += p.speed;

      if (p.y < -12) { p.y = H + 12; p.x = Math.random() * W; }
      if (p.x < -12) p.x = W + 12;
      else if (p.x > W + 12) p.x = -12;

      var alpha = p.a * (0.55 + 0.45 * Math.sin(p.phase));
      if (alpha <= 0.01) continue;

      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, 6.283185307179586);
      ctx.fillStyle = p.gold
        ? 'rgba(246, 220, 156, ' + alpha.toFixed(3) + ')'
        : 'rgba(186, 204, 255, ' + alpha.toFixed(3) + ')';
      ctx.fill();
    }
  }

  /* ---------------------------------------------------------
     Single animation loop
     --------------------------------------------------------- */
  var rafId = 0;
  var running = false;

  function frame() {
    updateClock();

    if (motionOK) {
      applyTilt();
      if (particles.length) drawParticles();
    }

    rafId = requestAnimationFrame(frame);
  }

  function start() {
    if (running) return;
    running = true;
    rafId = requestAnimationFrame(frame);
  }

  function stop() {
    running = false;
    cancelAnimationFrame(rafId);
  }

  document.addEventListener('visibilitychange', function () {
    if (document.hidden) stop();
    else start();
  });

  var resizeTimer = 0;
  window.addEventListener('resize', function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function () {
      resizeCanvas();
      if (!motionOK) {
        tiltEl.style.transform = '';
        sheen.style.transform = '';
      }
    }, 150);
  }, { passive: true });

  reduceMotion.addEventListener('change', function (e) {
    motionOK = !e.matches;
    if (!motionOK) {
      resetTilt();
      tilt.x = tilt.y = tilt.sx = tilt.sy = 0;
      tiltEl.style.transform = '';
      sheen.style.transform = '';
      ctx.clearRect(0, 0, W, H);
    }
  });

  /* ---------------------------------------------------------
     Boot
     --------------------------------------------------------- */
  resizeCanvas();
  updateClock();
  if (!motionOK) {
    tiltEl.style.transform = '';
    sheen.style.transform = '';
  }
  start();
})();
