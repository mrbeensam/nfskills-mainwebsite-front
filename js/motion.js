/* =====================================================================
   Home page motion (airtribe-style): intro splash, particle headline,
   scroll reveals, heading reveal effects, header shadow on scroll.
   Hooks: #at-splash, [data-particle-text], [data-reveal], [data-fx],
   [data-header]. Styles live in css/styles.css ("Motion" section).
   ===================================================================== */
(function () {
  'use strict';

  var html = document.documentElement;
  var reduce = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  // Low-power devices (few cores, little memory, data saver, touch-first) get decorative
  // canvases capped at 30fps so the main thread stays free for scrolling and input.
  var lowPower = (function () {
    var n = navigator, c = n.connection || {};
    return (n.hardwareConcurrency && n.hardwareConcurrency <= 4) || (n.deviceMemory && n.deviceMemory <= 4) ||
      !!c.saveData || !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
  })();
  var KEY = 'nfs:anim-splash-seen';
  // Lets CSS hide scroll-triggered particle headings only when this script is running.
  if (!reduce) html.classList.add('particles-on');

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function debounce(fn, ms) {
    var t = 0;
    return function () { clearTimeout(t); t = setTimeout(fn, ms); };
  }
  // Coalesce high-rate events (pointermove) into at most one handler call per frame.
  function perFrame(fn) {
    var queued = false, last = null;
    return function (e) {
      last = e;
      if (queued) return;
      queued = true;
      requestAnimationFrame(function () { queued = false; fn(last); });
    };
  }

  /* ---------- Intro splash (once per browser) ----------
     Short (~0.9s), skippable with any key, click, wheel or touch, and the promise resolves as
     the panels start to leave so the hero headline builds while they wipe away. */
  function playSplash() {
    var splash = $('#at-splash');
    if (!splash) return Promise.resolve();
    var seen = html.classList.contains('splash-seen');
    try { seen = seen || !!localStorage.getItem(KEY); } catch (e) { /* storage blocked */ }
    if (seen || reduce) {
      splash.remove();
      return Promise.resolve();
    }
    try { localStorage.setItem(KEY, '1'); } catch (e) { /* storage blocked */ }
    return new Promise(function (resolve) {
      var SKIP = ['keydown', 'pointerdown', 'wheel', 'touchstart'];
      var leaveT = setTimeout(leave, 550);
      var left = false;
      function leave() {
        if (left) return;
        left = true;
        clearTimeout(leaveT);
        SKIP.forEach(function (ev) { window.removeEventListener(ev, leave); });
        splash.classList.add('is-leaving');
        resolve();
        setTimeout(function () { splash.remove(); }, 360);
      }
      SKIP.forEach(function (ev) { window.addEventListener(ev, leave, { passive: true, once: true }); });
    });
  }

  /* ---------- Particle text: dust splashes out and settles into the heading ----------
     <div class="particle-wrap" data-particle-text>          plays after the intro splash (hero)
     <div class="particle-wrap" data-particle-text="scroll"> plays when scrolled into view   */
  function particleHeadline() {
    $$('[data-particle-text]').forEach(function (wrap) {
      if (wrap.getAttribute('data-particle-text') !== 'scroll') particleText(wrap);
    });
  }

  // Scroll-controlled: the splash is scrubbed by the scroll position, so scrolling
  // down assembles the heading and scrolling back up scatters it again.
  function scrollParticles() {
    $$('[data-particle-text="scroll"]').forEach(function (wrap) {
      particleText(wrap, true);
      // Text positions change with the layout, so rebuild after a resize.
      var t = null;
      window.addEventListener('resize', function () {
        clearTimeout(t);
        t = setTimeout(function () { if (wrap._stopParticles) wrap._stopParticles(); particleText(wrap, true); }, 250);
      });
    });
  }

  function particleText(wrap, scrub) {
    var canvas = wrap && $('[data-particle-canvas]', wrap);
    var h1 = wrap && wrap.querySelector('h1, h2');
    function finish() { if (wrap) wrap.classList.add('is-ready'); }

    if (!wrap || !canvas || !h1 || reduce || !canvas.getContext) { finish(); return; }

    var settled = false;
    function settle() { if (settled) return; settled = true; finish(); }
    if (!scrub) setTimeout(settle, 2500); // never leave the headline hidden
    else {
      // While scrubbing, the heading is shown only once fully assembled.
      wrap.classList.remove('is-ready');
      canvas.classList.remove('is-done');
    }

    var ready = (document.fonts && document.fonts.ready) ? document.fonts.ready : Promise.resolve();
    ready.then(function () {
      if (settled) return;
      // The canvas bleeds past the headline box (see .particle-canvas) so the
      // splash is never clipped to a rectangle.
      var cRect = canvas.getBoundingClientRect();
      var W = Math.round(cRect.width), H = Math.round(cRect.height);
      if (!W || !H) { settle(); return; }
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      var ctx = canvas.getContext('2d');
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Rasterise every word at its exact on-screen position and colour.
      var off = document.createElement('canvas');
      off.width = W; off.height = H;
      var o = off.getContext('2d');
      var cs = getComputedStyle(h1);
      o.font = cs.fontWeight + ' ' + cs.fontSize + ' ' + cs.fontFamily;
      if ('letterSpacing' in o) o.letterSpacing = cs.letterSpacing;
      o.textBaseline = 'alphabetic';
      var fm = o.measureText('Hg');
      var asc = fm.fontBoundingBoxAscent || parseFloat(cs.fontSize) * 0.9;
      var desc = fm.fontBoundingBoxDescent || parseFloat(cs.fontSize) * 0.25;
      var textColor = cs.color;
      var minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;

      var walker = document.createTreeWalker(h1, NodeFilter.SHOW_TEXT, null);
      var node, range = document.createRange(), words = [];
      while ((node = walker.nextNode())) {
        var em = node.parentNode.closest && node.parentNode.closest('em');
        var emRect = em && em.getBoundingClientRect();
        var re = /\S+/g, m;
        while ((m = re.exec(node.data))) {
          range.setStart(node, m.index);
          range.setEnd(node, m.index + m[0].length);
          var r = range.getBoundingClientRect();
          if (!r.width) continue;
          var x = r.left - cRect.left, top = r.top - cRect.top;
          var base = top + r.height * asc / (asc + desc);
          words.push({
            t: m[0], x: x, base: base,
            ex: emRect ? emRect.left - cRect.left : null,
            ew: emRect ? emRect.width * 2 : 0
          });
          minX = Math.min(minX, x); maxX = Math.max(maxX, x + r.width);
          minY = Math.min(minY, top); maxY = Math.max(maxY, top + r.height);
        }
      }
      if (minX === Infinity) { settle(); return; }

      function paintWords(c) {
        c.font = o.font;
        if ('letterSpacing' in c) c.letterSpacing = cs.letterSpacing;
        c.textBaseline = 'alphabetic';
        for (var wi = 0; wi < words.length; wi++) {
          var w = words[wi];
          if (w.ex !== null) {
            // Same look as the CSS gold gradient (110deg, background-size 200%).
            var g = c.createLinearGradient(w.ex, 0, w.ex + w.ew, 0);
            g.addColorStop(0, '#fff0c8'); g.addColorStop(0.3, '#e4c98f');
            g.addColorStop(0.55, '#c59a52'); g.addColorStop(0.8, '#f0d9a5');
            g.addColorStop(1, '#fff0c8');
            c.fillStyle = g;
          } else {
            c.fillStyle = textColor;
          }
          c.fillText(w.t, w.x, w.base);
        }
      }
      paintWords(o);

      // A crisp, full-resolution copy of the words: the particles dissolve into
      // this so the final frame is the exact solid text, not a dot pattern.
      var crisp = document.createElement('canvas');
      crisp.width = canvas.width; crisp.height = canvas.height;
      var cc = crisp.getContext('2d');
      cc.setTransform(dpr, 0, 0, dpr, 0, 0);
      paintWords(cc);

      // Sample points, keeping the particle count sane on big screens.
      var data = o.getImageData(0, 0, W, H).data;
      var area = (maxX - minX) * (maxY - minY);
      var step = Math.max(2, Math.round(Math.sqrt(area / 16000)));
      var size = 1.2; // fine particle dust
      var ox = minX + (maxX - minX) * 0.5, oy = minY + (maxY - minY) * 0.5;
      var maxD = Math.hypot(maxX - minX, maxY - minY) / 2 || 1;
      var particles = [];
      for (var y = Math.floor(minY); y < maxY; y += step) {
        for (var x2 = Math.floor(minX); x2 < maxX; x2 += step) {
          var idx = (y * W + x2) * 4;
          if (data[idx + 3] < 140) continue;
          var dx = x2 - ox, dy = y - oy, d = Math.hypot(dx, dy) || 1;
          // Launch from a tight droplet at the centre, flung outward past the
          // target along a curved arc, then settle back onto the letter.
          var ang = Math.atan2(dy, dx) + (Math.random() - 0.5) * 0.9;
          var fling = d * (0.35 + Math.random() * 0.5) + 40 + Math.random() * 90;
          var j = Math.random() * 14, ja = Math.random() * Math.PI * 2;
          particles.push({
            sx: ox + Math.cos(ja) * j, sy: oy + Math.sin(ja) * j,
            cx: x2 + Math.cos(ang) * fling, cy: y + Math.sin(ang) * fling - 30 * Math.random(),
            tx: x2, ty: y,
            delay: (d / maxD) * 110 + Math.random() * 70,
            color: 'rgb(' + data[idx] + ',' + data[idx + 1] + ',' + data[idx + 2] + ')'
          });
        }
      }

      var DUR = 620, TOTAL = DUR + 180; // 800ms build: the longest particle delay (180ms) + its flight
      var FILL_FROM = DUR * 0.55, FILL_TO = TOTAL; // dust dissolves into solid text

      // Draw the animation as it looks `el` ms after it starts (-80 … TOTAL).
      function drawAt(el) {
        ctx.clearRect(0, 0, W, H);

        // Splash burst: a quick glowing droplet and ring at the origin.
        if (el > -80 && el < 380) {
          var b = Math.max(0, el + 80) / 460;
          var rr = 12 + b * maxD * 0.9;
          var glow = ctx.createRadialGradient(ox, oy, 0, ox, oy, rr);
          glow.addColorStop(0, 'rgba(255,240,200,' + (0.55 * (1 - b)).toFixed(3) + ')');
          glow.addColorStop(1, 'rgba(217,185,120,0)');
          ctx.fillStyle = glow;
          ctx.beginPath(); ctx.arc(ox, oy, rr, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = 'rgba(240,217,165,' + (0.5 * (1 - b)).toFixed(3) + ')';
          ctx.lineWidth = 2 * (1 - b) + 0.5;
          ctx.beginPath(); ctx.arc(ox, oy, rr * 0.8, 0, Math.PI * 2); ctx.stroke();
        }

        var fill = Math.max(0, Math.min(1, (el - FILL_FROM) / (FILL_TO - FILL_FROM)));
        fill = fill * fill * (3 - 2 * fill); // smoothstep
        var dustAlpha = 1 - fill;

        for (var i = 0; dustAlpha > 0 && i < particles.length; i++) {
          var p = particles[i];
          var k = (el - p.delay) / DUR;
          if (k <= 0) continue;
          if (k > 1) k = 1;
          var e = 1 - Math.pow(1 - k, 4); // ease-out quart: fast burst, soft landing
          var u = 1 - e;
          var px = u * u * p.sx + 2 * u * e * p.cx + e * e * p.tx;
          var py = u * u * p.sy + 2 * u * e * p.cy + e * e * p.ty;
          var s = size * (0.6 + 0.4 * e);
          ctx.globalAlpha = Math.min(1, k * 4) * dustAlpha;
          ctx.fillStyle = p.color;
          ctx.fillRect(px - s / 2, py - s / 2, s, s);
        }
        ctx.globalAlpha = 1;

        if (fill > 0) {
          ctx.save();
          ctx.setTransform(1, 0, 0, 1, 0, 0);
          ctx.globalAlpha = fill;
          ctx.drawImage(crisp, 0, 0);
          ctx.restore();
        }
      }

      if (scrub) {
        // Progress 0 → 1 while the heading moves from the bottom of the screen
        // (95% down) to a little above the middle (40% down).
        var lastP = -1, ticking = false;
        var update = function () {
          ticking = false;
          var vh = window.innerHeight;
          var top = h1.getBoundingClientRect().top;
          var p = Math.max(0, Math.min(1, (vh * 0.95 - top) / (vh * 0.5)));
          if (p === lastP) return;
          lastP = p;
          if (p >= 1) {
            // Fully built: show the real heading, hide the canvas.
            ctx.clearRect(0, 0, W, H);
            canvas.classList.add('is-done');
            wrap.classList.add('is-ready');
          } else {
            wrap.classList.remove('is-ready');
            canvas.classList.remove('is-done');
            if (p <= 0) ctx.clearRect(0, 0, W, H);
            else drawAt(-80 + p * (TOTAL + 80));
          }
        };
        var request = function () { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
        window.addEventListener('scroll', request, { passive: true });
        wrap._stopParticles = function () {
          window.removeEventListener('scroll', request);
          ctx.clearRect(0, 0, W, H);
        };
        update();
        return;
      }

      // Time-based (hero): play once, then swap in the real heading.
      var start = performance.now() + 80;
      function frame(now) {
        var el = now - start;
        drawAt(el);
        if (el >= TOTAL) {
          // The canvas now shows the exact words, so swap in the real heading.
          canvas.classList.add('is-done');
          settle();
          setTimeout(function () { ctx.clearRect(0, 0, W, H); }, 500);
          return;
        }
        requestAnimationFrame(frame);
      }
      requestAnimationFrame(frame);
    });
  }

  /* ---------- Heading reveals: a different, calm effect per heading ----------
     <h2 data-fx="rise">  words slide up from behind a mask
         data-fx="focus"  letters come into focus from a soft blur
         data-fx="flip"   words flip down in 3D
         data-fx="shine"  a gold light sweeps across as the text brightens
         data-fx="cascade" letters rise one by one with a slight tilt
         data-fx="track"  wide letter-spacing draws in tight
         data-fx="underline" a gold line draws, then the words lift in
         data-fx="curtain" a gold edge wipes the heading into view
         data-fx="bloom"  words grow out from the centre
         data-fx="fill"   outlined letters fill with colour
     Every effect animates only transform and opacity (see the "Heading reveals" CSS).
     The heading text stays readable to screen readers via aria-label. */
  var FX_SPLIT = {
    rise: 'words', flip: 'words', underline: 'words', bloom: 'words', curtain: 'words', fill: 'words',
    focus: 'chars', cascade: 'chars', track: 'chars'
  };
  function escHtml(t) { return t.replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function prepareFx(el) {
    var mode = FX_SPLIT[el.getAttribute('data-fx')];
    if (mode && !el.querySelector('.fx-w')) {
      var text = el.textContent.trim().replace(/\s+/g, ' ');
      var words = text.split(' ');
      var mid = (words.length - 1) / 2, ci = 0;
      el.setAttribute('aria-label', text);
      el.innerHTML = words.map(function (w, wi) {
        var chars = w.split(''), cmid = (chars.length - 1) / 2;
        // --ci: running letter index (stagger) · --cd: offset from the word's centre (track spread)
        var inner = mode === 'chars'
          ? chars.map(function (ch, k) {
              return '<span class="fx-c" style="--ci:' + (ci++) + ';--cd:' + (k - cmid).toFixed(1) + '">' + escHtml(ch) + '</span>';
            }).join('')
          : escHtml(w);
        // data-t: the word again, for effects that layer a copy of it (fill's outline)
        return '<span class="fx-w" aria-hidden="true" data-t="' + escHtml(w) + '" style="--wi:' + wi + ';--wd:' + Math.abs(wi - mid).toFixed(1) + '"><span class="fx-i">' + inner + '</span></span>';
      }).join(' ');
    }
    el.classList.add('fx-ready');
  }
  function playFx(el) {
    el.classList.add('fx-in');
  }

  function show(el) {
    if (el.hasAttribute('data-reveal')) el.classList.add('is-in');
    if (el.hasAttribute('data-fx')) playFx(el);
  }

  /* ---------- Scroll reveals + heading effects on view ---------- */
  // data-fx="auto": pick the next effect from a calm rotation so neighbouring
  // headings never share the same reveal (used on the long legal pages).
  var FX_AUTO = ['rise', 'focus', 'cascade', 'flip', 'bloom'];
  var autoIndex = 0;

  function reveals() {
    var seen = typeof WeakSet === 'function' ? new WeakSet() : null;
    var io = null;
    if (!reduce && 'IntersectionObserver' in window) {
      // Threshold 0, deciding from the element's box position: robust for tall elements
      // and for any hidden state that clips the target. Each element plays once.
      io = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          var box = entry.boundingClientRect;
          var vh = window.innerHeight || document.documentElement.clientHeight;
          var onScreen = entry.isIntersecting || (box.top < vh * 0.92 && box.bottom > 0);
          if (!onScreen) return;
          show(entry.target);
          io.unobserve(entry.target);
        });
      }, { threshold: 0, rootMargin: '0px 0px -8% 0px' });
    }
    function track(root) {
      var els = root.querySelectorAll ? Array.prototype.slice.call(root.querySelectorAll('[data-reveal], [data-fx]')) : [];
      if (root.matches && root.matches('[data-reveal], [data-fx]')) els.unshift(root);
      els.forEach(function (el) {
        if (seen) { if (seen.has(el)) return; seen.add(el); }
        if (el.getAttribute('data-fx') === 'auto') el.setAttribute('data-fx', FX_AUTO[autoIndex++ % FX_AUTO.length]);
        if (!io) { show(el); return; }
        // data-fx-manual: another animation decides when to play it (the founders' drone intro).
        if (el.hasAttribute('data-fx-manual')) { prepareFx(el); return; }
        if (el.hasAttribute('data-fx')) prepareFx(el);
        io.observe(el);
      });
    }
    track(document);
    // Pages that render content later (e.g. the course page) get the same reveals.
    if ('MutationObserver' in window) {
      new MutationObserver(function (records) {
        records.forEach(function (r) { r.addedNodes.forEach(function (n) { if (n.nodeType === 1) track(n); }); });
      }).observe(document.body, { childList: true, subtree: true });
    }
  }

  /* ---------- Header shadow after scrolling ---------- */
  function header() {
    var h = $('[data-header]');
    if (!h) return;
    var on = null;
    function onScroll() {
      var next = window.scrollY > 8;
      if (next !== on) { on = next; h.classList.toggle('is-scrolled', next); } // write only on change
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  /* ---------- Canvas helpers: draw every frame while on screen ---------- */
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

  // The frame loop only exists while the canvas is on screen: it is cancelled when the canvas
  // leaves the viewport (or is display:none) and restarted when it returns. Browsers already
  // suspend rAF in background tabs. opts.fps caps the redraw rate (decorative canvases).
  // Reduced motion: one still frame, redrawn after resizes.
  function animateCanvas(canvas, draw, opts) {
    var fps = opts && opts.fps;
    var gap = fps ? 1000 / fps - 2 : 0;
    if (reduce) {
      var still = function () { draw(performance.now()); };
      still();
      window.addEventListener('resize', debounce(still, 150));
      return;
    }
    var raf = 0, visible = false, last = 0;
    function frame(now) {
      raf = 0;
      if (!visible) return;
      if (!gap || now - last >= gap) { last = now; draw(now); }
      raf = requestAnimationFrame(frame);
    }
    function start() { if (!raf) raf = requestAnimationFrame(frame); }
    function stop() { if (raf) { cancelAnimationFrame(raf); raf = 0; } }
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        visible = entries[entries.length - 1].isIntersecting;
        if (visible) start(); else stop();
      }).observe(canvas);
    } else {
      visible = true;
      start();
    }
  }

  /* ---------- Hero background: a turning brass astrolabe ----------
     <canvas data-hero-bg> fills the first screen; the instrument sits on the right so the
     headline (and its particle animation) has clear space. Engraved gold line work:
       outer degree ring (turns slowly) · twelve-part ring (turns the other way) ·
       fixed plate of altitude circles · star map with pointers (circles) ·
       sighting rule (sweeps across) · compass rose · a soft rotating light beam ·
       a few faint stars twinkling around it. Leans a little toward the mouse.
     Reduced motion: one still frame. */
  function astrolabe() {
    var canvas = $('[data-hero-bg]');
    if (!canvas || !canvas.getContext) return;
    var hero = canvas.closest('.hero') || canvas.parentNode;
    var mouse = { x: 0, y: 0 }, lean = { x: 0, y: 0 };
    if (!reduce) hero.addEventListener('pointermove', perFrame(function (e) {
      var r = hero.getBoundingClientRect();
      mouse.x = (e.clientX - r.left) / r.width * 2 - 1;
      mouse.y = (e.clientY - r.top) / Math.max(1, Math.min(r.height, window.innerHeight)) * 2 - 1;
    }), { passive: true });
    hero.addEventListener('pointerleave', function () { mouse.x = mouse.y = 0; });

    var STARS = [];
    for (var i = 0; i < 70; i++) STARS.push({ x: Math.random(), y: Math.random(), r: 0.5 + Math.random() * 1.1, p: Math.random() * 6.28, s: 0.6 + Math.random() * 1.4 });
    // Star pointers on the rete: [angle, radius as share of R]
    var POINTERS = [[0.3, 0.42], [1.1, 0.6], [1.9, 0.33], [2.6, 0.52], [3.3, 0.62], [4.0, 0.38], [4.7, 0.56], [5.5, 0.47]];

    function gold(a) { return 'rgba(217,185,120,' + a.toFixed(3) + ')'; }
    function ring(ctx, r, a, w) { ctx.strokeStyle = gold(a); ctx.lineWidth = w || 1; ctx.beginPath(); ctx.arc(0, 0, r, 0, 6.2832); ctx.stroke(); }

    animateCanvas(canvas, function (now) {
      var f = fitCanvas(canvas), ctx = f.ctx, W = f.w, H = f.h;
      if (!W || !H) return;
      var t = reduce ? 12 : now / 1000;
      lean.x += (mouse.x - lean.x) * 0.05; lean.y += (mouse.y - lean.y) * 0.05;
      ctx.clearRect(0, 0, W, H);

      // Faint twinkling stars, sparser on the left where the headline sits
      for (var s = 0; s < STARS.length; s++) {
        var st = STARS[s];
        if (st.x < 0.5 && s % 3) continue;
        var tw = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * st.s + st.p));
        ctx.fillStyle = 'rgba(240,217,165,' + (0.35 * tw).toFixed(3) + ')';
        ctx.beginPath(); ctx.arc(st.x * W, st.y * H, st.r, 0, 6.2832); ctx.fill();
      }

      var wide = W > 900;
      var R = wide ? Math.min(H * 0.41, W * 0.28) : Math.min(W, H) * 0.42;
      var cx = (wide ? W * 0.86 : W * 0.62) + lean.x * 14, cy = H * 0.53 + lean.y * 10;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(lean.x * 0.03);

      // Warm glow behind the instrument
      var glow = ctx.createRadialGradient(0, 0, R * 0.1, 0, 0, R * 1.25);
      glow.addColorStop(0, 'rgba(217,185,120,.10)'); glow.addColorStop(1, 'rgba(217,185,120,0)');
      ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(0, 0, R * 1.25, 0, 6.2832); ctx.fill();

      // Mater: the outer rim
      ring(ctx, R, 0.55, 1.4); ring(ctx, R * 0.975, 0.3); ring(ctx, R * 0.885, 0.4);

      // Degree ring: ticks + numerals, turning slowly clockwise
      ctx.save();
      ctx.rotate(t * 0.018);
      for (var d = 0; d < 360; d += 2) {
        var long = d % 30 === 0, mid = d % 10 === 0;
        var len = long ? R * 0.065 : mid ? R * 0.04 : R * 0.02;
        var a = d * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a);
        ctx.strokeStyle = gold(long ? 0.7 : mid ? 0.5 : 0.3); ctx.lineWidth = long ? 1.3 : 1;
        ctx.beginPath(); ctx.moveTo(ca * R * 0.975, sa * R * 0.975); ctx.lineTo(ca * (R * 0.975 - len), sa * (R * 0.975 - len)); ctx.stroke();
      }
      ctx.fillStyle = gold(0.55);
      ctx.font = Math.max(9, Math.round(R * 0.038)) + 'px "Playfair Display", Georgia, serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      for (var n = 0; n < 360; n += 30) {
        ctx.save(); ctx.rotate(n * Math.PI / 180 + Math.PI / 2);
        ctx.fillText(String(n), 0, -R * 0.84); ctx.restore();
      }
      ctx.restore();

      // Twelve-part ring, turning the other way, with a diamond in each part
      ctx.save();
      ctx.rotate(-t * 0.03);
      ring(ctx, R * 0.78, 0.35);
      for (var z = 0; z < 12; z++) {
        var za = z * Math.PI / 6;
        ctx.strokeStyle = gold(0.4); ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(Math.cos(za) * R * 0.78, Math.sin(za) * R * 0.78); ctx.lineTo(Math.cos(za) * R * 0.885, Math.sin(za) * R * 0.885); ctx.stroke();
        var zm = za + Math.PI / 12, dr = R * 0.832, dx = Math.cos(zm) * dr, dy = Math.sin(zm) * dr, ds = R * 0.014;
        ctx.fillStyle = gold(0.6);
        ctx.beginPath(); ctx.moveTo(dx, dy - ds); ctx.lineTo(dx + ds, dy); ctx.lineTo(dx, dy + ds); ctx.lineTo(dx - ds, dy); ctx.closePath(); ctx.fill();
      }
      ctx.restore();

      // Plate (fixed): altitude circles and lines from the zenith
      for (var k = 1; k <= 6; k++) {
        ctx.strokeStyle = gold(0.13); ctx.lineWidth = 1;
        ctx.beginPath(); ctx.arc(0, -R * 0.06 * k, R * (0.74 - 0.09 * k), 0, 6.2832); ctx.stroke();
      }
      for (var m = -5; m <= 5; m++) {
        ctx.strokeStyle = gold(0.1);
        ctx.beginPath(); ctx.moveTo(0, -R * 0.36); ctx.quadraticCurveTo(m * R * 0.12, R * 0.15, m * R * 0.14, R * 0.74 * Math.cos(m * 0.14)); ctx.stroke();
      }

      // Rete: the star map, circling slowly, with pointers ending in bright star points
      ctx.save();
      ctx.rotate(t * 0.045);
      ctx.strokeStyle = gold(0.55); ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.arc(0, -R * 0.17, R * 0.52, 0, 6.2832); ctx.stroke();       // ecliptic ring
      ctx.strokeStyle = gold(0.25); ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(0, -R * 0.17, R * 0.47, 0, 6.2832); ctx.stroke();
      for (var p = 0; p < POINTERS.length; p++) {
        var pa = POINTERS[p][0], pr = POINTERS[p][1] * R;
        var px = Math.cos(pa) * pr, py = Math.sin(pa) * pr;
        var bx = Math.cos(pa + 0.16) * pr * 0.8, by = Math.sin(pa + 0.16) * pr * 0.8;
        var bx2 = Math.cos(pa - 0.12) * pr * 0.82, by2 = Math.sin(pa - 0.12) * pr * 0.82;
        ctx.fillStyle = gold(0.28);
        ctx.beginPath(); ctx.moveTo(px, py); ctx.quadraticCurveTo(bx, by, bx2, by2); ctx.closePath(); ctx.fill();   // flame-shaped pointer
        var pulse = 0.6 + 0.4 * Math.sin(t * 1.7 + p);
        var sg = ctx.createRadialGradient(px, py, 0, px, py, R * 0.035);
        sg.addColorStop(0, 'rgba(255,240,205,' + (0.9 * pulse).toFixed(3) + ')'); sg.addColorStop(1, 'rgba(255,240,205,0)');
        ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(px, py, R * 0.035, 0, 6.2832); ctx.fill();
      }
      ctx.restore();

      // Soft light beam sweeping round, like a lighthouse
      ctx.save();
      ctx.rotate(t * 0.22);
      var beam = ctx.createRadialGradient(0, 0, 0, 0, 0, R * 0.97);
      beam.addColorStop(0, 'rgba(240,217,165,.12)'); beam.addColorStop(1, 'rgba(240,217,165,0)');
      ctx.fillStyle = beam;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, R * 0.97, -0.2, 0.2); ctx.closePath(); ctx.fill();
      ctx.restore();

      // Rule (alidade): a long sighting bar sweeping across, with sight vanes at each end
      ctx.save();
      ctx.rotate(-t * 0.07 + 0.6);
      ctx.strokeStyle = gold(0.6); ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(-R * 0.95, -R * 0.018); ctx.lineTo(R * 0.95, -R * 0.018); ctx.moveTo(-R * 0.95, R * 0.018); ctx.lineTo(R * 0.95, R * 0.018); ctx.stroke();
      ctx.fillStyle = gold(0.45);
      ctx.fillRect(-R * 0.9, -R * 0.045, R * 0.05, R * 0.09); ctx.fillRect(R * 0.85, -R * 0.045, R * 0.05, R * 0.09);
      ctx.restore();

      // Compass rose at the centre: an eight-point star with a pin
      ctx.save();
      ctx.rotate(-t * 0.01);
      for (var c = 0; c < 8; c++) {
        var ra = c * Math.PI / 4, big = c % 2 === 0, rl = big ? R * 0.16 : R * 0.09, rw = R * 0.03;
        ctx.fillStyle = gold(big ? 0.75 : 0.45);
        ctx.beginPath(); ctx.moveTo(Math.cos(ra) * rl, Math.sin(ra) * rl);
        ctx.lineTo(Math.cos(ra + Math.PI / 2) * rw, Math.sin(ra + Math.PI / 2) * rw);
        ctx.lineTo(Math.cos(ra - Math.PI / 2) * rw, Math.sin(ra - Math.PI / 2) * rw);
        ctx.closePath(); ctx.fill();
      }
      ctx.fillStyle = '#f0d9a5'; ctx.beginPath(); ctx.arc(0, 0, R * 0.018, 0, 6.2832); ctx.fill();
      ctx.restore();

      ctx.restore();
    }, { fps: lowPower ? 30 : 0 });
  }

  /* ---------- Stat cards: slow aurora glow ---------- */
  function glows() {
    $$('[data-glow]').forEach(function (c) {
      if (!c.getContext) return;
      var phase = parseFloat(c.dataset.phase) || 0;
      animateCanvas(c, function (now) {
        var f = fitCanvas(c), ctx = f.ctx, w = f.w, h = f.h;
        if (!w || !h) return;
        var t = now / 1000 + phase;
        ctx.clearRect(0, 0, w, h);
        blob(ctx, w * (0.5 + 0.32 * Math.sin(t * 0.55)), h * (0.5 + 0.28 * Math.cos(t * 0.4)),
             Math.max(w, h) * 0.55, 'rgba(217,185,120,0.9)', w, h);
        blob(ctx, w * (0.5 + 0.30 * Math.cos(t * 0.35 + 1.7)), h * (0.5 + 0.30 * Math.sin(t * 0.5 + 0.8)),
             Math.max(w, h) * 0.45, 'rgba(131,169,215,0.6)', w, h);
      }, { fps: 30 }); // slow drift: 30fps is indistinguishable and halves the cost
    });
  }
  function blob(ctx, x, y, r, color, w, h) {
    var g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }

  /* ---------- FAQ accordion ----------
     The panel opens/closes at once (no height animation, so no per-frame layout); its inner
     content fades and slides 6px (opacity + transform, ~200ms). Closing waits for the fade. */
  function accordion() {
    $$('.faq-q').forEach(function (btn) {
      var panel = document.getElementById(btn.getAttribute('aria-controls'));
      if (!panel) return;
      btn.addEventListener('click', function () {
        var isOpen = btn.getAttribute('aria-expanded') === 'true';
        btn.setAttribute('aria-expanded', String(!isOpen));
        if (isOpen) {
          close(panel);
        } else {
          panel.hidden = false;
          panel.dataset.state = 'open';
        }
      });
    });
    function close(el) {
      el.dataset.state = 'closed';
      if (reduce) { el.hidden = true; delete el.dataset.state; return; }
      var done = false;
      function finish(e) {
        if (done || (e && !el.contains(e.target))) return;
        if (el.dataset.state !== 'closed') return; // reopened meanwhile
        done = true;
        el.hidden = true;
        delete el.dataset.state;
        el.removeEventListener('animationend', finish);
      }
      el.addEventListener('animationend', finish);
      setTimeout(finish, 260);
    }
  }

  /* ---------- Cards: 3D tilt toward the pointer + moving light ---------- */
  var TILT = '.event, .mentor, .backer, .program';
  function tiltCards() {
    if (reduce || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    var current = null;
    function reset(card) {
      card.style.setProperty('--fx', '0');
      card.style.setProperty('--fy', '0');
      card.classList.remove('is-tilting');
    }
    // Delegated so cards rendered later (mentors, backers, programs) work too.
    // One read (rect) then writes, at most once per frame.
    document.addEventListener('pointermove', perFrame(function (e) {
      var card = e.target.closest && e.target.closest(TILT);
      if (current && current !== card) { reset(current); current = null; }
      if (!card) return;
      current = card;
      var r = card.getBoundingClientRect();
      var x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      card.style.setProperty('--fx', ((x - 0.5) * 2).toFixed(3));
      card.style.setProperty('--fy', ((y - 0.5) * 2).toFixed(3));
      card.style.setProperty('--mx', (x * 100).toFixed(1) + '%');
      card.style.setProperty('--my', (y * 100).toFixed(1) + '%');
      card.classList.add('is-tilting');
    }), { passive: true });
    document.addEventListener('pointerleave', function () { if (current) { reset(current); current = null; } });
  }

  /* ---------- "The way": shared scroll progress ----------
     How far each card has slid into its sticky position (0..1). The sticky offsets and card
     heights are measured once (and again after a resize), so a frame only reads each card's
     rect. Results are memoised per rAF timestamp: stackWay and wayVisual share one read per
     frame instead of interleaving reads with each other's style writes. */
  var wayM = { cards: null, tops: null, hs: null, stamp: -1, prog: null };
  window.addEventListener('resize', function () { wayM.tops = null; });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { wayM.tops = null; });
  function wayProgress(cards, now) {
    if (wayM.cards !== cards || !wayM.tops) {
      wayM.cards = cards;
      wayM.tops = cards.map(function (c) { return parseFloat(getComputedStyle(c).top) || 0; });
      wayM.hs = cards.map(function (c) { return c.offsetHeight || 1; });
      wayM.stamp = -1;
    }
    if (now !== wayM.stamp) {
      wayM.stamp = now;
      wayM.prog = cards.map(function (c, i) {
        var dist = c.getBoundingClientRect().top - wayM.tops[i];
        return Math.max(0, Math.min(1, 1 - dist / (wayM.hs[i] * 0.9)));
      });
    }
    return wayM.prog;
  }

  /* ---------- "The way": cards stack like a deck while scrolling ---------- */
  function stackWay() {
    var list = $('[data-stack]');
    if (!list || reduce) return;
    var cards = $$('li', list);
    if (cards.length < 2) return;
    list.classList.add('is-stacking');
    wayM.tops = null; // sticky offsets only exist once .is-stacking applies
    var ticking = false;
    function update(now) {
      ticking = false;
      if (!list.classList.contains('is-stacking')) return;
      // Reads first …
      var prog = wayProgress(cards, now);
      var box = list.getBoundingClientRect();
      var onScreen = box.bottom > 0 && box.top < (window.innerHeight || 0);
      // The active card is the newest one that has slid into place; its little animation plays.
      var active = 0;
      for (var k = 0; k < cards.length; k++) if (prog[k] > 0.6) active = k;
      // … then writes (transform-only: --depth feeds scale()).
      cards.forEach(function (c, i) {
        var depth = 0;
        for (var j = i + 1; j < cards.length; j++) depth += prog[j];
        c.style.setProperty('--depth', depth.toFixed(3));
        c.classList.toggle('is-active', onScreen && i === active);
      });
    }
    function request() { if (!ticking) { ticking = true; requestAnimationFrame(update); } }
    window.addEventListener('scroll', request, { passive: true });
    window.addEventListener('resize', request);
    update(performance.now());
  }

  /* ---------- "The way" visual: a generated halftone "video" beside the card deck ----------
     One scene per card, drawn as a dot screen and scrubbed by scroll (each scene builds
     as its card arrives, then cross-fades to the next). A slow idle shimmer keeps it
     alive between scrolls.
       01 Live sessions     → presenter screen, voice waves to attendee tiles, Q&A (gold)
       02 Hands-on projects → code typing, page building, portfolio shelf (blue)
       03 Active community  → study groups around tables, linked into one web across the panel (green) */
  function wayVisual() {
    var box = $('[data-way-visual]');
    var list = $('[data-stack]');
    if (!box || !list) return;
    var canvas = $('canvas', box);
    var label = $('[data-way-label]', box);
    var cards = $$('li', list);
    if (!canvas || !canvas.getContext || cards.length < 3) return;
    var ctx = canvas.getContext('2d');
    // Four tones per scene, deep shadow → cream highlight. Dots pick a tone by brightness.
    var TONES = [
      ['104,80,42', '163,128,72', '217,185,120', '255,238,198'],   // gold
      ['52,74,112', '90,126,178', '131,169,215', '218,232,250'],   // blue
      ['44,96,68', '84,154,112', '131,201,154', '218,246,228']     // green
    ];
    var ACCENT = ['217,185,120', '131,169,215', '131,201,154'];
    var LABELS = $$('h3', list).map(function (h, i) { return '0' + (i + 1) + ' — ' + h.textContent; });

    function clamp(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
    function ease(x) { x = clamp(x); return 1 - Math.pow(1 - x, 3); }
    function smooth(x) { x = clamp(x); return x * x * (3 - 2 * x); }
    function hash(x, y) { var s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); }
    function noise(x, y) { // smooth value noise
      var ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
      var a = hash(ix, iy), b = hash(ix + 1, iy), c = hash(ix, iy + 1), d = hash(ix + 1, iy + 1);
      var ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
      return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
    }

    /* Shared shapes for the scenes: distance to a line segment, and to a rounded box */
    function segD2(X, Y, ax, ay, bx, by) {
      var vx = bx - ax, vy = by - ay, len2 = vx * vx + vy * vy || 1e-6;
      var u = clamp(((X - ax) * vx + (Y - ay) * vy) / len2);
      var ex = X - (ax + vx * u), ey = Y - (ay + vy * u);
      return { d2: ex * ex + ey * ey, u: u };
    }
    function boxSDF(X, Y, cx, cy, hw, hh, r) {
      var qx = Math.abs(X - cx) - hw + r, qy = Math.abs(Y - cy) - hh + r;
      var ox = Math.max(qx, 0), oy = Math.max(qy, 0);
      return Math.sqrt(ox * ox + oy * oy) + Math.min(Math.max(qx, qy), 0) - r;
    }
    // A head-and-shoulders figure centred at (px, py), size s; returns intensity or 0
    function person(X, Y, px, py, s) {
      var hx = X - px, hy = Y - (py - 0.6 * s), hr = Math.sqrt(hx * hx + hy * hy);
      if (hr < 0.42 * s) return 0.75 + 0.25 * (1 - hr / (0.42 * s));
      var sx = (X - px) / (0.85 * s), sy = (Y - (py + 0.55 * s)) / (0.62 * s);
      if (sy <= 0 && sx * sx + sy * sy < 1) return 0.5 + 0.15 * -sy;
      return 0;
    }

    /* Scene 1 — Live sessions, across the whole panel: a big presenter screen (LIVE dot,
       slides writing themselves), voice waves going out to two rows of attendee tiles, and
       questions rising from attendees to the screen, which answers with a ripple. */
    var TILES = [];
    [0.15, 0.31].forEach(function (ty, r) {
      for (var c = 0; c < 5; c++) TILES.push({ x: -0.34 + c * 0.17, y: ty, at: 0.22 + (r * 5 + c) * 0.035 });
    });
    var SLIDE = [0.17, 0.12, 0.15, 0.09];                 // slide line lengths
    function liveClass(X, Y, l, t) {
      var I = 0, i;
      var sIn = ease(l / 0.3);
      var scx = 0, scy = -0.17, hw = 0.31 * (0.55 + 0.45 * sIn), hh = 0.17 * (0.55 + 0.45 * sIn);

      // Presenter screen
      var d = boxSDF(X, Y, scx, scy, hw, hh, 0.022);
      if (d < 0) {
        I = d > -0.007 ? 0.85 : 0.1;                       // bright frame, dark glass
        I = Math.max(I, person(X, Y, scx - 0.12 * sIn, scy + 0.05, 0.085 * sIn) * sIn);
        // slide text writing itself line by line (loops)
        var wr = ((t * 0.14) % 1) * 1.4 * SLIDE.length;
        for (i = 0; i < SLIDE.length; i++) {
          var ly = scy - 0.09 + i * 0.05, lx = scx + 0.03;
          var frac = clamp(wr - i) * sIn;
          if (Math.abs(Y - ly) < 0.011 && X > lx && X < lx + SLIDE[i] * frac) I = Math.max(I, i === 0 ? 0.9 : 0.6);
        }
        // LIVE dot, blinking
        var lx2 = X - (scx - hw + 0.045), ly2 = Y - (scy - hh + 0.04);
        if (lx2 * lx2 + ly2 * ly2 < 0.00022) I = Math.max(I, 0.55 + 0.45 * (0.5 + 0.5 * Math.sin(t * 5)));
      } else if (d < 0.05) {
        I = Math.max(I, Math.exp(-(d * d) / 0.00025) * 0.3 * sIn);   // glow around the screen
      }

      // Voice waves rolling down from the screen to the audience
      var base = scy + hh;
      if (Y > base && sIn > 0.5) {
        var dr = Math.sqrt(X * X * 0.35 + (Y - base) * (Y - base));
        for (var k = 0; k < 3; k++) {
          var rk = ((t * 0.35 + k / 3) % 1) * 0.42;
          var fade = (1 - rk / 0.42) * ease((l - 0.3) / 0.3);
          I = Math.max(I, Math.exp(-((dr - rk) * (dr - rk)) / 0.00006) * 0.38 * fade);
        }
      }

      // Attendee tiles with a person in each; one "speaking" tile glows on a slow beat
      var talker = Math.floor(t * 0.4) % TILES.length;
      for (i = 0; i < TILES.length; i++) {
        var T = TILES[i], tIn = ease((l - T.at) / 0.2);
        if (tIn <= 0) continue;
        if (Math.abs(X - T.x) > 0.09 || Math.abs(Y - T.y) > 0.08) continue;
        var td = boxSDF(X, Y, T.x, T.y, 0.068 * tIn, 0.058 * tIn, 0.012);
        if (td < 0) {
          var edge = td > -0.005 ? (i === talker ? 0.95 : 0.5) : 0.08;
          I = Math.max(I, edge * tIn, person(X, Y, T.x, T.y + 0.008, 0.045 * tIn) * tIn * 0.9);
        }
      }

      // Q&A: a question rises from an attendee to the screen; the screen answers with a ripple
      var qc = (t * 0.22) % 1, qi = Math.floor(t * 0.22 * 3) % TILES.length;
      var Q = TILES[(qi * 3) % TILES.length];
      if (l > 0.6) {
        if (qc < 0.7) {
          var qp = ease(qc / 0.7);
          var qx = Q.x + (scx - Q.x) * qp, qy = (Q.y - 0.07) + (base - 0.01 - (Q.y - 0.07)) * qp;
          var bx = X - qx, by = Y - qy, br = Math.sqrt(bx * bx + by * by);
          if (br < 0.024) I = Math.max(I, br > 0.016 ? 1 : 0.5);              // the question bubble
          var trail = segD2(X, Y, Q.x, Q.y - 0.07, qx, qy);
          if (trail.d2 < 0.000012 && Math.sin(trail.u * 40) > 0) I = Math.max(I, 0.25 * (1 - qp * 0.5));
        } else {
          var ar = (qc - 0.7) / 0.3, rr = 0.03 + ar * 0.22;
          var ax = X - scx, ay = (Y - base) * 1.6, a2 = Math.sqrt(ax * ax + ay * ay);
          I = Math.max(I, Math.exp(-((a2 - rr) * (a2 - rr)) / 0.00008) * (1 - ar) * 0.9);
        }
      }
      return Math.min(1, I) * (0.3 + 0.7 * ease(l * 4));
    }

    /* Scene 2 — Hands-on projects, across the whole panel: a code editor types itself out,
       the browser beside it builds the page as each line lands, and finished projects line up
       on a portfolio shelf below, each one getting a "shipped" check in turn. */
    var CODE = [[0, 0.2], [0.03, 0.15], [0.03, 0.22], [0.06, 0.13], [0.06, 0.18], [0.03, 0.1], [0, 0.08]];  // [indent, length]
    var SHELF = [-0.33, -0.11, 0.11, 0.33];
    function buildShip(X, Y, l, t) {
      var I = 0, i;
      var wIn = ease(l / 0.3);
      var cyc = (t * 0.13) % 1;                          // one build every ~8s
      var typed = clamp(cyc / 0.75) * CODE.length;       // lines typed so far (fractional)
      var ey = -0.16, ehw = 0.205 * (0.6 + 0.4 * wIn), ehh = 0.2 * (0.6 + 0.4 * wIn);

      // Code editor (left)
      var ex = -0.225, d = boxSDF(X, Y, ex, ey, ehw, ehh, 0.02);
      if (d < 0) {
        I = d > -0.006 ? 0.8 : 0.09;
        if (Math.abs(Y - (ey - ehh + 0.045)) < 0.045 && Y < ey - ehh + 0.05 && d < -0.006) I = 0.16;  // title bar
        for (var dt = 0; dt < 3; dt++) {
          var ddx = X - (ex - ehw + 0.035 + dt * 0.028), ddy = Y - (ey - ehh + 0.025);
          if (ddx * ddx + ddy * ddy < 0.00012) I = dt === 0 ? 0.9 : 0.55;
        }
        for (i = 0; i < CODE.length; i++) {
          var ly = ey - ehh + 0.08 + i * 0.043, lx = ex - ehw + 0.035 + CODE[i][0];
          var frac = clamp(typed - i) * wIn;
          if (Math.abs(Y - ly) < 0.01 && X > lx && X < lx + CODE[i][1] * frac) {
            I = Math.max(I, X < lx + 0.05 ? 0.92 : 0.55);              // a bright keyword, then the rest
          }
          // blinking cursor at the end of the line being typed
          if (frac > 0 && frac < 1 && Math.abs(Y - ly) < 0.016 && Math.abs(X - (lx + CODE[i][1] * frac + 0.008)) < 0.004) {
            I = Math.max(I, Math.sin(t * 9) > 0 ? 1 : 0);
          }
        }
      }

      // Arrow from editor to browser, a pulse runs along it as each line lands
      var arr = segD2(X, Y, -0.008, ey, 0.008, ey);
      var chev = Math.min(segD2(X, Y, -0.005, ey - 0.022, 0.012, ey).d2, segD2(X, Y, -0.005, ey + 0.022, 0.012, ey).d2);
      if ((arr.d2 < 0.00002 || chev < 0.00002) && wIn > 0.5) I = Math.max(I, 0.5 + 0.5 * Math.max(0, Math.sin(typed * 6.28)));

      // Browser (right): the page assembles as code is written
      var bx = 0.225, b = boxSDF(X, Y, bx, ey, ehw, ehh, 0.02);
      if (b < 0) {
        I = b > -0.006 ? 0.8 : 0.08;
        var top = ey - ehh, left = bx - ehw;
        if (Y < top + 0.05 && b < -0.006) {             // address bar
          if (boxSDF(X, Y, bx + 0.02, top + 0.026, 0.12, 0.011, 0.011) < 0) I = 0.35;
        }
        function part(at, cx, cy, hw2, hh2, v) {        // a page block that pops in once its line is typed
          var p = ease((typed - at) / 0.6) * wIn;
          if (p > 0 && boxSDF(X, Y, cx, cy, hw2 * p, hh2 * p, 0.008) < 0) I = Math.max(I, v);
        }
        part(1, bx, top + 0.08, ehw - 0.03, 0.014, 0.75);                           // header bar
        part(2.5, bx - 0.05, top + 0.155, 0.12, 0.045, 0.55);                       // hero image
        part(3, bx + 0.125, top + 0.135, 0.05, 0.01, 0.8);                          // heading
        part(3.5, bx + 0.125, top + 0.165, 0.05, 0.007, 0.45);                      // text
        part(4.5, left + 0.08, top + 0.27, 0.055, 0.045, 0.5);                      // card 1
        part(5, bx, top + 0.27, 0.055, 0.045, 0.5);                                 // card 2
        part(5.5, bx + ehw - 0.08, top + 0.27, 0.055, 0.045, 0.5);                  // card 3
        part(6.5, bx, top + 0.345, 0.06, 0.014, 0.95);                              // button
      }

      // Portfolio shelf: finished projects, each gets a "shipped" check in turn
      var shelfY = 0.25, build = Math.floor(t * 0.13) % SHELF.length;
      for (i = 0; i < SHELF.length; i++) {
        var sIn = ease((l - 0.3 - i * 0.08) / 0.25);
        if (sIn <= 0) continue;
        var sx = SHELF[i], sd = boxSDF(X, Y, sx, shelfY - (1 - sIn) * 0.1, 0.092, 0.07, 0.012);
        if (sd < 0) {
          I = Math.max(I, sd > -0.005 ? 0.6 * sIn : 0.1);
          if (boxSDF(X, Y, sx, shelfY - 0.03, 0.07, 0.022, 0.006) < 0) I = Math.max(I, 0.42 * sIn);   // thumbnail
          if (Math.abs(Y - (shelfY + 0.025)) < 0.007 && Math.abs(X - sx + 0.02) < 0.05) I = Math.max(I, 0.55 * sIn);
        }
        // check badge pops on the project that just shipped
        if (i === build && cyc > 0.78) {
          var cp = ease((cyc - 0.78) / 0.08) * (cyc > 0.96 ? 1 - (cyc - 0.96) / 0.04 : 1);
          var cx2 = X - (sx + 0.075), cy2 = Y - (shelfY - 0.065), cr = Math.sqrt(cx2 * cx2 + cy2 * cy2);
          if (cr < 0.026 * cp) {
            var tick = Math.min(segD2(X, Y, sx + 0.064, shelfY - 0.066, sx + 0.072, shelfY - 0.057).d2,
                                segD2(X, Y, sx + 0.072, shelfY - 0.057, sx + 0.088, shelfY - 0.076).d2);
            I = Math.max(I, tick < 0.00002 ? 0.1 : 1);
          }
        }
      }
      // the shelf itself
      if (Math.abs(Y - (shelfY + 0.085)) < 0.004 && Math.abs(X) < 0.45 * ease((l - 0.28) / 0.3)) I = Math.max(I, 0.7);
      return Math.min(1, I) * (0.3 + 0.7 * ease(l * 4));
    }

    /* Scene 3 — Active community, across the whole panel: four study groups (people around a
       table) in the corners, joined into one web by dotted links, to each other and to a central
       event beacon. Messages (peer reviews) pulse along the links, chat bubbles pop up over
       people in turn, and the beacon sends out event ripples. Builds up as the card arrives. */
    var GROUPS = [
      { x: -0.3, y: -0.27, a0: 0.3 }, { x: 0.3, y: -0.25, a0: 1.1 },
      { x: 0.29, y: 0.26, a0: 2.0 }, { x: -0.29, y: 0.27, a0: 0.7 }
    ];
    GROUPS.forEach(function (g, gi) {
      g.at = 0.08 + gi * 0.11;
      g.people = [];
      for (var k = 0; k < 3; k++) {
        var a = g.a0 + k * 2.094;
        g.people.push({ dx: Math.cos(a) * 0.1, dy: Math.sin(a) * 0.078 });
      }
    });
    // The web: each group to the beacon (spokes) and to its neighbours (outer ring)
    var LINKS = [];
    GROUPS.forEach(function (g, i) {
      LINKS.push({ a: g, b: { x: 0, y: 0 }, k: i });
      var n = GROUPS[(i + 1) % GROUPS.length];
      LINKS.push({ a: g, b: n, k: i + 4 });
    });
    function community(X, Y, l, t) {
      var I = 0, i, k;
      var webIn = ease((l - 0.5) / 0.3);               // links draw in after the groups arrive

      // Links: dotted lines with message pulses travelling along them
      if (webIn > 0) {
        for (i = 0; i < LINKS.length; i++) {
          var L = LINKS[i], ax = L.a.x, ay = L.a.y;
          var bx = ax + (L.b.x - ax) * webIn, by = ay + (L.b.y - ay) * webIn;
          var s = segD2(X, Y, ax, ay, bx, by);
          if (s.d2 < 0.00004) {
            var dash = Math.sin(s.u * 50) > -0.3 ? 0.34 : 0;
            var v = dash;
            if (webIn >= 1) {
              var dir = L.k % 2 ? 1 - s.u : s.u;            // alternate directions: messages go both ways
              var pos = (t * 0.22 + L.k * 0.29) % 1;
              v = Math.max(v, Math.max(0, 1 - Math.abs(dir - pos) * 14) * 0.95);
            }
            if (v > I) I = v;
          }
        }
      }

      // Central event beacon: a ring with a bright core and outgoing ripples
      var hubIn = ease((l - 0.02) / 0.25);
      if (hubIn > 0) {
        var r0 = Math.sqrt(X * X + Y * Y);
        var core = 0.03 * hubIn;
        if (r0 < core) I = Math.max(I, 0.75 + 0.25 * (1 - r0 / core));
        I = Math.max(I, Math.exp(-((r0 - 0.055) * (r0 - 0.055)) / 0.00003) * 0.7 * hubIn);
        for (k = 0; k < 2; k++) {
          var rr = 0.06 + ((t * 0.12 + k * 0.5) % 1) * 0.2;
          I = Math.max(I, Math.exp(-((r0 - rr) * (r0 - rr)) / 0.00005) * (1 - (rr - 0.06) / 0.2) * 0.4 * hubIn);
        }
      }

      // Study groups: a glowing table with three people around it
      for (i = 0; i < GROUPS.length; i++) {
        var g = GROUPS[i], gIn = ease((l - g.at) / 0.22);
        if (gIn <= 0) continue;
        var tx = X - g.x, ty = Y - g.y;
        if (tx * tx + ty * ty > 0.045) continue;            // far from this group: skip
        var tr = Math.sqrt(tx * tx / 1.0 + ty * ty / 0.6);
        if (tr < 0.05 * gIn) I = Math.max(I, 0.32 + 0.2 * (1 - tr / 0.05));       // table top
        for (k = 0; k < 3; k++) {
          var p = g.people[k];
          var pIn = ease((l - g.at - k * 0.05) / 0.18);
          if (pIn <= 0) continue;
          var bob = Math.sin(t * 1.6 + i * 2 + k * 1.3) * 0.004;
          var px = g.x + p.dx, py = g.y + p.dy + bob + (1 - pIn) * 0.05;
          // head
          var hx = X - px, hy = Y - (py - 0.032), hr = Math.sqrt(hx * hx + hy * hy);
          if (hr < 0.022) I = Math.max(I, (0.72 + 0.28 * (1 - hr / 0.022)) * pIn);
          // shoulders: top half of an ellipse
          var sx = (X - px) / 0.04, sy = (Y - (py + 0.016)) / 0.03;
          if (sy <= 0 && sx * sx + sy * sy < 1) I = Math.max(I, (0.5 + 0.15 * -sy) * pIn);

          // Chat bubble over one person at a time (each group on its own beat)
          var cyc = (t * 0.18 + i * 0.27 + k * 0.33) % 1;
          if (k === Math.floor((t * 0.18 + i * 0.27) % 3) && webIn > 0) {
            var bIn = cyc < 0.12 ? ease(cyc / 0.12) : cyc > 0.8 ? 1 - ease((cyc - 0.8) / 0.12) : 1;
            if (bIn > 0) {
              var bcx = px + 0.045, bcy = py - 0.1;
              var d = boxSDF(X, Y, bcx, bcy, 0.05 * bIn, 0.028 * bIn, 0.015 * bIn);
              // tail pointing down to the speaker
              var tl = segD2(X, Y, bcx - 0.024, bcy + 0.026, px + 0.008, py - 0.06);
              if (d < 0 || tl.d2 < 0.00002 * bIn) {
                var bv = d > -0.005 ? 0.9 : 0.55;
                // three typing dots inside, rippling
                for (var j = 0; j < 3; j++) {
                  var jx = X - (bcx + (j - 1) * 0.025), jy = Y - (bcy - Math.max(0, Math.sin(t * 6 - j)) * 0.004);
                  if (jx * jx + jy * jy < 0.00008) bv = 1;
                }
                I = Math.max(I, bv * bIn);
              }
            }
          }
        }
      }
      return Math.min(1, I) * (0.3 + 0.7 * ease(l * 4));
    }
    var SCENES = [liveClass, buildShip, community];
    var BOUNDS = [0, 0, 0]; // every scene uses the whole panel

    var W = 0, H = 0, S = 1, SP = 5, visible = true, lastDraw = 0, lastG = -1;
    function fit() {
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = canvas.clientWidth; H = canvas.clientHeight;
      canvas.width = Math.max(1, Math.round(W * dpr)); canvas.height = Math.max(1, Math.round(H * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      S = Math.min(W, H);
      SP = W < 520 ? 4.5 : 5.2;
    }
    // One halftone pass: dot size from intensity, tone bucket from brightness.
    var paths = [[], [], [], []];
    function pass(field, l, t, tones, alpha, bound) {
      if (alpha <= 0.01) return;
      var rmax = SP * 0.6, row = 0, b2 = bound * bound;
      for (var k = 0; k < 4; k++) paths[k].length = 0;
      for (var y = SP / 2; y < H; y += SP * 0.866, row++) {
        var Y = (y - H / 2) / S;
        for (var x = (row % 2 ? SP : SP / 2); x < W; x += SP) {
          var X = (x - W / 2) / S;
          if (bound && X * X + Y * Y > b2) continue;
          var I = field(X, Y, l, t);
          if (I <= 0.03) continue;
          var r = rmax * Math.sqrt(I);
          paths[I > 0.85 ? 3 : I > 0.6 ? 2 : I > 0.35 ? 1 : 0].push(x, y, r);
        }
      }
      ctx.globalAlpha = alpha;
      for (var b = 0; b < 4; b++) {
        var P = paths[b];
        if (!P.length) continue;
        ctx.beginPath();
        for (var i = 0; i < P.length; i += 3) { ctx.moveTo(P[i] + P[i + 2], P[i + 1]); ctx.arc(P[i], P[i + 1], P[i + 2], 0, 6.2832); }
        ctx.fillStyle = 'rgb(' + tones[b] + ')';
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
    function cloud(X, Y, l, t) { // fine drifting dot-cloud backdrop
      var n = noise(X * 6 + t * 0.04, Y * 6 - t * 0.025) * 0.7 + noise(X * 13, Y * 13 + t * 0.05) * 0.3;
      return 0.13 * smooth((n - 0.55) / 0.3);
    }
    var CLOUD_TONES = ['70,62,48', '96,84,62', '120,104,74', '140,122,86'];

    // Scroll position → g in 0..3 (how far each card has slid into the stack).
    function progress(now) {
      return wayProgress(cards, now).reduce(function (a, b) { return a + b; }, 0);
    }
    var shown = -1;
    function draw(now, force) {
      var g = reduce ? 1 : progress(now);
      // Idle shimmer at ~30fps; redraw immediately when the scroll position changes.
      if (!force && g === lastG && now - lastDraw < 33) return;
      lastDraw = now; lastG = g;
      var t = reduce ? 0 : now / 1000;
      ctx.clearRect(0, 0, W, H);
      pass(cloud, 0, t, CLOUD_TONES, 0.9, 0);
      var w = [
        1 - smooth((g - 1) / 0.35),
        smooth((g - 1) / 0.35) * (1 - smooth((g - 2) / 0.35)),
        smooth((g - 2) / 0.35)
      ];
      for (var i = 0; i < 3; i++) pass(SCENES[i], clamp(g - i), t, TONES[i], w[i], BOUNDS[i]);
      var cur = w[2] > 0.5 ? 2 : w[1] > 0.5 ? 1 : 0;
      if (cur !== shown) {
        shown = cur;
        if (label) label.textContent = LABELS[cur] || '';
        box.style.setProperty('--way-accent', 'rgb(' + ACCENT[cur] + ')');
        box.style.setProperty('--way-glow', 'rgba(' + ACCENT[cur] + ',.16)');
      }
    }

    fit();
    window.addEventListener('resize', debounce(function () {
      if (!box.clientWidth) return; // hidden on narrow screens
      fit(); draw(performance.now(), true);
    }, 150));
    if (reduce) { draw(0, true); return; }
    // Loop only while the panel is on screen. A display:none panel (≤900px) never intersects,
    // so phones never start it.
    var raf = 0;
    function loop(now) {
      raf = 0;
      if (!visible) return;
      draw(now, false);
      raf = requestAnimationFrame(loop);
    }
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) {
        visible = es[es.length - 1].isIntersecting;
        if (visible && !raf) { fit(); raf = requestAnimationFrame(loop); }
        else if (!visible && raf) { cancelAnimationFrame(raf); raf = 0; }
      }).observe(box);
    } else {
      raf = requestAnimationFrame(loop);
    }
  }

  /* ---------- Program cards rise from below, one after another, as you scroll ---------- */
  function riseCards() {
    var grid = $('[data-rise]');
    if (!grid || reduce) return;
    var head = $('[data-rise-head]');
    var section = grid.closest('section');
    var stage = section && $('[data-pin-stage]', section);
    var spacer = section && $('[data-pin-spacer]', section);
    var wide = window.matchMedia('(min-width: 761px)');
    var ticking = false;
    function clamp(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
    function ease(t) { return 1 - Math.pow(1 - t, 3); }
    function cardsOf() { return $$('.program', grid); }

    /* Desktop/tablet: pinned sequence.
       1. The heading scrolls up to the middle of the screen and stops there.
       2. While it is held, the cards slide up from below the screen, one after another.
       3. Once they sit just under the heading, the pin releases and both scroll on together. */
    // Layout-dependent numbers, measured only on init, resize, mode change or new cards
    // (never per scroll frame). Cards move by transform (--rise), which leaves layout alone,
    // so the grid's offset inside the stage stays valid between measurements.
    var m = null, lastPinned = null;
    function measure(pinned) {
      var vh = window.innerHeight;
      m = { vh: vh };
      if (!pinned) return;
      var headH = head ? head.offsetHeight : 0;
      m.pinTop = Math.max(84, Math.round((vh - headH) / 2));       // heading centred on screen
      m.travel = Math.round(vh * 0.9);                            // scroll distance while pinned
      section.style.setProperty('--pin-top', m.pinTop + 'px');
      section.style.setProperty('--pin-space', m.travel + 'px');
      m.pad = parseFloat(getComputedStyle(section).paddingTop) || 0;
      var gridOffset = grid.getBoundingClientRect().top - stage.getBoundingClientRect().top;
      m.start = Math.max(120, vh - (m.pinTop + gridOffset) + 40);  // start each card just below the screen
    }

    function updatePinned() {
      // Read: where the stage would be without the pin (top of the section's content box).
      var natural = section.getBoundingClientRect().top + m.pad;
      var p = clamp((m.pinTop - natural) / m.travel);
      // Write.
      cardsOf().forEach(function (card, i) {
        var k = clamp((p - i * 0.1) / 0.62);
        card.style.setProperty('--rise', (m.start * (1 - ease(k))).toFixed(1) + 'px');
      });
      if (head) head.style.setProperty('--rise', '0px');
    }

    // Phones: no pin (a column of cards is taller than the screen); a simple staggered rise.
    function updateSimple() {
      var top = grid.getBoundingClientRect().top;
      var p = clamp((m.vh - top) / (m.vh * 0.55));
      cardsOf().forEach(function (card, i) {
        var k = clamp((p - i * 0.14) / 0.6);
        card.style.setProperty('--rise', (200 * (1 - ease(k))).toFixed(1) + 'px');
      });
      if (head) head.style.setProperty('--rise', (90 * (1 - ease(Math.min(1, p / 0.7)))).toFixed(1) + 'px');
    }

    function update() {
      ticking = false;
      var pinned = !!(stage && spacer && wide.matches);
      if (pinned !== lastPinned) {
        lastPinned = pinned;
        section.classList.toggle('is-pinned', pinned);
        m = null;
      }
      if (!m) measure(pinned);
      if (pinned) updatePinned(); else updateSimple();
    }
    function request() { if (!ticking) { ticking = true; requestAnimationFrame(update); } }
    function remeasure() { m = null; request(); }
    window.addEventListener('scroll', request, { passive: true });
    window.addEventListener('resize', remeasure);
    // Cards rendered later from the API need their offset set immediately.
    new MutationObserver(remeasure).observe(grid, { childList: true });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(remeasure);
    grid.classList.add('is-rising');
    update();
  }

  /* ---------- Program intro video in a modal ---------- */
  function videoModal() {
    var modal = $('[data-video-modal]');
    if (!modal) return;
    var frame = $('[data-video-frame]', modal);
    var lastFocus = null;
    function close() {
      modal.classList.remove('is-open');
      frame.innerHTML = '';
      setTimeout(function () { modal.hidden = true; }, 250);
      document.documentElement.style.overflow = '';
      if (lastFocus) lastFocus.focus();
    }
    document.addEventListener('click', function (e) {
      var trigger = e.target.closest && e.target.closest('[data-video]');
      if (trigger) {
        e.preventDefault();
        lastFocus = trigger;
        var src = trigger.getAttribute('data-video');
        var title = trigger.getAttribute('data-video-title') || 'Program intro video';
        if (/youtube\.com|youtu\.be|vimeo\.com/.test(src)) {
          frame.innerHTML = '<iframe src="' + src.replace(/"/g, '') + '" title="' + title.replace(/"/g, '') +
            '" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen></iframe>';
        } else if (src) {
          frame.innerHTML = '<video src="' + src.replace(/"/g, '') + '" controls autoplay playsinline></video>';
        } else {
          frame.innerHTML = '<p class="video-soon">[Intro video coming soon]</p>';
        }
        modal.hidden = false;
        requestAnimationFrame(function () { modal.classList.add('is-open'); });
        document.documentElement.style.overflow = 'hidden';
        $('[data-video-close]', modal).focus();
        return;
      }
      if (modal.classList.contains('is-open') && (e.target === modal || e.target.closest('[data-video-close]'))) close();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && modal.classList.contains('is-open')) close();
    });
  }

  /* ---------- Founders' note: unfold, ink with the scroll, sign and seal ----------
     <article data-letter> containing .letter-body paragraphs and .letter-sign.
     Without JS or with reduced motion the letter simply shows as written. */
  // driven = true: the drone intro calls open()/ink() itself instead of watching the scroll.
  function founderLetter(driven) {
    var card = $('[data-letter]');
    if (!card || reduce || !('IntersectionObserver' in window)) return null;
    var body = $('.letter-body', card);
    if (!body) return null;

    // Wrap each word in a span; spaces stay as text so the copy reads normally.
    var words = [];
    $$('p', body).forEach(function (p) {
      var walker = document.createTreeWalker(p, NodeFilter.SHOW_TEXT);
      var nodes = [];
      while (walker.nextNode()) nodes.push(walker.currentNode);
      nodes.forEach(function (node) {
        var frag = document.createDocumentFragment();
        node.textContent.split(/(\s+)/).forEach(function (part) {
          if (!part) return;
          if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
          var s = document.createElement('span');
          s.className = 'lt-w';
          s.textContent = part;
          frag.appendChild(s);
          words.push(s);
        });
        node.parentNode.replaceChild(frag, node);
      });
    });
    if (!words.length) return;

    var nib = document.createElement('span');
    nib.className = 'lt-nib';
    nib.setAttribute('aria-hidden', 'true');
    body.appendChild(nib);
    var crease = document.createElement('span');
    crease.className = 'lt-crease';
    crease.setAttribute('aria-hidden', 'true');
    card.appendChild(crease);
    card.classList.add('lt-ready');

    var shown = -1, signed = false, ticking = false, dryTimer = 0, opened = false;
    // Nib positions per word, measured in one batch and reused until the layout changes
    // (offsets ignore transforms, so the unfold/drone transforms don't invalidate them).
    var pos = null;
    function positions() {
      if (!pos) pos = words.map(function (w) { return [w.offsetLeft + w.offsetWidth + 4, w.offsetTop]; });
      return pos;
    }
    function open() {
      if (opened) return;
      opened = true;
      card.classList.add('lt-open');
    }
    // p: 0 = nothing inked, 1 = fully written (then it gets signed and sealed).
    function ink(p) {
      p = Math.max(0, Math.min(1, p));
      var n = Math.round(p * words.length);
      if (n !== shown) {
        var at = positions()[Math.max(0, n - 1)];                // read (cached) before any write
        // Only words whose state can change: between the old and new count, plus the 4 "fresh" ones.
        var from = shown < 0 ? 0 : Math.max(0, Math.min(n, shown) - 4);
        var to = shown < 0 ? words.length : Math.min(words.length, Math.max(n, shown));
        for (var i = from; i < to; i++) {
          words[i].classList.toggle('is-ink', i < n);
          words[i].classList.toggle('is-fresh', i < n && i >= n - 4);
        }
        shown = n;
        nib.style.transform = 'translate(' + at[0] + 'px,' + at[1] + 'px)';
        nib.classList.toggle('is-on', n > 0 && n < words.length);
        // The wet-ink shine dries once the reader pauses.
        clearTimeout(dryTimer);
        dryTimer = setTimeout(function () {
          words.forEach(function (x) { x.classList.remove('is-fresh'); });
        }, 700);
      }
      if (!signed && n >= words.length) {
        signed = true;
        card.classList.add('lt-signed');
      }
    }
    // Own scroll mode: 0 when the text's top reaches 82% down the screen, 1 when its bottom passes 52%.
    function update() {
      ticking = false;
      var r = body.getBoundingClientRect();
      var vh = window.innerHeight || document.documentElement.clientHeight;
      ink((vh * 0.82 - r.top) / (r.height + vh * 0.3));
    }
    function onScroll() {
      if (!ticking) { ticking = true; requestAnimationFrame(update); }
    }
    window.addEventListener('resize', function () { shown = -1; pos = null; });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { pos = null; });

    if (!driven) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          open();
          io.disconnect();
          window.addEventListener('scroll', onScroll, { passive: true });
          window.addEventListener('resize', onScroll);
          update();
        });
      }, { threshold: 0, rootMargin: '0px 0px -12% 0px' });
      io.observe(card);
    }

    // Desk-lamp glow that follows the pointer over the paper.
    card.addEventListener('pointermove', perFrame(function (e) {
      var b = card.getBoundingClientRect();
      card.style.setProperty('--mx', (e.clientX - b.left) + 'px');
      card.style.setProperty('--my', (e.clientY - b.top) + 'px');
    }), { passive: true });

    return { open: open, ink: ink };
  }

  /* ---------- Founders' note drone intro (plays once, time-driven) ----------
     <section data-drone> > .drone-stage > canvas.drone-canvas + .drone-hint + .founders
     When the section is mostly on screen it plays once over ~7s (fractions of the run):
       0    – .45  a drone flies at the screen from the upper right, rotors spinning, dust streaking past
       .45  – .60  it hits the glass: crisp flash, lens flare, shockwave ripples, camera shake
       .50  – .68  the founders' note pulls back into view (scale down, blur clears)
       .68  – .95  the letter inks in word by word, then it is signed and sealed
     It then holds on the finished note; scrolling does not replay or reverse it.
     Only on wide screens where the whole note fits on one screen; otherwise the section is plain. */
  function droneFounders() {
    var section = $('[data-drone]');
    var heading = $('[data-fx-manual]');
    var founders = section && $('.founders', section);
    var canvas = section && $('.drone-canvas', section);
    var eligible = !!(section && founders && canvas && !reduce && 'IntersectionObserver' in window &&
      window.matchMedia && window.matchMedia('(min-width: 861px)').matches);
    // The note is shrunk to fit short screens (laptops); only skip it when it would get too small to read.
    if (eligible) {
      section.classList.add('drone-on');
      if (((window.innerHeight || 0) - 100) / founders.offsetHeight < 0.6) {
        section.classList.remove('drone-on');
        eligible = false;
      }
    }

    if (!eligible) {
      if (heading) heading.removeAttribute('data-fx-manual'); // normal on-view heading effect
      founderLetter(false);
      return;
    }

    var letter = founderLetter(true);
    var hint = $('.drone-hint', section);

    function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
    function easeOut(t) { return 1 - Math.pow(1 - t, 3); }

    // Dust specks at random depths: they rush past as you scroll (depth is tied to scroll, so it scrubs).
    var dust = [];
    for (var i = 0; i < 110; i++) {
      dust.push({ x: Math.random() * 2 - 1, y: Math.random() * 2 - 1, z: Math.random() });
    }

    function rrect(ctx, x, y, w, h, r) {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.arcTo(x + w, y, x + w, y + h, r);
      ctx.arcTo(x + w, y + h, x, y + h, r);
      ctx.arcTo(x, y + h, x, y, r);
      ctx.arcTo(x, y, x + w, y, r);
      ctx.closePath();
    }
    function glowDot(ctx, x, y, r, rgb, a) {
      var g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, 'rgba(' + rgb + ',' + a + ')');
      g.addColorStop(1, 'rgba(' + rgb + ',0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    }

    // Rotor: flattened disc (seen at an angle) with blurred spinning blades and a motor hub.
    function drawRotor(ctx, r, t, dir) {
      var rx = 92 * r.k, ry = 24 * r.k;
      ctx.save();
      ctx.translate(r.x, r.y - 16 * r.k);
      ctx.fillStyle = '#151a20';
      rrect(ctx, -9 * r.k, 0, 18 * r.k, 18 * r.k, 4 * r.k); ctx.fill();
      ctx.save();
      ctx.scale(1, ry / rx);
      var g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
      g.addColorStop(0, 'rgba(240,217,165,.12)');
      g.addColorStop(.75, 'rgba(255,255,255,.05)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(0, 0, rx, 0, Math.PI * 2); ctx.fill();
      ctx.lineCap = 'round';
      var a0 = t * 0.045 * dir;
      for (var j = 0; j < 7; j++) {
        var a = a0 - j * 0.11 * dir;
        ctx.strokeStyle = 'rgba(232,226,212,' + (0.38 * (1 - j / 7)).toFixed(3) + ')';
        ctx.lineWidth = Math.max(1, 8 - j) * r.k;
        ctx.beginPath();
        ctx.moveTo(-Math.cos(a) * rx * .95, -Math.sin(a) * rx * .95);
        ctx.lineTo(Math.cos(a) * rx * .95, Math.sin(a) * rx * .95);
        ctx.stroke();
      }
      ctx.restore();
      ctx.fillStyle = '#0d1116';
      ctx.beginPath(); ctx.ellipse(0, 0, 12 * r.k, 6 * r.k, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(217,185,120,.8)'; ctx.lineWidth = 1.5 * r.k; ctx.stroke();
      ctx.restore();
    }

    // The drone, in its own units (about 470 wide), seen slightly from the front and below.
    var ROTORS = [
      { x: -150, y: -48, k: .78 }, { x: 150, y: -48, k: .78 },  // rear pair (further away, smaller)
      { x: -180, y: 52, k: 1 }, { x: 180, y: 52, k: 1 }         // front pair
    ];
    function drawDrone(ctx, t) {
      ctx.lineCap = 'round';
      ROTORS.forEach(function (r) {  // arms, with a gold rim light along the top edge
        ctx.strokeStyle = '#1b2129'; ctx.lineWidth = 16 * r.k;
        ctx.beginPath(); ctx.moveTo(0, 4); ctx.lineTo(r.x, r.y); ctx.stroke();
        ctx.strokeStyle = 'rgba(217,185,120,.55)'; ctx.lineWidth = 2 * r.k;
        ctx.beginPath(); ctx.moveTo(0, 4 - 7 * r.k); ctx.lineTo(r.x, r.y - 7 * r.k); ctx.stroke();
      });
      drawRotor(ctx, ROTORS[0], t, 1);
      drawRotor(ctx, ROTORS[1], t, -1);

      // Body shell
      var g = ctx.createLinearGradient(0, -42, 0, 52);
      g.addColorStop(0, '#2c333d'); g.addColorStop(.45, '#141920'); g.addColorStop(1, '#06080b');
      rrect(ctx, -98, -42, 196, 94, 40);
      ctx.fillStyle = g; ctx.fill();
      var rim = ctx.createLinearGradient(0, -42, 0, 30);
      rim.addColorStop(0, 'rgba(240,217,165,.85)'); rim.addColorStop(1, 'rgba(240,217,165,0)');
      ctx.strokeStyle = rim; ctx.lineWidth = 2.2; ctx.stroke();
      ctx.fillStyle = 'rgba(217,185,120,.16)';
      rrect(ctx, -62, -30, 124, 14, 7); ctx.fill();

      // Camera gimbal + lens
      ctx.fillStyle = '#0a0c10';
      rrect(ctx, -36, 20, 72, 50, 20); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,.08)'; ctx.lineWidth = 1.5; ctx.stroke();
      var lens = ctx.createRadialGradient(-5, 40, 1, 0, 45, 19);
      lens.addColorStop(0, '#83a9d7'); lens.addColorStop(.45, '#1c2b3d'); lens.addColorStop(1, '#030406');
      ctx.fillStyle = lens;
      ctx.beginPath(); ctx.arc(0, 45, 19, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(217,185,120,.7)'; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,.9)';
      ctx.beginPath(); ctx.arc(-6, 39, 3.5, 0, Math.PI * 2); ctx.fill();

      // Status lights
      glowDot(ctx, -82, 10, 16, '240,217,165', .9);
      glowDot(ctx, 82, 10, 16, '131,169,215', .9);

      drawRotor(ctx, ROTORS[2], t, -1);
      drawRotor(ctx, ROTORS[3], t, 1);
    }

    // The note the drone carries: a small copy of the founders' note (two portraits + a letter),
    // drawn at the same proportions as the real section so the camera push can hand over to it.
    var NOTE_W = 300;                    // note width in drone units
    var CABLE = 95;                      // drop from the drone's belly to the note's top edge
    function drawNote(ctx, nw, nh, t) {
      var x = -nw / 2, y = -nh / 2;
      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,.55)'; ctx.shadowBlur = nw * 0.08; ctx.shadowOffsetY = nw * 0.03;
      var paper = ctx.createLinearGradient(x, y, x + nw, y + nh);
      paper.addColorStop(0, '#1d242d'); paper.addColorStop(1, '#11151a');
      rrect(ctx, x, y, nw, nh, nw * 0.012);
      ctx.fillStyle = paper; ctx.fill();
      ctx.restore();
      ctx.strokeStyle = 'rgba(217,185,120,.55)'; ctx.lineWidth = nw * 0.0025;
      rrect(ctx, x, y, nw, nh, nw * 0.012); ctx.stroke();

      // Mirror the real layout: photos on the left (5fr), letter on the right (7fr)
      var pad = nw * 0.035, innerW = nw - pad * 2, gap = innerW * 0.05;
      var leftW = (innerW - gap) * 5 / 12, rightW = (innerW - gap) * 7 / 12;
      var phW = (leftW - innerW * 0.014) / 2, phH = phW * 1.25;
      var top = y + (nh - phH - nh * 0.12) / 2;
      [0, 1].forEach(function (i) {
        var px = x + pad + i * (phW + innerW * 0.014), py = top + i * nh * 0.1;
        var g = ctx.createLinearGradient(px, py, px, py + phH);
        g.addColorStop(0, '#232b35'); g.addColorStop(1, '#151a20');
        rrect(ctx, px, py, phW, phH, nw * 0.01); ctx.fillStyle = g; ctx.fill();
        ctx.strokeStyle = 'rgba(217,185,120,.35)'; ctx.lineWidth = nw * 0.002; ctx.stroke();
        // simple head-and-shoulders silhouette
        ctx.fillStyle = 'rgba(217,185,120,.22)';
        ctx.beginPath(); ctx.arc(px + phW / 2, py + phH * 0.4, phW * 0.17, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.ellipse(px + phW / 2, py + phH * 0.85, phW * 0.32, phH * 0.2, 0, Math.PI, 0); ctx.fill();
        ctx.fillStyle = 'rgba(243,241,235,.75)';
        ctx.fillRect(px, py + phH + nh * 0.04, phW * 0.7, nh * 0.025);
      });
      var lx = x + pad + leftW + gap, ly = y + nh * 0.08, lw = rightW, lh = nh * 0.84;
      rrect(ctx, lx, ly, lw, lh, nw * 0.01); ctx.fillStyle = '#11151a'; ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,.08)'; ctx.lineWidth = nw * 0.002; ctx.stroke();
      var tx = lx + lw * 0.07, tw = lw * 0.86;
      ctx.fillStyle = 'rgba(217,185,120,.85)'; ctx.fillRect(tx, ly + lh * 0.12, tw * 0.25, lh * 0.025);
      ctx.fillStyle = 'rgba(243,241,235,.9)'; ctx.fillRect(tx, ly + lh * 0.2, tw * 0.75, lh * 0.075);
      ctx.fillStyle = 'rgba(217,185,120,.9)'; ctx.fillRect(tx, ly + lh * 0.29, tw * 0.75, lh * 0.008);
      ctx.fillStyle = 'rgba(155,159,165,.55)';
      [0.37, 0.46, 0.55].forEach(function (r, i) { ctx.fillRect(tx, ly + lh * r, tw * (0.82 - i * 0.06), lh * 0.03); });
      // signature squiggle
      ctx.strokeStyle = 'rgba(217,185,120,.9)'; ctx.lineWidth = nw * 0.003; ctx.lineCap = 'round';
      ctx.beginPath();
      for (var s = 0; s <= 20; s++) {
        var sx = tx + tw * 0.4 * s / 20, sy = ly + lh * 0.8 + Math.sin(s * 1.3) * lh * 0.03;
        if (s) ctx.lineTo(sx, sy); else ctx.moveTo(sx, sy);
      }
      ctx.stroke();
      glowDot(ctx, tx + tw * 0.9, ly + lh * 0.8, lh * 0.07, '217,185,120', .9);  // wax seal
    }

    var progress = 0, running = false, revealed = false;
    // The note's offsets ignore the transform this loop writes, so they only change on resize.
    var box = null;
    function noteBox() {
      if (!box) box = { x: founders.offsetLeft, y: founders.offsetTop, w: founders.offsetWidth, h: founders.offsetHeight };
      return box;
    }
    window.addEventListener('resize', function () { box = null; });
    // Time-driven: plays once, start to finish, when the section comes into view.
    var DURATION = 7000, startT = null, finished = false;
    function readProgress(t) {
      if (startT === null) startT = t;
      progress = clamp((t - startT) / DURATION);
    }
    function easeInOut(t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }

    var raf = 0;
    function frame(t) {
      raf = 0;
      if (!running && !finished) return;
      if (!finished) readProgress(t);
      var p = progress;
      var f = fitCanvas(canvas), ctx = f.ctx, W = f.w, H = f.h;
      ctx.clearRect(0, 0, W, H);

      var IMPACT = 0.42;
      var cx = W / 2, cy = H / 2 + 34;               // screen centre (below the header)

      // Where the real note sits (stage coordinates, untransformed layout box; cached, see below)
      var dom = noteBox();
      var NOTE_H = NOTE_W * dom.h / dom.w;
      var noteCY = 52 + CABLE + NOTE_H / 2;            // drone centre → note centre, in drone units

      // Camera shake right after impact; tied to scroll so it stays still when you stop.
      var shake = p > IMPACT && p < 0.56 ? 14 * Math.pow(1 - (p - IMPACT) / 0.14, 2) : 0;
      var shx = shake * Math.sin(p * 900), shy = shake * 0.7 * Math.cos(p * 1170);
      ctx.save();
      ctx.translate(shx, shy);

      // Warm studio glow + dust rushing past, cleared right after impact
      var back = 1 - clamp((p - IMPACT) / 0.07);
      if (back > 0) {
        glowDot(ctx, cx, cy, Math.max(W, H) * .55, '217,185,120', .10 * back);
        var speed = p * 2.4;
        ctx.lineCap = 'round';
        dust.forEach(function (d) {
          var depth = ((d.z - speed) % 1 + 1) % 1;
          var z = 0.06 + depth;
          var z2 = z + 0.05 + 0.15 * clamp(p / IMPACT);
          var x1 = cx + d.x * W * 0.12 / z, y1 = cy + d.y * H * 0.12 / z;
          var x2 = cx + d.x * W * 0.12 / z2, y2 = cy + d.y * H * 0.12 / z2;
          ctx.strokeStyle = 'rgba(240,217,165,' + ((1 - depth) * 0.35 * back).toFixed(3) + ')';
          ctx.lineWidth = Math.max(.6, 1.8 * (1 - depth));
          ctx.beginPath(); ctx.moveTo(x2, y2); ctx.lineTo(x1, y1); ctx.stroke();
        });
      }

      // Flight: the note (not the drone) is what lines up with the centre and hits the glass.
      var a = clamp(p / IMPACT);
      var z = 12 - 11 * Math.pow(a, 1.8);              // depth: 12 far away → 1 at the glass
      var far = (z - 1) / 11;
      var S1 = Math.min(W * 0.4 / NOTE_W, H * 0.42 / NOTE_H);   // scale when the note touches the glass
      var S = S1 / z;
      var ax = cx + W * 0.32 * far, ay = cy - H * 0.12 * far;    // note centre on screen
      var bank = -0.2 * far + Math.sin(t / 430) * 0.012 * (1 - a);
      var swing = Math.sin(t / 520) * 0.09 * (1 - a) + 0.05 * far;  // the note sways under the drone

      // Where the camera ends up: the real note, scaled down if the screen is too short for it
      var fit = Math.min(1, (H - 68 - 32) / dom.h);
      var end = { w: dom.w * fit, h: dom.h * fit };
      end.x = dom.x + (dom.w - end.w) / 2;
      end.y = 68 + (H - 68 - end.h) / 2;

      // Camera push into the note after impact
      var k = easeInOut(clamp((p - 0.46) / 0.2));
      var nw0 = NOTE_W * S1, nh0 = NOTE_H * S1;
      var curW = nw0 + (end.w - nw0) * k, curH = nh0 + (end.h - nh0) * k;
      var curX = (cx - nw0 / 2) + (end.x - (cx - nw0 / 2)) * k;
      var curY = (cy - nh0 / 2) + (end.y - (cy - nh0 / 2)) * k;

      // Drone + cables (it lets go and climbs away after the hit)
      var droneAlpha = p <= IMPACT ? Math.min(1, a * 6) : 1 - clamp((p - IMPACT) / 0.06);
      var lift = p > IMPACT ? (p - IMPACT) / 0.06 : 0;
      if (droneAlpha > 0) {
        ctx.save();
        ctx.translate(ax, ay);
        ctx.rotate(bank);
        ctx.scale(S, S);
        // cables from the belly to the note's top corners (they go slack as the drone climbs)
        // the note swings about the middle of its top edge, so its top corners move with the swing
        var hang = function (sideX) {
          return [sideX * Math.cos(swing), -NOTE_H / 2 + sideX * Math.sin(swing)];
        };
        ctx.globalAlpha = droneAlpha * (1 - clamp(lift * 1.5));
        ctx.strokeStyle = 'rgba(217,185,120,.8)'; ctx.lineWidth = 1.6;
        [-1, 1].forEach(function (side) {
          var tip = hang(side * NOTE_W * 0.3);
          ctx.beginPath(); ctx.moveTo(side * 40, -noteCY + 60); ctx.lineTo(tip[0], tip[1]); ctx.stroke();
        });
        ctx.globalAlpha = droneAlpha;
        ctx.translate(0, -noteCY - lift * 260);
        drawDrone(ctx, t);
        ctx.restore();
      }

      // The note itself: flies in hanging under the drone, then the camera pushes into it
      var noteAlpha = (p <= IMPACT ? Math.min(1, a * 6) : 1) * (1 - clamp((k - 0.55) / 0.3));
      if (noteAlpha > 0) {
        ctx.save();
        ctx.globalAlpha = noteAlpha;
        if (p <= IMPACT) {
          ctx.translate(ax, ay);
          ctx.rotate(bank);
          ctx.scale(S, S);
          ctx.translate(0, -NOTE_H / 2); ctx.rotate(swing); ctx.translate(0, NOTE_H / 2);
          drawNote(ctx, NOTE_W, NOTE_H, t);
        } else {
          ctx.translate(curX + curW / 2, curY + curH / 2);
          drawNote(ctx, curW, curH, t);
        }
        ctx.restore();
      }

      // Impact: crisp flash, anamorphic streak + flare ghosts, then shockwave rings on the glass
      if (p > IMPACT) {
        var flash = 1 - clamp((p - IMPACT) / 0.05);
        if (flash > 0) {
          glowDot(ctx, cx, cy, Math.max(W, H) * 0.9, '255,244,220', 0.6 * flash);
          ctx.save();
          ctx.translate(cx, cy); ctx.scale(1, 0.018);
          glowDot(ctx, 0, 0, W * 0.75, '240,217,165', 0.9 * flash);
          ctx.restore();
          [[-0.55, 60, '131,169,215'], [0.35, 34, '240,217,165'], [0.75, 90, '217,185,120'], [1.15, 22, '131,169,215']].forEach(function (gh) {
            glowDot(ctx, cx + W * 0.28 * gh[0], cy + H * 0.2 * gh[0], gh[1], gh[2], 0.3 * flash);
          });
        }
        var q = clamp((p - IMPACT) / 0.16);
        var maxR = Math.hypot(W, H) * 0.6;
        for (var r = 0; r < 4; r++) {
          var rq = q - r * 0.12;
          if (rq <= 0) continue;
          var rad = easeOut(rq) * maxR;
          var al = (1 - rq) * 0.45;
          if (al <= 0) continue;
          var ring = ctx.createRadialGradient(cx, cy, Math.max(0, rad - 16), cx, cy, rad + 16);
          ring.addColorStop(0, 'rgba(255,240,205,0)');
          ring.addColorStop(.5, 'rgba(255,240,205,' + al.toFixed(3) + ')');
          ring.addColorStop(1, 'rgba(255,240,205,0)');
          ctx.fillStyle = ring;
          ctx.beginPath(); ctx.arc(cx, cy, rad + 16, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = 'rgba(131,169,215,' + (al * 0.6).toFixed(3) + ')';
          ctx.lineWidth = 1;
          ctx.beginPath(); ctx.arc(cx, cy, rad + 5, 0, Math.PI * 2); ctx.stroke();
        }
      }
      ctx.restore();

      // The real note takes over from the drawn one, exactly on top of it, as the camera arrives
      var show = clamp((k - 0.45) / 0.35);
      var sc = curW / dom.w;
      founders.style.opacity = show;
      founders.style.transform = show > 0 && (k < 1 || fit < 1)
        ? 'translate(' + (curX - dom.x + shx).toFixed(1) + 'px,' + (curY - dom.y + shy).toFixed(1) + 'px) scale(' + sc.toFixed(4) + ')'
        : 'none';
      if (!revealed && k > 0.8) {
        revealed = true;
        letter && letter.open();
        if (heading) playFx(heading);
      }
      if (hint) hint.style.opacity = 1 - clamp(p / 0.1);
      if (letter) letter.ink((p - 0.7) / 0.25);

      if (p >= 1) { finished = true; running = false; return; } // played once: hold the final frame
      raf = requestAnimationFrame(frame);
    }

    // Redraw the final frame if the layout changes after it has played.
    window.addEventListener('resize', function () {
      if (finished && !raf) raf = requestAnimationFrame(frame);
    });

    // Start once the section is mostly on screen; it then plays through on its own.
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.intersectionRatio >= 0.6 && !running && !finished) {
          running = true;
          io.disconnect();
          if (!raf) raf = requestAnimationFrame(frame);
        }
      });
    }, { threshold: [0, 0.6] });
    io.observe(section);
  }

  /* ---------- Workshops card ring ----------
     On wide screens the workshop cards are set in a 3D ring that spins around a vertical axis.
     Hovering the cards stops it. Narrow screens keep the sliding strip. */
  var keyring = { on: false, angle: 0 };
  function keychain() {
    var marquee = $('.events-marquee');
    var cards = marquee ? $$('.events-track .event', marquee) : [];
    if (!marquee || cards.length < 3 || reduce || !window.matchMedia('(min-width: 1000px)').matches) return;
    marquee.classList.add('is-ring');
    keyring.on = true;

    // A wide circle with the cards close together needs more cards around it: repeat the
    // workshop cards (copies are hidden from screen readers) until there are 16.
    var track = $('.events-track', marquee);
    var originals = cards.slice();
    while (cards.length < 16) {
      var copy = originals[cards.length % originals.length].cloneNode(true);
      copy.setAttribute('aria-hidden', 'true');
      track.appendChild(copy);
      cards.push(copy);
    }

    var n = cards.length, step = 360 / n;
    // Ring radius: just wide enough that neighbouring cards sit about 20px apart
    var R = (300 / 2 + 10) / Math.tan(Math.PI / n);
    var SPEED = 360 / 120;                             // degrees per second: one full turn every 120s
    var last = 0, running = false;

    function place() {
      cards.forEach(function (card, i) {
        var a = i * step + keyring.angle;
        var cos = Math.cos(a * Math.PI / 180);
        // push the ring back by R so the front card sits at its normal size
        card.style.transform = 'translateZ(' + (-R).toFixed(1) + 'px) rotateY(' + a.toFixed(2) + 'deg) translateZ(' + R.toFixed(1) + 'px)';
        card.style.opacity = (0.3 + 0.7 * Math.max(0, cos)).toFixed(3);
        card.style.zIndex = String(Math.round(100 + cos * 100));
        // clickable whenever it faces you (cards turned away are hidden, so they must not catch clicks)
        card.style.pointerEvents = cos > 0.02 ? 'auto' : 'none';
      });
    }
    var raf = 0;
    function frame(t) {
      raf = 0;
      if (!running) return;
      var dt = last ? Math.min(0.1, (t - last) / 1000) : 0;
      last = t;
      // Paused on hover / during the card drop: nothing moves, so skip the style writes.
      if (!marquee.matches(':hover') && !marquee.classList.contains('is-dropping') && dt) {
        keyring.angle -= SPEED * dt;  // negative = front card moves left
        place();
      }
      raf = requestAnimationFrame(frame);
    }
    place();

    // Only turn while the cards are on screen (one loop at most, cancelled on exit).
    new IntersectionObserver(function (entries) {
      running = entries[entries.length - 1].isIntersecting;
      if (running && !raf) { last = 0; raf = requestAnimationFrame(frame); }
      else if (!running && raf) { cancelAnimationFrame(raf); raf = 0; }
    }, { threshold: 0 }).observe(marquee);
  }

  /* ---------- Program cards: "Learn more" makes the other cards fall away ----------
     The chosen card lifts and glows; every other card tips over and drops off the screen
     (each with its own tilt and timing), then the program page opens. Ctrl/Cmd/middle clicks
     and reduced motion open the link normally. */
  function programDrop() {
    if (reduce) return;
    $$('#program-grid').forEach(dropGrid);
  }
  function dropGrid(grid) {
    var busy = false;
    grid.addEventListener('click', function (e) {
      var link = e.target.closest && e.target.closest('.btn-sweep');
      if (!link || busy || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
      var chosen = link.closest('.program');
      var others = $$('.program', grid).filter(function (c) { return c !== chosen; });
      if (!chosen || !others.length) return;
      e.preventDefault();
      busy = true;
      chosen.classList.add('is-chosen');
      others.forEach(function (card, i) {
        var dir = Math.random() < 0.5 ? -1 : 1;
        card.style.setProperty('--fall-rot', (dir * (14 + Math.random() * 22)).toFixed(1) + 'deg');
        card.style.setProperty('--fall-x', (dir * (20 + Math.random() * 60)).toFixed(0) + 'px');
        card.style.setProperty('--fall-delay', Math.min(140, i * 40 + Math.random() * 30).toFixed(0) + 'ms');
        card.classList.add('is-falling');
      });
      // Fall is 380ms + ≤140ms stagger: open the page as the last card leaves.
      setTimeout(function () { window.location.href = link.href; }, 540);
    });
    // Coming back with the browser's Back button: put the cards back.
    window.addEventListener('pageshow', function (ev) {
      if (!ev.persisted) return;
      busy = false;
      $$('.program', grid).forEach(function (c) { c.classList.remove('is-falling', 'is-chosen'); });
    });
  }

  /* ---------- Workshop cards: the same fall when a card is clicked ----------
     Works on the 3D ring and on the sliding strip (both pause meanwhile). If the card holds a
     link, that page opens after the fall; otherwise the cards rise back into place. */
  function workshopDrop() {
    var marquee = $('.events-marquee');
    if (!marquee || reduce) return;
    var busy = false;
    marquee.addEventListener('click', function (e) {
      var chosen = e.target.closest && e.target.closest('.event');
      if (!chosen || busy || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
      var link = chosen.querySelector('a[href]');
      var others = $$('.event', marquee).filter(function (c) { return c !== chosen; });
      e.preventDefault();
      busy = true;
      marquee.classList.add('is-dropping');
      chosen.classList.add('is-chosen');
      others.forEach(function (card, i) {
        var dir = Math.random() < 0.5 ? -1 : 1;
        card.style.setProperty('--fall-rot', (dir * (14 + Math.random() * 22)).toFixed(1) + 'deg');
        card.style.setProperty('--fall-x', (dir * (20 + Math.random() * 60)).toFixed(0) + 'px');
        card.style.setProperty('--fall-delay', Math.min(140, (i % 6) * 28 + Math.random() * 30).toFixed(0) + 'ms');
        card.classList.add('is-falling');
      });
      if (link) { setTimeout(function () { window.location.href = link.href; }, 540); return; }
      // No page to open yet: after a short beat, the fallen cards rise back and everything carries on.
      setTimeout(function () {
        others.forEach(function (c) { c.classList.remove('is-falling'); c.classList.add('is-returning'); });
        chosen.classList.remove('is-chosen');
        setTimeout(function () {
          others.forEach(function (c) { c.classList.remove('is-returning'); });
          marquee.classList.remove('is-dropping');
          busy = false;
        }, 560);
      }, 900);
    });
    // Coming back with the browser's Back button: the page is restored mid-fall, so put
    // every card back and let the ring turn again.
    window.addEventListener('pageshow', function (ev) {
      if (!ev.persisted) return;
      busy = false;
      marquee.classList.remove('is-dropping');
      $$('.event', marquee).forEach(function (c) { c.classList.remove('is-falling', 'is-chosen', 'is-returning'); });
    });
  }

  /* ---------- Pause CSS loops (marquees, tickers, story columns) while off screen ----------
     .is-offscreen sets animation-play-state: paused (css/styles.css), so the compositor stops
     ticking loops nobody can see. Hover-pause and reduced motion are handled in CSS. */
  function pauseOffscreen() {
    if (reduce || !('IntersectionObserver' in window)) return;
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { e.target.classList.toggle('is-offscreen', !e.isIntersecting); });
    }, { rootMargin: '100px 0px' });
    $$('.marquee, .company-marquee, .ticker, .events-marquee, .stories-col').forEach(function (el) { io.observe(el); });
  }

  function boot() {
    pauseOffscreen();
    header();
    programDrop();
    workshopDrop();
    keychain();
    droneFounders();
    reveals();
    astrolabe();
    glows();
    accordion();
    tiltCards();
    stackWay();
    wayVisual();
    riseCards();
    videoModal();
    scrollParticles();
    playSplash().then(particleHeadline);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
