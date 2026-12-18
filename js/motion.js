/**
 * Kawonia — High-FPS Living Motion Engine
 * Uses pre-rendered offscreen sprite caches (drawImage instead of per-frame Path2D),
 * adaptive device scaling, visibility pausing, offscreen culling, and GPU-only transforms
 * so animations stay locked at 60-120 FPS across desktop, laptop, and mobile devices.
 */
(function () {
  "use strict";
  if (window.__kawoniaMotion) return;
  window.__kawoniaMotion = true;

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  var isCoarse = window.matchMedia("(pointer: coarse)").matches;
  var body = document.body;
  var root = document.documentElement;
  var isGreen = body.classList.contains("theme-green");
  var TAU = Math.PI * 2;
  var hasIO = "IntersectionObserver" in window;

  function rand(a, b) { return a + Math.random() * (b - a); }
  function pick(arr) { return arr[(Math.random() * arr.length) | 0]; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  root.classList.add("js-motion");

  /* ------------------------------------------------------------------
     Brand vector paths (official Kawonia flower + coffee bean)
     ------------------------------------------------------------------ */
  var FLOWER_D = "M5034.03 107.94c999.42,0 1809.58,810.16 1809.58,1809.58 0,96.19 -7.46,190.64 -21.96,282.82 -21.25,135.24 31.51,262.3 142.37,342.71 2.49,1.84 4.98,3.61 7.47,5.45 110.77,80.88 248.26,91.96 370.59,29.75 83.37,-42.41 171.23,-78.87 263.12,-108.71 950.6,-308.64 1971.34,211.72 2279.98,1162.32 308.63,950.6 -211.7,1971.36 -1162.33,2280 -91.38,29.67 -183.41,51.71 -275.45,66.38 -135.31,21.63 -239.93,111.27 -282.02,241.61 -1.03,3.21 -2.08,6.34 -3.11,9.55 -42.5,130.19 -10.58,264.15 86.09,361.13 65.43,65.66 126.66,137.16 182.87,214.38 588.08,808.06 409.71,1939.92 -398.35,2528.02 -808.08,588.11 -1939.85,409.72 -2527.95,-398.34 -57,-78.25 -106.79,-159.61 -149.43,-243.14 -62.36,-122.02 -179.97,-193.85 -316.97,-193.68 -3.06,0 -6.1,0 -9.14,0 -137.01,-0.17 -254.46,71.66 -316.82,193.68 -42.64,83.61 -92.43,164.89 -149.43,243.14 -588.1,808.06 -1719.87,986.45 -2527.95,398.34 -808.16,-588.1 -986.43,-1719.96 -398.35,-2528.02 56.28,-77.29 117.54,-148.79 182.87,-214.38 96.76,-97.08 128.66,-231.03 86.09,-361.2 -1.03,-3.21 -2.01,-6.35 -3.04,-9.55 -42.16,-130.34 -146.78,-219.91 -282.09,-241.54 -91.96,-14.67 -184.07,-36.71 -275.45,-66.38 -950.63,-308.64 -1470.96,-1329.4 -1162.33,-2280 308.64,-950.6 1329.38,-1470.96 2279.98,-1162.32 91.89,29.84 179.66,66.3 263.12,108.71 122.25,62.21 259.73,51.13 370.52,-29.75 2.56,-1.84 5.05,-3.61 7.54,-5.45 110.79,-80.41 163.62,-207.47 142.37,-342.71 -14.5,-92.18 -22.04,-186.63 -22.04,-282.82 0,-999.42 810.24,-1809.58 1809.65,-1809.58z";
  var BEAN_D = "M5749.43 9691.37c-794.94,258.54 -1586.94,291.72 -2315.58,134.52 -277.2,-59.94 -493.68,-212.7 -642.84,-453.72 -149.16,-240.78 -189.54,-502.68 -119.58,-777.48 113.16,-444.84 287.4,-873.96 519,-1275 440.4,-763.02 1072.56,-1397.22 1836,-1837.8l34.8 -20.16 -0.66 -0.96c913.02,-534.72 1672.2,-1296.12 2201.7,-2212.92 305.52,-529.26 527.82,-1099.14 662.52,-1689.72 17.1,-74.94 70.92,-130.44 145.32,-149.7 74.58,-19.5 148.56,2.58 200.22,59.88 497.1,551.16 861.9,1250.7 1034.58,2064.78 548.76,2584.14 -1043.04,5341.2 -3555.48,6158.28zm-4508.22 -1135.68c-496.68,-550.98 -861.3,-1250.46 -1034.16,-2064.36 -548.58,-2584.2 1043.22,-5341.2 3555.42,-6158.1 795.42,-258.72 1587.6,-291.9 2316.42,-134.28 277.02,59.7 493.5,212.64 642.66,453.66 149.16,241.02 189.36,503.1 119.4,777.72 -113.4,444.6 -287.88,873.6 -519.24,1274.4 -433.98,751.38 -1053.24,1378.5 -1800.84,1818.54l-0.36 -0.84 -34.8 20.1c-928.44,536.1 -1699.74,1305.54 -2235.84,2234.04 -305.52,529.26 -528.24,1098.72 -663.12,1689.3 -17.28,75.18 -70.98,130.62 -145.32,149.94 -74.58,19.26 -148.56,-2.82 -200.22,-60.12z";

  var SHAPES = {
    petal: { path: null, cx: 5040, cy: 4886, unit: 10080 },
    bean: { path: null, cx: 4757, cy: 5009, unit: 10017 },
  };
  try {
    SHAPES.petal.path = new Path2D(FLOWER_D);
    SHAPES.bean.path = new Path2D(BEAN_D);
  } catch (err) {
    /* Path2D unsupported */
  }

  var AMBIENT_PALETTE = isGreen
    ? { petal: ["#f4ece2", "#e2c8a3", "#f0b7ad", "#c9a16f"], bean: ["#e2c8a3", "#c9a16f"] }
    : { petal: ["#044838", "#0b6b52", "#c9a16f", "#d79489"], bean: ["#5c3a24", "#3d2719"] };
  var FX_PALETTE = isGreen
    ? { petal: ["#f4ece2", "#e2c8a3", "#f2b7ad", "#c9a16f"], bean: ["#e2c8a3"] }
    : { petal: ["#044838", "#0b7a5c", "#c9a16f", "#df9a8f"], bean: ["#4a2f1f", "#6b4630"] };

  /* Pre-render crisp offscreen bitmap sprites once so drawing is 50-100x faster */
  var SPRITE_SIZE = 72;
  var SPRITE_CACHE = Object.create(null);

  function getSprite(kind, color) {
    var key = kind + "|" + color;
    if (SPRITE_CACHE[key]) return SPRITE_CACHE[key];

    var c = document.createElement("canvas");
    c.width = SPRITE_SIZE;
    c.height = SPRITE_SIZE;
    var sctx = c.getContext("2d");
    var sh = SHAPES[kind];
    if (sctx) {
      sctx.fillStyle = color;
      sctx.translate(SPRITE_SIZE / 2, SPRITE_SIZE / 2);
      var scale = (SPRITE_SIZE * 0.84) / sh.unit;
      sctx.scale(scale, scale);
      if (sh.path) {
        sctx.translate(-sh.cx, -sh.cy);
        sctx.fill(sh.path, "evenodd");
      } else {
        sctx.beginPath();
        sctx.arc(0, 0, sh.unit * 0.42, 0, TAU);
        sctx.fill();
      }
    }
    SPRITE_CACHE[key] = c;
    return c;
  }

  function drawParticle(ctx, p, alpha) {
    var half = p.size * 0.58;
    var cos = Math.cos(p.rot);
    var sin = Math.sin(p.rot);
    var flip = 0.28 + 0.72 * Math.abs(Math.cos(p.flip));
    ctx.setTransform(
      DPR * cos * flip,
      DPR * sin * flip,
      -DPR * sin,
      DPR * cos,
      DPR * p.x,
      DPR * p.y
    );
    ctx.globalAlpha = alpha;
    ctx.drawImage(p.sprite, -half, -half, half * 2, half * 2);
  }

  /* ------------------------------------------------------------------
     1. Branded page transitions (release veil GPU layer after enter)
     ------------------------------------------------------------------ */
  (function initPageTransitions() {
    function markVeilIdle() {
      if (!body.classList.contains("is-leaving")) {
        body.classList.add("veil-idle");
      }
    }

    if (reduceMotion) {
      markVeilIdle();
    } else {
      window.setTimeout(markVeilIdle, 750);
    }

    window.addEventListener("pageshow", function (e) {
      if (e.persisted) {
        body.classList.remove("is-leaving");
        markVeilIdle();
      }
    });
    if (reduceMotion) return;

    document.addEventListener("click", function (e) {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      var a = e.target.closest("a[href]");
      if (!a) return;
      if (a.target && a.target !== "_self") return;
      if (a.hasAttribute("download")) return;
      var raw = a.getAttribute("href") || "";
      if (/^(tel:|mailto:|#|javascript:)/i.test(raw)) return;
      var url;
      try { url = new URL(a.href, window.location.href); } catch (err) { return; }
      if (url.origin !== window.location.origin) return;
      if (url.pathname === window.location.pathname && url.search === window.location.search) return;
      e.preventDefault();
      body.classList.remove("veil-idle");
      body.classList.add("is-leaving");
      window.setTimeout(function () { window.location.href = url.href; }, 380);
    });
  })();

  /* ------------------------------------------------------------------
     2. Interactive Atmosphere Switcher
     ------------------------------------------------------------------ */
  (function initAtmosphereSwitcher() {
    var switcher = document.querySelector("[data-mood-switcher]");
    var bgImg = document.querySelector(".page-bg img");
    if (!switcher || !bgImg) return;

    var script = document.querySelector('script[src*="js/motion.js"]');
    var base = script ? script.getAttribute("src").replace(/js\/motion\.js$/, "") : "";

    switcher.querySelectorAll("[data-mood-bg]").forEach(function (btn) {
      btn.addEventListener("click", function (e) {
        var nextBg = btn.dataset.moodBg;
        var nextNote = btn.dataset.moodNote || "";
        if (!nextBg) return;

        switcher.querySelectorAll("[data-mood-bg]").forEach(function (b) {
          var active = b === btn;
          b.classList.toggle("is-active", active);
          b.setAttribute("aria-pressed", active ? "true" : "false");
        });

        bgImg.style.opacity = "0.28";
        window.setTimeout(function () {
          bgImg.src = base + nextBg.replace(/^\/+/, "");
          bgImg.style.opacity = "1";
        }, 200);

        var noteEl = document.querySelector("[data-mood-caption]");
        if (noteEl && nextNote) noteEl.textContent = nextNote;

        if (window.KawoniaMotion && e.clientX) {
          window.KawoniaMotion.burst(e.clientX, e.clientY, 14, true);
        }
      });
    });
  })();

  /* ------------------------------------------------------------------
     3. Split-text headline reveals (zero filter blur -> 100% GPU compositor)
     ------------------------------------------------------------------ */
  function splitHeading(el, baseDelay) {
    if (el.dataset.splitDone || el.children.length) return;
    var text = (el.textContent || "").trim();
    if (!text) return;
    el.dataset.splitDone = "1";
    el.setAttribute("aria-label", text);
    el.textContent = "";
    text.split(/\s+/).forEach(function (word, i) {
      var outer = document.createElement("span");
      outer.className = "split-word";
      outer.setAttribute("aria-hidden", "true");
      var inner = document.createElement("span");
      inner.className = "split-inner";
      inner.textContent = word;
      inner.style.transitionDelay = (baseDelay + i * 0.055).toFixed(3) + "s";
      outer.appendChild(inner);
      el.appendChild(outer);
      el.appendChild(document.createTextNode(" "));
    });
    el.classList.add("is-split");
  }

  (function initSplitHeadings() {
    var heads = Array.from(document.querySelectorAll(
      ".hero-card h1, .page-intro h1, .news-spotlight h1, .section-header h2, .world-tile h2, .configurator-card h2, .story-section h2"
    ));
    if (!heads.length) return;
    var vh = window.innerHeight;
    // Batch all layout reads before DOM mutations
    var tops = heads.map(function (el) { return el.getBoundingClientRect().top; });
    heads.forEach(function (el, idx) {
      splitHeading(el, tops[idx] < vh ? 0.45 : 0.04);
    });
    if (!hasIO || reduceMotion) {
      heads.forEach(function (el) { el.classList.add("split-in"); });
      return;
    }

    var pending = new Set(heads);
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("split-in");
        pending.delete(entry.target);
        io.unobserve(entry.target);
      });
    }, { threshold: 0.01, rootMargin: "140px 0px 140px 0px" });
    heads.forEach(function (el) { io.observe(el); });

    function sweepHeadingsOnce() {
      if (!pending.size) return;
      var h = window.innerHeight;
      var visible = [];
      pending.forEach(function (el) {
        if (el.getBoundingClientRect().top < h * 1.1) visible.push(el);
      });
      visible.forEach(function (el) {
        el.classList.add("split-in");
        pending.delete(el);
        io.unobserve(el);
      });
    }
    window.addEventListener("load", sweepHeadingsOnce, { once: true });
    window.addEventListener("resize", sweepHeadingsOnce, { passive: true });
  })();

  /* ------------------------------------------------------------------
     4. Animated Number Count-Ups & Drawing Botanical SVG Paths
     ------------------------------------------------------------------ */
  (function initCountUpsAndSvgDraw() {
    var counters = document.querySelectorAll("[data-count-to]");
    var drawSvgs = document.querySelectorAll("[data-draw-svg]");

    function animateCount(el) {
      if (el.dataset.counted) return;
      el.dataset.counted = "1";
      var target = Number(el.dataset.countTo || 0);
      var decimals = Number(el.dataset.countDecimals || 0);
      var prefix = el.dataset.countPrefix || "";
      var suffix = el.dataset.countSuffix || "";
      function fmt(n) {
        if (decimals > 0) return n.toFixed(decimals).replace(".", ",");
        return String(Math.round(n));
      }
      if (reduceMotion) {
        el.textContent = prefix + fmt(target) + suffix;
        return;
      }
      var start = performance.now();
      var dur = 950;
      function step(now) {
        var t = Math.min(1, (now - start) / dur);
        var ease = 1 - Math.pow(1 - t, 3);
        el.textContent = prefix + fmt(target * ease) + suffix;
        if (t < 1) window.requestAnimationFrame(step);
      }
      window.requestAnimationFrame(step);
    }

    if (!hasIO) {
      counters.forEach(animateCount);
      drawSvgs.forEach(function (s) { s.classList.add("is-drawn"); });
      return;
    }

    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        if (entry.target.hasAttribute("data-count-to")) animateCount(entry.target);
        if (entry.target.hasAttribute("data-draw-svg")) entry.target.classList.add("is-drawn");
        io.unobserve(entry.target);
      });
    }, { threshold: 0.2 });

    counters.forEach(function (el) { io.observe(el); });
    drawSvgs.forEach(function (el) { io.observe(el); });
  })();

  /* ------------------------------------------------------------------
     5. Card reveals (GPU-only transform + opacity, self-detaching scroll sweep)
     ------------------------------------------------------------------ */
  function revealCardNode(card, delayIdx) {
    if (card.classList.contains("in-view")) return;
    card.style.setProperty("--rd", ((delayIdx || 0) * 0.065).toFixed(3) + "s");
    card.classList.add("in-view");
    window.setTimeout(function () {
      card.classList.add("reveal-done");
      card.style.removeProperty("--rd");
    }, 900 + (delayIdx || 0) * 65);
  }

  function initCardReveals(scope) {
    var cards = Array.from((scope || document).querySelectorAll(
      ".gallery-card:not(.reveal-card), .world-tile:not(.reveal-card), .widget-card:not(.reveal-card), .loyalty-card:not(.reveal-card), .contact-card:not(.reveal-card), .configurator-card:not(.reveal-card), .form-shell:not(.reveal-card), .craft-step:not(.reveal-card), .signature-card:not(.reveal-card), .reviews-overview:not(.reveal-card), .review-card:not(.reveal-card)"
    ));
    if (!cards.length) return;
    if (!hasIO || reduceMotion) return;

    cards.forEach(function (card) { card.classList.add("reveal-card"); });
    var pending = new Set(cards);

    var io = new IntersectionObserver(function (entries) {
      var batch = 0;
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        revealCardNode(entry.target, batch++);
        pending.delete(entry.target);
        io.unobserve(entry.target);
      });
    }, { threshold: 0.01, rootMargin: "140px 0px 140px 0px" });
    cards.forEach(function (card) { io.observe(card); });

    function sweepCardsOnce() {
      if (!pending.size) return;
      var h = window.innerHeight;
      var visible = [];
      pending.forEach(function (card) {
        if (card.getBoundingClientRect().top < h * 1.1) visible.push(card);
      });
      visible.forEach(function (card, idx) {
        revealCardNode(card, idx);
        pending.delete(card);
        io.unobserve(card);
      });
    }
    window.addEventListener("load", sweepCardsOnce, { once: true });
    window.addEventListener("resize", sweepCardsOnce, { passive: true });
  }
  initCardReveals();

  /* ------------------------------------------------------------------
     6. Menu price list stagger & live hover photo preview
     ------------------------------------------------------------------ */
  function indexMenuItems() {
    document.querySelectorAll(".menu-category").forEach(function (cat) {
      cat.querySelectorAll(".price-list li").forEach(function (li, i) {
        li.style.setProperty("--d", Math.min(i, 10));
      });
    });
  }
  (function initMenuStagger() {
    var boards = document.querySelectorAll(".menu-board");
    if (!boards.length) return;
    indexMenuItems();
    if (!hasIO || reduceMotion) {
      boards.forEach(function (b) { b.classList.add("menu-in"); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("menu-in");
        io.unobserve(entry.target);
      });
    }, { threshold: 0.06 });
    boards.forEach(function (b) { io.observe(b); });
  })();

  (function initMenuHoverPreview() {
    var card = document.querySelector("[data-menu-preview-card]");
    if (!card) return;
    var imgEl = card.querySelector("img");
    var titleEl = card.querySelector("[data-preview-title]");
    var noteEl = card.querySelector("[data-preview-note]");
    var script = document.querySelector('script[src*="js/motion.js"]');
    var base = script ? script.getAttribute("src").replace(/js\/motion\.js$/, "") : "";

    document.addEventListener("pointerenter", function (e) {
      var item = e.target && e.target.closest ? e.target.closest("[data-preview-img]") : null;
      if (!item) return;
      var src = item.dataset.previewImg;
      if (imgEl && src) imgEl.src = base + src.replace(/^\/+/, "");
      if (titleEl) titleEl.textContent = item.dataset.previewTitle || "";
      if (noteEl) noteEl.textContent = item.dataset.previewNote || "";
    }, true);
  })();

  /* ------------------------------------------------------------------
     7. Live Photo Preview in Bouquet Configurator (Kwiaciarnia)
     ------------------------------------------------------------------ */
  (function initConfiguratorPreview() {
    var previewImg = document.querySelector("[data-config-preview-img]");
    var widget = document.querySelector("[data-bouquet-configurator]");
    if (!previewImg || !widget) return;

    var script = document.querySelector('script[src*="js/motion.js"]');
    var base = script ? script.getAttribute("src").replace(/js\/motion\.js$/, "") : "";

    var map = {
      "Bukiet sezonowy": "images/aktualnosci/kwiaty-kawa-zielone.jpg",
      "Kompozycja w pudełku": "images/galeria/kompozycja-bursztynowe-roze.jpg",
      "Kompozycja w doniczce": "images/galeria/sukulenty-doniczka.jpg",
      "Wieniec / obręcz z mchem": "images/galeria/wieniec-kremowe-roze.jpg",
    };

    widget.querySelectorAll('[data-config-group="kind"] .choice-chip').forEach(function (chip) {
      chip.addEventListener("click", function () {
        var label = chip.dataset.label || "";
        var src = map[label];
        if (!src) return;
        previewImg.style.opacity = "0.35";
        window.setTimeout(function () {
          previewImg.src = base + src;
          previewImg.style.opacity = "1";
        }, 140);
      });
    });
  })();

  window.addEventListener("kawonia:cms-updated", function (e) {
    if (!e.detail) return;
    if (e.detail.key === "kawiarnia" || e.detail.key === "kwiaciarnia") indexMenuItems();
    if (e.detail.key === "galeria") initCardReveals();
  });

  /* ------------------------------------------------------------------
     8. Pop micro-animations on live counters (rAF instead of layout reflow)
     ------------------------------------------------------------------ */
  (function initPops() {
    if (!("MutationObserver" in window)) return;
    document.querySelectorAll("[data-loyalty-count], [data-config-price]").forEach(function (el) {
      var mo = new MutationObserver(function () {
        el.classList.remove("pop");
        window.requestAnimationFrame(function () {
          window.requestAnimationFrame(function () {
            el.classList.add("pop");
          });
        });
      });
      mo.observe(el, { childList: true, characterData: true, subtree: true });
    });
  })();

  if (reduceMotion) return;

  /* ------------------------------------------------------------------
     9. High-FPS Sprite-Cached Canvases + Tab Visibility Pause
     ------------------------------------------------------------------ */
  var ambCanvas = document.createElement("canvas");
  ambCanvas.className = "ambient-canvas";
  ambCanvas.setAttribute("aria-hidden", "true");
  var bgLayer = document.querySelector(".page-bg");
  if (bgLayer && bgLayer.parentNode) {
    bgLayer.parentNode.insertBefore(ambCanvas, bgLayer.nextSibling);
  } else {
    body.insertBefore(ambCanvas, body.firstChild);
  }

  var fxCanvas = document.createElement("canvas");
  fxCanvas.className = "fx-canvas";
  fxCanvas.setAttribute("aria-hidden", "true");
  body.appendChild(fxCanvas);

  var actx = ambCanvas.getContext("2d", { alpha: true });
  var fctx = fxCanvas.getContext("2d", { alpha: true });
  if (!actx || !fctx) return;

  var W = 0, H = 0, DPR = 1;
  var ambient = [];
  var fx = [];
  var mouse = { x: -9999, y: -9999, active: false };
  var pendingScroll = 0;
  var lastScrollY = window.scrollY || 0;
  var smoothVel = 0;
  var isTabVisible = !document.hidden;
  var rafId = 0;
  var last = performance.now();
  var slowFrameStreak = 0;

  function spawnAmbient(initial) {
    var kind = Math.random() < 0.62 ? "petal" : "bean";
    var color = pick(AMBIENT_PALETTE[kind]);
    var z = rand(0.5, 1.0);
    return {
      kind: kind,
      sprite: getSprite(kind, color),
      z: z,
      x: rand(-20, W + 20),
      y: initial ? rand(-H * 0.1, H) : rand(-60, -20),
      size: (kind === "petal" ? rand(16, 30) : rand(12, 19)) * (0.65 + z * 0.45),
      vx: rand(-0.12, 0.14),
      vy: rand(0.28, 0.66),
      sway: rand(0.45, 1.15),
      swaySpeed: rand(0.008, 0.016),
      phase: rand(0, TAU),
      rot: rand(0, TAU),
      vr: rand(-0.008, 0.008),
      spin: 0,
      flip: rand(0, TAU),
      vflip: rand(0.008, 0.022),
      alpha: rand(0.26, 0.45) * (0.65 + z * 0.35),
    };
  }

  function resize() {
    W = window.innerWidth;
    H = window.innerHeight;
    // Cap DPR for canvas particles so 4K/Retina & mobile GPUs stay locked at 60-120fps
    DPR = Math.min(isCoarse ? 1.25 : 1.5, window.devicePixelRatio || 1);
    [ambCanvas, fxCanvas].forEach(function (c) {
      c.width = Math.round(W * DPR);
      c.height = Math.round(H * DPR);
    });
    actx.setTransform(DPR, 0, 0, DPR, 0, 0);
    fctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    var maxParticles = isCoarse || W < 768 ? 12 : 24;
    var target = clamp(Math.round((W * H) / 52000), 8, maxParticles);
    while (ambient.length < target) ambient.push(spawnAmbient(true));
    if (ambient.length > target) ambient.length = target;
    parallaxDirty = true;
  }

  function spawnFx(x, y, opts) {
    var cap = isCoarse ? 45 : 80;
    if (fx.length >= cap) fx.shift();
    var kind = opts.kind || (Math.random() < 0.72 ? "petal" : "bean");
    var color = pick(FX_PALETTE[kind]);
    fx.push({
      sprite: getSprite(kind, color),
      x: x,
      y: y,
      vx: opts.vx,
      vy: opts.vy,
      g: opts.g,
      size: opts.size || rand(9, 15),
      alpha: opts.alpha || 0.78,
      life: 1,
      decay: opts.decay || rand(0.014, 0.022),
      rot: rand(0, TAU),
      vr: rand(-0.07, 0.07),
      flip: rand(0, TAU),
      vflip: rand(0.03, 0.07),
    });
  }

  function burst(x, y, count, strong) {
    var actual = isCoarse ? Math.min(count, 8) : count;
    for (var i = 0; i < actual; i++) {
      var ang = rand(0, TAU);
      var sp = rand(1.8, 4.6) * (strong ? 1.35 : 1);
      spawnFx(x, y, {
        vx: Math.cos(ang) * sp,
        vy: Math.sin(ang) * sp - 1.5,
        g: 0.11,
        size: rand(9, strong ? 18 : 14),
        alpha: 0.85,
        decay: rand(0.013, 0.022),
      });
    }
  }
  window.KawoniaMotion = { burst: burst };

  /* Cursor petal trail (desktop fine pointer only) */
  var TRAIL_ZONES = ".hero-stage, .page-intro, .world-tile, .news-photo, .marquee, .config-summary, .hero-showcase, .news-spotlight, .signature-card, .craft-step";
  var lastTrail = { x: 0, y: 0, t: 0 };

  if (finePointer) {
    window.addEventListener("pointermove", function (e) {
      if (e.pointerType === "touch") return;
      mouse.x = e.clientX;
      mouse.y = e.clientY;
      mouse.active = true;
      var now = performance.now();
      var dx = e.clientX - lastTrail.x;
      var dy = e.clientY - lastTrail.y;
      if (dx * dx + dy * dy > 850 && now - lastTrail.t > 52) {
        var zone = e.target && e.target.closest ? e.target.closest(TRAIL_ZONES) : null;
        if (zone) {
          spawnFx(e.clientX, e.clientY, {
            vx: rand(-0.5, 0.5) - dx * 0.01,
            vy: rand(-0.6, 0.12),
            g: 0.032,
            size: rand(8, 13),
            alpha: 0.58,
            decay: rand(0.014, 0.02),
          });
        }
        lastTrail.x = e.clientX;
        lastTrail.y = e.clientY;
        lastTrail.t = now;
      }
    }, { passive: true });

    document.addEventListener("pointerleave", function () {
      mouse.x = -9999;
      mouse.y = -9999;
      mouse.active = false;
    });
  }

  /* Click bursts on primary interactions */
  document.addEventListener("click", function (e) {
    var t = e.target.closest(".btn-primary, .nav-cta, .stamp-btn, .choice-chip, .filter-pill, .world-tile, .tile-cta, .copy-chip, .mood-pill");
    if (!t) return;
    var x = e.clientX, y = e.clientY;
    if (!x && !y) {
      var r = t.getBoundingClientRect();
      x = r.left + r.width / 2;
      y = r.top + r.height / 2;
    }
    var strong = t.classList.contains("stamp-reward") || t.classList.contains("btn-primary");
    burst(x, y, strong ? 16 : 10, strong);
  });

  window.addEventListener("scroll", function () {
    var y = window.scrollY || 0;
    pendingScroll += y - lastScrollY;
    lastScrollY = y;
  }, { passive: true });

  /* ------------------------------------------------------------------
     10. Cached-Layout Parallax (zero getBoundingClientRect during scroll!)
     ------------------------------------------------------------------ */
  var parallaxDirty = true;
  var parallaxEls = [];
  if (finePointer) {
    [
      [".hero-showcase img", 24],
      [".hero-showcase .steam", 24],
      [".world-tile-bg img", 20],
      [".news-photo img", 22],
      [".hero-watermark", -45],
      [".hero-floating-badge", -8],
    ].forEach(function (def) {
      document.querySelectorAll(def[0]).forEach(function (el) {
        parallaxEls.push({ el: el, box: el.parentElement, speed: def[1], top: 0, height: 0 });
      });
    });
  }

  function measureParallax() {
    if (!parallaxEls.length) return;
    var sy = window.scrollY || window.pageYOffset || 0;
    var rects = new Array(parallaxEls.length);
    for (var i = 0; i < parallaxEls.length; i++) {
      var box = parallaxEls[i].box;
      rects[i] = box ? box.getBoundingClientRect() : null;
    }
    for (var j = 0; j < parallaxEls.length; j++) {
      var r = rects[j];
      if (!r) continue;
      parallaxEls[j].top = r.top + sy;
      parallaxEls[j].height = r.height;
    }
    parallaxDirty = true;
  }

  function updateParallax(scrollY) {
    if (!parallaxEls.length) return;
    for (var i = 0; i < parallaxEls.length; i++) {
      var item = parallaxEls[i];
      if (!item.height) continue;
      var top = item.top - scrollY;
      var bottom = top + item.height;
      if (bottom < -80 || top > H + 80) continue;
      var center = top + item.height * 0.5;
      var prog = clamp((center - H * 0.5) / (H * 0.5 + item.height * 0.5), -1, 1);
      item.el.style.translate = "0 " + (-prog * item.speed).toFixed(1) + "px";
    }
  }

  /* ------------------------------------------------------------------
     11. GPU-Composited Marquee (WAAPI compositor loop + offscreen pause)
     ------------------------------------------------------------------ */
  var marquees = [];
  var marqueeContainer = document.querySelector(".marquee");
  var marqueeVisible = true;
  var supportsWaapi = typeof Element !== "undefined" && typeof Element.prototype.animate === "function";

  document.querySelectorAll("[data-marquee]").forEach(function (track) {
    var groups = Array.from(track.querySelectorAll(".marquee-group"));
    if (groups.length < 2) return;
    var dir = Number(track.dataset.marquee) || 1;
    var isAlt = Boolean(track.closest(".marquee-row--alt"));
    marquees.push({
      track: track,
      baseA: groups[0],
      baseB: groups[1],
      dir: dir,
      isAlt: isAlt,
      anim: null,
      rate: 1,
    });
  });

  function ensureMarqueeCoverageAndStart() {
    if (!marquees.length) return;
    var minHalfWidth = (W || window.innerWidth) + 160;
    // Batch measure first
    var widths = marquees.map(function (m) {
      return m.baseA.getBoundingClientRect().width;
    });
    marquees.forEach(function (m, idx) {
      var gw = widths[idx];
      if (!gw) return;
      var currentCount = m.track.children.length;
      var halfWidth = gw * (currentCount / 2);
      while (halfWidth < minHalfWidth && m.track.children.length < 12) {
        var c1 = m.baseA.cloneNode(true);
        var c2 = m.baseB.cloneNode(true);
        c1.setAttribute("aria-hidden", "true");
        c2.setAttribute("aria-hidden", "true");
        m.track.appendChild(c1);
        m.track.appendChild(c2);
        halfWidth += gw;
      }
      if (supportsWaapi && !m.anim) {
        m.track.classList.add("is-js");
        m.anim = m.track.animate(
          [
            { transform: "translate3d(0,0,0)" },
            { transform: "translate3d(-50%,0,0)" },
          ],
          {
            duration: m.isAlt ? 44000 : 34000,
            iterations: Infinity,
            easing: "linear",
            direction: m.dir < 0 ? "reverse" : "normal",
          }
        );
        if (!marqueeVisible) m.anim.pause();
      }
    });
  }

  if (marqueeContainer && hasIO) {
    new IntersectionObserver(function (entries) {
      marqueeVisible = entries[0].isIntersecting;
      for (var i = 0; i < marquees.length; i++) {
        var anim = marquees[i].anim;
        if (anim) {
          if (marqueeVisible) anim.play();
          else anim.pause();
        } else {
          marquees[i].track.style.animationPlayState = marqueeVisible ? "running" : "paused";
        }
      }
    }, { rootMargin: "120px 0px" }).observe(marqueeContainer);
  }

  function updateMarquees() {
    if (!finePointer || !marqueeVisible || !marquees.length) return;
    var vel = Math.abs(smoothVel);
    var targetRate = vel > 0.2 ? 1 + Math.min(1.6, vel * 0.11) : 1;
    for (var i = 0; i < marquees.length; i++) {
      var m = marquees[i];
      if (!m.anim) continue;
      if (Math.abs(targetRate - m.rate) >= 0.08 || (targetRate === 1 && m.rate !== 1)) {
        m.rate = targetRate;
        if (typeof m.anim.updatePlaybackRate === "function") {
          m.anim.updatePlaybackRate(targetRate);
        } else {
          m.anim.playbackRate = targetRate;
        }
      }
    }
  }

  /* ------------------------------------------------------------------
     12. Smooth 3D tilt (desktop fine pointer only, rAF-coalesced)
     ------------------------------------------------------------------ */
  if (finePointer) {
    document.querySelectorAll(".world-tile, .widget-card, .gallery-card, .loyalty-card, .config-summary, .contact-card, .signature-card, .craft-step, .review-card").forEach(function (el) {
      el.classList.add("tilt");
      var rect = null;
      var tiltRaf = 0;
      var lastPx = 0.5;
      var lastPy = 0.5;
      var strength = el.classList.contains("gallery-card") || el.classList.contains("world-tile") || el.classList.contains("signature-card") ? 0.9 : 0.5;

      function applyTilt() {
        tiltRaf = 0;
        if (!rect) return;
        el.style.setProperty("--rx", ((0.5 - lastPy) * 6 * strength).toFixed(2) + "deg");
        el.style.setProperty("--ry", ((lastPx - 0.5) * 8 * strength).toFixed(2) + "deg");
        el.style.setProperty("--mx", (lastPx * 100).toFixed(1) + "%");
        el.style.setProperty("--my", (lastPy * 100).toFixed(1) + "%");
      }

      el.addEventListener("pointerenter", function () {
        rect = el.getBoundingClientRect();
        el.classList.add("is-tilting");
      });
      el.addEventListener("pointermove", function (e) {
        if (!rect) rect = el.getBoundingClientRect();
        lastPx = (e.clientX - rect.left) / rect.width;
        lastPy = (e.clientY - rect.top) / rect.height;
        if (!tiltRaf) tiltRaf = window.requestAnimationFrame(applyTilt);
      }, { passive: true });
      el.addEventListener("pointerleave", function () {
        rect = null;
        if (tiltRaf) {
          window.cancelAnimationFrame(tiltRaf);
          tiltRaf = 0;
        }
        el.classList.remove("is-tilting");
        el.style.removeProperty("--rx");
        el.style.removeProperty("--ry");
      });
    });

    document.querySelectorAll(".btn-primary, .nav-cta").forEach(function (btn) {
      btn.classList.add("magnetic");
      var btnRect = null;
      var magRaf = 0;
      var lastDx = 0;
      var lastDy = 0;

      function applyMag() {
        magRaf = 0;
        if (!btnRect) return;
        btn.style.transform = "translate3d(" + (lastDx * 5).toFixed(1) + "px," + (lastDy * 3.5).toFixed(1) + "px,0)";
      }

      btn.addEventListener("pointerenter", function () {
        btnRect = btn.getBoundingClientRect();
      });
      btn.addEventListener("pointermove", function (e) {
        if (!btnRect) btnRect = btn.getBoundingClientRect();
        lastDx = (e.clientX - (btnRect.left + btnRect.width / 2)) / (btnRect.width / 2);
        lastDy = (e.clientY - (btnRect.top + btnRect.height / 2)) / (btnRect.height / 2);
        if (!magRaf) magRaf = window.requestAnimationFrame(applyMag);
      }, { passive: true });
      btn.addEventListener("pointerleave", function () {
        btnRect = null;
        if (magRaf) {
          window.cancelAnimationFrame(magRaf);
          magRaf = 0;
        }
        btn.style.transform = "";
      });
    });
  }

  /* ------------------------------------------------------------------
     13. Main animation loop (Adaptive FPS + Visibility Pause)
     ------------------------------------------------------------------ */
  function tick(now) {
    if (!isTabVisible) {
      rafId = 0;
      return;
    }

    var rawMs = now - last;
    last = now;

    // Adaptive fallback: if device drops below ~30fps consistently, trim ambient sprites
    if (rawMs > 34 && rawMs < 200) {
      slowFrameStreak++;
      if (slowFrameStreak > 16 && ambient.length > 6) {
        ambient.length = Math.max(6, Math.floor(ambient.length * 0.7));
        slowFrameStreak = 0;
      }
    } else {
      slowFrameStreak = 0;
    }

    var dt = rawMs > 0 ? Math.min(2, rawMs / 16.667) : 1;
    var sd = pendingScroll;
    pendingScroll = 0;
    smoothVel += (sd - smoothVel) * 0.14;
    if (Math.abs(smoothVel) < 0.02) smoothVel = 0;
    var wind = Math.sin(now * 0.00045) * 0.2;

    actx.setTransform(DPR, 0, 0, DPR, 0, 0);
    actx.globalAlpha = 1;
    actx.clearRect(0, 0, W, H);
    for (var i = 0; i < ambient.length; i++) {
      var p = ambient[i];
      p.phase += p.swaySpeed * dt;
      p.flip += p.vflip * dt;
      p.rot += (p.vr + p.spin) * dt;
      p.spin *= 0.96;
      p.x += (p.vx + wind + Math.sin(p.phase) * p.sway * 0.5) * dt * p.z;
      p.y += p.vy * dt * p.z - sd * 0.35 * p.z;

      if (mouse.active) {
        var dx = p.x - mouse.x;
        var dy = p.y - mouse.y;
        var d2 = dx * dx + dy * dy;
        if (d2 < 24000 && d2 > 1) {
          var d = Math.sqrt(d2);
          var f = (1 - d / 155) * 2.8 * dt;
          p.x += (dx / d) * f;
          p.y += (dy / d) * f;
          p.spin += (dx > 0 ? 1 : -1) * 0.0045 * f;
        }
      }

      if (p.y > H + 50) {
        ambient[i] = spawnAmbient(false);
        continue;
      }
      if (p.y < -80) p.y = H + 40;
      if (p.x < -50) p.x = W + 40;
      if (p.x > W + 50) p.x = -40;

      drawParticle(actx, p, p.alpha);
    }

    if (fx.length || fxCanvas.dataset.dirty === "1") {
      fctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      fctx.globalAlpha = 1;
      fctx.clearRect(0, 0, W, H);
      for (var j = fx.length - 1; j >= 0; j--) {
        var q = fx[j];
        q.life -= q.decay * dt;
        if (q.life <= 0) { fx.splice(j, 1); continue; }
        q.vy += q.g * dt;
        q.vx *= 0.985;
        q.x += q.vx * dt;
        q.y += q.vy * dt - sd * 0.15;
        q.rot += q.vr * dt;
        q.flip += q.vflip * dt;
        drawParticle(fctx, q, q.alpha * Math.min(1, q.life * 1.6));
      }
      fxCanvas.dataset.dirty = fx.length ? "1" : "0";
    }

    if (sd !== 0 || parallaxDirty) {
      updateParallax(lastScrollY);
      parallaxDirty = false;
    }

    if (marquees.length) updateMarquees();

    rafId = window.requestAnimationFrame(tick);
  }

  document.addEventListener("visibilitychange", function () {
    isTabVisible = !document.hidden;
    if (isTabVisible && !rafId) {
      last = performance.now();
      rafId = window.requestAnimationFrame(tick);
    }
  });

  function refreshLayout() {
    resize();
    measureParallax();
    ensureMarqueeCoverageAndStart();
  }

  refreshLayout();
  window.addEventListener("resize", refreshLayout, { passive: true });
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(function () {
      measureParallax();
      ensureMarqueeCoverageAndStart();
    });
  }
  window.addEventListener("load", function () {
    measureParallax();
    ensureMarqueeCoverageAndStart();
  }, { once: true });
  window.addEventListener("kawonia:cms-updated", function () {
    window.requestAnimationFrame(measureParallax);
  });
  rafId = window.requestAnimationFrame(tick);
})();
