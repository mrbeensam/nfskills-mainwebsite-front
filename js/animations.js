/* =====================================================================
   Animations page behaviour
   Each block below drives one group of animations listed in
   css/animations.css. Copy text is placeholder; wire real data later.
   ===================================================================== */
(function () {
  'use strict';

  var html = document.documentElement;
  var reduce = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  var SPLASH_KEY = 'nfs:anim-splash-seen';

  /* ---------- helpers ---------- */
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function pad(n) { return (n < 10 ? '0' : '') + n; }

  function readFlag(key) {
    try { return localStorage.getItem(key); } catch (e) { return null; }
  }
  function writeFlag(key, value) {
    try { localStorage.setItem(key, value); } catch (e) { /* storage blocked: fine */ }
  }

  // Show a panel (modal, sheet, sidebar, overlay, dropdown, accordion body).
  function openPanel(el) {
    el.hidden = false;
    el.dataset.state = 'open';
  }

  // Hide a panel after its closing animation ends (with a timer fallback).
  function closePanel(el, cb) {
    if (el.hidden) { if (cb) cb(); return; }
    el.dataset.state = 'closed';
    var finished = false;
    function done(e) {
      if (finished) return;
      // The panel's own close animation, or the FAQ answer's fade-out inside it.
      if (e && e.target !== el && e.animationName !== 'faq-out') return;
      if (el.dataset.state === 'open') return; // reopened in the meantime
      finished = true;
      el.removeEventListener('animationend', done);
      el.hidden = true;
      delete el.dataset.state;
      if (cb) cb();
    }
    el.addEventListener('animationend', done);
    setTimeout(function () { done(); }, 450);
    if (reduce) done();
  }

  // Size a canvas to its CSS box at device pixel ratio.
  function fitCanvas(c) {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var w = c.clientWidth, h = c.clientHeight;
    if (c._w !== w || c._h !== h || c._d !== dpr) {
      c._w = w; c._h = h; c._d = dpr;
      c.width = Math.max(1, Math.round(w * dpr));
      c.height = Math.max(1, Math.round(h * dpr));
    }
    var ctx = c.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx: ctx, w: w, h: h };
  }

  // Run draw(now) every frame, only while the canvas is on screen: the rAF loop is cancelled
  // when it leaves the viewport and restarted when it returns. opts.fps caps the rate.
  // Reduced motion: one still frame, redrawn after resizes.
  function animateCanvas(canvas, draw, opts) {
    var gap = opts && opts.fps ? 1000 / opts.fps - 2 : 0;
    if (reduce) {
      var still = function () { draw(performance.now()); }, t = 0;
      still();
      window.addEventListener('resize', function () { clearTimeout(t); t = setTimeout(still, 150); });
      return;
    }
    var raf = 0, visible = false, last = 0;
    function frame(now) {
      raf = 0;
      if (!visible) return;
      if (!gap || now - last >= gap) { last = now; draw(now); }
      raf = requestAnimationFrame(frame);
    }
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        visible = entries[entries.length - 1].isIntersecting;
        if (visible && !raf) raf = requestAnimationFrame(frame);
        else if (!visible && raf) { cancelAnimationFrame(raf); raf = 0; }
      }).observe(canvas);
    } else {
      visible = true;
      raf = requestAnimationFrame(frame);
    }
  }

  /* =====================================================================
     0. Intro splash: trace the mark, then wipe the panels away (once)
     ===================================================================== */
  function playSplash() {
    var splash = $('#at-splash');
    if (!splash) return Promise.resolve();

    var seen = html.classList.contains('splash-seen') || readFlag(SPLASH_KEY);
    if (seen || reduce) {
      splash.remove();
      html.classList.remove('is-splashing');
      return Promise.resolve();
    }
    writeFlag(SPLASH_KEY, '1');
    html.classList.add('is-splashing');

    var path = $('.splash-path', splash);
    if (path) path.classList.add('at-trace');

    // ~0.9s, skippable with any key/click/wheel/touch; resolves as the panels start leaving.
    return new Promise(function (resolve) {
      var SKIP = ['keydown', 'pointerdown', 'wheel', 'touchstart'];
      var left = false, leaveT = setTimeout(leave, 550);
      function leave() {
        if (left) return;
        left = true;
        clearTimeout(leaveT);
        SKIP.forEach(function (ev) { window.removeEventListener(ev, leave); });
        splash.classList.add('is-leaving');
        resolve();
        setTimeout(function () { splash.remove(); html.classList.remove('is-splashing'); }, 360);
      }
      SKIP.forEach(function (ev) { window.addEventListener(ev, leave, { passive: true, once: true }); });
    });
  }

  /* =====================================================================
     1. Header: shadow on scroll, dropdown, mobile sheet
     ===================================================================== */
  function initHeader() {
    var header = $('[data-header]');
    if (!header) return;
    function onScroll() { header.classList.toggle('is-scrolled', window.scrollY > 8); }
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  function closeDropdowns(except) {
    $$('[data-dropdown][aria-expanded="true"]').forEach(function (btn) {
      if (btn === except) return;
      btn.setAttribute('aria-expanded', 'false');
      var panel = document.getElementById(btn.getAttribute('aria-controls'));
      if (panel) panel.hidden = true;
    });
  }

  function initDropdowns() {
    $$('[data-dropdown]').forEach(function (btn) {
      var panel = document.getElementById(btn.getAttribute('aria-controls'));
      if (!panel) return;
      btn.addEventListener('click', function (e) {
        e.stopPropagation();
        var willOpen = btn.getAttribute('aria-expanded') !== 'true';
        closeDropdowns(btn);
        btn.setAttribute('aria-expanded', String(willOpen));
        panel.hidden = !willOpen;
      });
    });
    document.addEventListener('click', function (e) {
      if (!e.target.closest || !e.target.closest('.nav-dropdown')) closeDropdowns();
    });
  }

  var closeSheet = function () {};
  function initSheet() {
    var toggle = $('[data-sheet-toggle]');
    var sheet = $('[data-sheet]');
    if (!toggle || !sheet) return;

    function set(open) {
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
      if (open) openPanel(sheet); else closePanel(sheet);
    }
    closeSheet = function () { if (toggle.getAttribute('aria-expanded') === 'true') set(false); };

    toggle.addEventListener('click', function () {
      set(toggle.getAttribute('aria-expanded') !== 'true');
    });
    $$('[data-sheet-link]').forEach(function (a) {
      a.addEventListener('click', function () { set(false); });
    });
  }

  /* =====================================================================
     2. Modal, side panels, overlay, Escape to close
     ===================================================================== */
  var overlay = null;

  function closeAllPanels() {
    closeSheet();
    closeDropdowns();
    $$('[data-modal], [data-sidebar]').forEach(function (p) {
      if (p.dataset.state === 'open') closePanel(p);
    });
    if (overlay && !overlay.hidden) closePanel(overlay);
  }

  function openOverlayPanel(panel) {
    closeSheet();
    closeDropdowns();
    $$('[data-modal], [data-sidebar]').forEach(function (p) {
      if (p !== panel && p.dataset.state === 'open') closePanel(p);
    });
    if (overlay) openPanel(overlay);
    openPanel(panel);
    var first = panel.querySelector('input, button');
    if (first) first.focus();
  }

  function initPanels() {
    overlay = $('[data-overlay]');

    $$('[data-open-modal]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var modal = $('[data-modal="' + btn.dataset.openModal + '"]');
        if (modal) openOverlayPanel(modal);
      });
    });
    $$('[data-open-sidebar]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var side = $('[data-sidebar][data-side="' + btn.dataset.openSidebar + '"]');
        if (side) openOverlayPanel(side);
      });
    });
    $$('[data-close]').forEach(function (btn) {
      btn.addEventListener('click', closeAllPanels);
    });
    if (overlay) overlay.addEventListener('click', closeAllPanels);
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') closeAllPanels();
    });

    // Modal form: placeholder submit with spinner, then toast.
    var form = $('[data-modal-form]');
    if (form) {
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        if (!form.checkValidity()) { form.reportValidity(); return; }
        form.classList.add('is-loading');
        setTimeout(function () {
          form.classList.remove('is-loading');
          form.reset();
          closeAllPanels();
          toast('[Success message]');
        }, 1200);
      });
    }
  }

  /* =====================================================================
     Toast (fade-in / fade-out)
     ===================================================================== */
  var toastEl = null;
  var toastTimer = null;
  function toast(message) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.classList.remove('is-hide');
    toastEl.classList.add('is-show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      toastEl.classList.remove('is-show');
      toastEl.classList.add('is-hide');
    }, 2800);
  }

  /* =====================================================================
     3. Hero headline: particles assemble the text, then it fades in
     ===================================================================== */
  function initParticleHeadline(done) {
    var wrap = $('[data-particle-text]');
    var canvas = wrap && $('[data-particle-canvas]', wrap);
    var h1 = wrap && wrap.querySelector('h1');
    function finish() { if (wrap) wrap.classList.add('is-ready'); if (done) done(); }

    if (!wrap || !canvas || !h1 || reduce || !canvas.getContext) { finish(); return; }

    var ready = (document.fonts && document.fonts.ready) ? document.fonts.ready : Promise.resolve();
    var settled = false;
    function settle() { if (settled) return; settled = true; finish(); }
    setTimeout(settle, 2500); // never leave the headline hidden

    ready.then(function () {
      if (settled) return;
      var W = wrap.clientWidth, H = wrap.clientHeight;
      if (!W || !H) { settle(); return; }
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      var ctx = canvas.getContext('2d');
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Rasterise the headline text off-screen to get target points.
      var off = document.createElement('canvas');
      off.width = W; off.height = H;
      var o = off.getContext('2d');
      var cs = getComputedStyle(h1);
      var fontSize = parseFloat(cs.fontSize);
      var lh = parseFloat(cs.lineHeight) || fontSize * 1.05;
      o.font = cs.fontWeight + ' ' + cs.fontSize + ' ' + cs.fontFamily;
      o.fillStyle = '#f3f1eb';
      o.textBaseline = 'middle';
      var lines = h1.innerText.split('\n');
      for (var li = 0; li < lines.length; li++) {
        o.fillText(lines[li], h1.offsetLeft, h1.offsetTop + lh * (li + 0.5));
      }

      var data = o.getImageData(0, 0, W, H).data;
      var step = W > 700 ? 4 : 3;
      var particles = [];
      var cx = W / 2, cy = H / 2, reach = Math.max(W, H);
      for (var y = 0; y < H; y += step) {
        for (var x = 0; x < W; x += step) {
          if (data[(y * W + x) * 4 + 3] > 128) {
            var a = Math.random() * Math.PI * 2;
            var r = reach * (0.6 + Math.random() * 0.6);
            particles.push({
              sx: cx + Math.cos(a) * r, sy: cy + Math.sin(a) * r,
              tx: x, ty: y, delay: Math.random() * 200
            });
          }
        }
      }

      var DUR = 600; // + ≤200ms stagger = 800ms build
      var start = performance.now() + 60;
      ctx.fillStyle = '#f0d9a5';

      function frame(now) {
        ctx.clearRect(0, 0, W, H);
        var finished = 0;
        for (var i = 0; i < particles.length; i++) {
          var p = particles[i];
          var t = (now - start - p.delay) / DUR;
          if (t >= 1) finished++;
          var k = Math.max(0, Math.min(1, t));
          var e = 1 - Math.pow(1 - k, 3); // ease-out cubic
          var px = p.sx + (p.tx - p.sx) * e;
          var py = p.sy + (p.ty - p.sy) * e;
          ctx.fillRect(px, py, 1.6, 1.6);
        }
        if (finished < particles.length) {
          requestAnimationFrame(frame);
        } else {
          canvas.classList.add('is-done');
          wrap.classList.add('is-ready');
          setTimeout(function () { ctx.clearRect(0, 0, W, H); settle(); }, 300);
        }
      }
      requestAnimationFrame(frame);
    });
  }

  /* =====================================================================
     4. Hero visual: rotating Mobius strip on canvas
     ===================================================================== */
  function initMobius() {
    var canvas = $('[data-mobius]');
    if (!canvas) return;

    var R = 1, HALF_W = 0.42, NU = 140, NV = 5;
    var t0 = performance.now();

    function pt(u, v) {
      var c = R + v * Math.cos(u / 2);
      return [c * Math.cos(u), c * Math.sin(u), v * Math.sin(u / 2)];
    }

    animateCanvas(canvas, function (now) {
      var f = fitCanvas(canvas), ctx = f.ctx, W = f.w, H = f.h;
      if (!W || !H) return;
      var t = (now - t0) / 1000;
      var ax = 0.9 + Math.sin(t * 0.35) * 0.25;
      var ay = t * 0.22;
      var cxa = Math.cos(ax), sxa = Math.sin(ax), cya = Math.cos(ay), sya = Math.sin(ay);
      var scale = Math.min(W, H) * 0.42 / (R + HALF_W);

      function proj(p) {
        var x = p[0], y = p[1], z = p[2];
        var y1 = y * cxa - z * sxa, z1 = y * sxa + z * cxa;   // rotate around X
        var x2 = x * cya + z1 * sya, z2 = -x * sya + z1 * cya; // rotate around Y
        var s = 3 / (3 - z2);
        return [W / 2 + x2 * s * scale, H / 2 + y1 * s * scale, z2];
      }

      ctx.clearRect(0, 0, W, H);
      ctx.lineWidth = 1;

      // Lines running around the strip, one per width position.
      for (var j = 0; j <= NV; j++) {
        var v = -HALF_W + 2 * HALF_W * j / NV;
        var prev = null;
        for (var i = 0; i <= NU; i++) {
          var p = proj(pt(Math.PI * 2 * i / NU, v));
          if (prev) {
            var alpha = 0.15 + 0.55 * ((p[2] + 1) / 2);
            ctx.strokeStyle = 'rgba(240,217,165,' + alpha.toFixed(3) + ')';
            ctx.beginPath();
            ctx.moveTo(prev[0], prev[1]);
            ctx.lineTo(p[0], p[1]);
            ctx.stroke();
          }
          prev = p;
        }
      }
      // Cross lines across the width.
      ctx.strokeStyle = 'rgba(217,185,120,0.35)';
      for (var k = 0; k < NU; k += 6) {
        var uu = Math.PI * 2 * k / NU;
        var a = proj(pt(uu, -HALF_W)), b = proj(pt(uu, HALF_W));
        ctx.beginPath();
        ctx.moveTo(a[0], a[1]);
        ctx.lineTo(b[0], b[1]);
        ctx.stroke();
      }
    });
  }

  /* =====================================================================
     5. Stats: slow aurora glow behind each card (phase offsets)
     ===================================================================== */
  function blob(ctx, x, y, r, color, w, h) {
    var g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }

  function initGlows() {
    $$('[data-glow]').forEach(function (c) {
      var phase = parseFloat(c.dataset.phase) || 0;
      animateCanvas(c, function (now) {
        var f = fitCanvas(c), ctx = f.ctx, w = f.w, h = f.h;
        if (!w || !h) return;
        var t = now / 1000 + phase;
        ctx.clearRect(0, 0, w, h);
        blob(ctx, w * (0.5 + 0.32 * Math.sin(t * 0.55)), h * (0.5 + 0.28 * Math.cos(t * 0.4)),
             Math.max(w, h) * 0.55, 'rgba(217,185,120,0.9)', w, h);
        blob(ctx, w * (0.5 + 0.30 * Math.cos(t * 0.35 + 1.7)), h * (0.5 + 0.30 * Math.sin(t * 0.5 + 0.8)),
             Math.max(w, h) * 0.45, 'rgba(240,217,165,0.6)', w, h);
      }, { fps: 30 });
    });
  }

  /* =====================================================================
     6. Programs: live countdown
     ===================================================================== */
  function initCountdowns() {
    $$('[data-countdown]').forEach(function (el) {
      var out = el.querySelector('[data-count-value]');
      var target = Date.parse(el.dataset.deadline);
      if (!out) return;
      if (isNaN(target)) { out.textContent = '[Set deadline in data-deadline]'; return; }
      function tick() {
        var s = Math.max(0, Math.floor((target - Date.now()) / 1000));
        var d = Math.floor(s / 86400); s %= 86400;
        var h = Math.floor(s / 3600);  s %= 3600;
        var m = Math.floor(s / 60);    s %= 60;
        out.textContent = d + 'd : ' + pad(h) + 'h : ' + pad(m) + 'm : ' + pad(s) + 's';
      }
      tick();
      setInterval(tick, 1000);
    });
  }

  /* =====================================================================
     7. The way: auto-cycling steps with progress bars
     ===================================================================== */
  function initWaySteps() {
    var list = $('[data-way]');
    if (!list) return;
    var steps = $$('.way-step', list);
    var MS = 4500, idx = 0, timer = null, paused = false, offscreen = false;
    list.style.setProperty('--way-ms', MS + 'ms');

    function activate(i) {
      idx = i;
      steps.forEach(function (s, j) {
        var on = j === i;
        s.classList.toggle('is-active', on);
        s.setAttribute('aria-current', on ? 'step' : 'false');
      });
    }
    function schedule() {
      clearTimeout(timer);
      if (reduce || paused || offscreen) return;
      timer = setTimeout(function () {
        activate((idx + 1) % steps.length);
        schedule();
      }, MS);
    }

    steps.forEach(function (s, i) {
      s.addEventListener('click', function () { activate(i); schedule(); });
      s.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); s.click(); }
      });
    });
    list.addEventListener('mouseenter', function () { paused = true; clearTimeout(timer); });
    list.addEventListener('mouseleave', function () { paused = false; schedule(); });
    // Keyboard users get the same pause while focus is inside the steps.
    list.addEventListener('focusin', function () { paused = true; clearTimeout(timer); });
    list.addEventListener('focusout', function () { paused = false; schedule(); });
    // Don't auto-advance (or run the CSS progress bar) while the steps are off screen.
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        offscreen = !entries[entries.length - 1].isIntersecting;
        if (offscreen) {
          clearTimeout(timer);
          // Drop the active class so the CSS progress bar stops, and restarts in sync on return.
          steps.forEach(function (s) { s.classList.remove('is-active'); });
        } else { activate(idx); schedule(); }
      }).observe(list);
    } else {
      schedule();
    }
  }

  /* =====================================================================
     8. Stories: skeleton -> content, streaming ask, load-more loader
     ===================================================================== */
  function initSkeleton() {
    var skeleton = $('[data-skeleton]');
    var content = $('[data-stories]');
    if (!content) return;
    function reveal() {
      if (skeleton) skeleton.remove();
      content.hidden = false;
    }
    if (reduce) reveal(); else setTimeout(reveal, 1400);
  }

  function initAsk() {
    var form = $('[data-ask]');
    if (!form) return;
    var out = $('[data-stream]');
    var box = $('[data-answer]');
    var timer = null;

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var q = form.q.value.trim();
      if (!q) return;
      var answer = '[Placeholder answer for: "' + q + '"]';
      clearInterval(timer);
      out.textContent = '';
      if (reduce) { out.textContent = answer; return; }
      box.classList.add('is-streaming');
      var i = 0;
      timer = setInterval(function () {
        i++;
        out.textContent = answer.slice(0, i);
        if (i >= answer.length) {
          clearInterval(timer);
          box.classList.remove('is-streaming');
        }
      }, 28);
    });
  }

  function initLoadMore() {
    var btn = $('[data-load-more]');
    if (!btn) return;
    var row = btn.closest('.loader-row');
    btn.addEventListener('click', function () {
      row.classList.add('is-loading');
      btn.disabled = true;
      setTimeout(function () {
        row.classList.remove('is-loading');
        btn.disabled = false;
        toast('[Loaded message]');
      }, 1600);
    });
  }

  /* =====================================================================
     9. FAQ accordion (collapse-down / collapse-up)
     ===================================================================== */
  function initAccordion() {
    $$('.faq-q').forEach(function (btn) {
      var panel = document.getElementById(btn.getAttribute('aria-controls'));
      if (!panel) return;
      // No height animation (and no scrollHeight read): the panel toggles at once and its
      // content fades/slides in with opacity + transform (css: .faq-a .faq-inner).
      btn.addEventListener('click', function () {
        var isOpen = btn.getAttribute('aria-expanded') === 'true';
        btn.setAttribute('aria-expanded', String(!isOpen));
        if (isOpen) closePanel(panel); else openPanel(panel);
      });
    });
  }

  /* =====================================================================
     10. Scroll reveals, scramble headings, heading trace
     ===================================================================== */
  function scrambleText(el) {
    var finalText = el.textContent;
    if (!finalText || reduce) return;
    var chars = '!<>-_\\/[]{}=+*^?#';
    var start = performance.now();
    var dur = Math.min(900, finalText.length * 40);
    function frame(now) {
      var p = Math.min(1, (now - start) / dur);
      var n = Math.floor(p * finalText.length);
      var out = '';
      for (var i = 0; i < finalText.length; i++) {
        var c = finalText.charAt(i);
        out += (i < n || c === ' ') ? c : chars.charAt(Math.floor(Math.random() * chars.length));
      }
      el.textContent = p < 1 ? out : finalText;
      if (p < 1) requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  function showReveal(el) {
    if (el.hasAttribute('data-reveal')) el.classList.add('is-in');
    if (el.hasAttribute('data-scramble')) scrambleText(el);
    if (el.hasAttribute('data-trace')) {
      var path = el.querySelector('path');
      if (path) path.classList.add('at-trace');
    }
  }

  function initReveals() {
    var els = $$('[data-reveal], [data-scramble], [data-trace]');
    if (!('IntersectionObserver' in window) || reduce) {
      els.forEach(showReveal);
      return;
    }
    // Threshold 0: Chrome counts the target's own clip-path in intersectionRatio,
    // so a clipped (hidden) element would never reach a higher threshold.
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        var box = entry.boundingClientRect;
        var vh = window.innerHeight || document.documentElement.clientHeight;
        if (!entry.isIntersecting && !(box.top < vh * 0.92 && box.bottom > 0)) return;
        showReveal(entry.target);
        io.unobserve(entry.target);
      });
    }, { threshold: 0, rootMargin: '0px 0px -8% 0px' });
    els.forEach(function (el) { io.observe(el); });
  }

  /* =====================================================================
     11. Scroll-follow: elements with data-parallax lag behind the scroll
     ===================================================================== */
  function initScrollLerp() {
    var els = $$('[data-parallax]');
    if (!els.length || reduce) return;
    var target = 0, current = 0, last = performance.now(), running = false;

    function frame(now) {
      var dt = Math.min(now - last, 100);
      last = now;
      current = target + (current - target) * Math.pow(2, -dt / 80);
      els.forEach(function (el) {
        var k = parseFloat(el.dataset.parallax) || 0.1;
        el.style.transform = 'translate3d(0,' + (-current * k).toFixed(1) + 'px,0)';
      });
      if (Math.abs(target - current) > 0.1) {
        requestAnimationFrame(frame);
      } else {
        current = target;
        running = false;
      }
    }
    function kick() {
      target = window.scrollY;
      if (!running) {
        running = true;
        last = performance.now();
        requestAnimationFrame(frame);
      }
    }
    window.addEventListener('scroll', kick, { passive: true });
    kick();
  }

  /* =====================================================================
     Boot
     ===================================================================== */
  function boot() {
    toastEl = $('[data-toast]');
    initHeader();
    initDropdowns();
    initSheet();
    initPanels();
    initAccordion();
    initWaySteps();
    initSkeleton();
    initAsk();
    initLoadMore();
    initGlows();
    initMobius();
    initCountdowns();
    initScrollLerp();
    initReveals();
    playSplash().then(function () { initParticleHeadline(); });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
