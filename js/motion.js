/**
 * Kawonia — Living Motion & Sensory Layer
 * Ambient falling petals & coffee beans with organic breeze, cursor petal trail,
 * click bursts, split-text reveals, count-up numbers, animated SVG paths,
 * interactive atmosphere switcher, menu photo previews, parallax, 3D tilt,
 * scroll-velocity marquee, and branded page veil transitions.
 * Respects prefers-reduced-motion. Zero cursor circle.
 */
(function () {
  "use strict";
  if (window.__kawoniaMotion) return;
  window.__kawoniaMotion = true;

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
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
     Brand shapes (official Kawonia flower + coffee bean from Drive SVGs)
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

  function drawShape(ctx, p, alpha) {
    var sh = SHAPES[p.kind];
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = p.color;
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rot);
    var flip = 0.25 + 0.75 * Math.abs(Math.cos(p.flip));
    var s = p.size / sh.unit;
    ctx.scale(s * flip, s);
    if (sh.path) {
      ctx.translate(-sh.cx, -sh.cy);
      ctx.fill(sh.path, "evenodd");
    } else {
      ctx.beginPath();
      ctx.arc(0, 0, sh.unit * 0.45, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }

  /* ------------------------------------------------------------------
     1. Branded page transitions
     ------------------------------------------------------------------ */
  (function initPageTransitions() {
    window.addEventListener("pageshow", function (e) {
      if (e.persisted) body.classList.remove("is-leaving");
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
      body.classList.add("is-leaving");
      window.setTimeout(function () { window.location.href = url.href; }, 410);
    });
  })();

  /* ------------------------------------------------------------------
     2. Interactive Atmosphere Switcher (Morning Coffee vs Flower Studio)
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

        bgImg.style.opacity = "0.25";
        window.setTimeout(function () {
          bgImg.src = base + nextBg.replace(/^\/+/, "");
          bgImg.style.opacity = "1";
        }, 220);

        var noteEl = document.querySelector("[data-mood-caption]");
        if (noteEl && nextNote) noteEl.textContent = nextNote;

        if (window.KawoniaMotion && e.clientX) {
          window.KawoniaMotion.burst(e.clientX, e.clientY, 16, true);
        }
      });
    });
  })();

  /* ------------------------------------------------------------------
     3. Split-text headline reveals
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
      inner.style.transitionDelay = (baseDelay + i * 0.06).toFixed(3) + "s";
      outer.appendChild(inner);
      el.appendChild(outer);
      el.appendChild(document.createTextNode(" "));
    });
    el.classList.add("is-split");
  }

  (function initSplitHeadings() {
    var heads = document.querySelectorAll(
      ".hero-card h1, .page-intro h1, .news-spotlight h1, .section-header h2, .world-tile h2, .configurator-card h2, .story-section h2"
    );
    if (!heads.length) return;
    var vh = window.innerHeight;
    heads.forEach(function (el) {
      var top = el.getBoundingClientRect().top;
      splitHeading(el, top < vh ? 0.5 : 0.05);
    });
    if (!hasIO || reduceMotion) {
      heads.forEach(function (el) { el.classList.add("split-in"); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("split-in");
        io.unobserve(entry.target);
      });
    }, { threshold: 0.15 });
    heads.forEach(function (el) { io.observe(el); });
    window.addEventListener("scroll", function () {
      var h = window.innerHeight;
      heads.forEach(function (el) {
        if (!el.classList.contains("split-in") && el.getBoundingClientRect().top < h * 0.98) {
          el.classList.add("split-in");
          io.unobserve(el);
        }
      });
    }, { passive: true });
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
      var prefix = el.dataset.countPrefix || "";
      var suffix = el.dataset.countSuffix || "";
      if (reduceMotion) {
        el.textContent = prefix + target + suffix;
        return;
      }
      var start = performance.now();
      var dur = 1100;
      function step(now) {
        var t = Math.min(1, (now - start) / dur);
        var ease = 1 - Math.pow(1 - t, 3);
        el.textContent = prefix + Math.round(target * ease) + suffix;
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
    }, { threshold: 0.25 });

    counters.forEach(function (el) { io.observe(el); });
    drawSvgs.forEach(function (el) { io.observe(el); });
  })();

  /* ------------------------------------------------------------------
     5. Card wipe reveals with scroll fallback
     ------------------------------------------------------------------ */
  function revealCardNode(card, delayIdx) {
    if (card.classList.contains("in-view")) return;
    card.style.setProperty("--rd", ((delayIdx || 0) * 0.08).toFixed(2) + "s");
    card.classList.add("in-view");
    window.setTimeout(function () {
      card.classList.add("reveal-done");
      card.style.removeProperty("--rd");
    }, 1500 + (delayIdx || 0) * 80);
  }

  function initCardReveals(scope) {
    var cards = (scope || document).querySelectorAll(
      ".gallery-card:not(.reveal-card), .world-tile:not(.reveal-card), .widget-card:not(.reveal-card), .loyalty-card:not(.reveal-card), .contact-card:not(.reveal-card), .configurator-card:not(.reveal-card), .form-shell:not(.reveal-card), .craft-step:not(.reveal-card), .signature-card:not(.reveal-card)"
    );
    if (!cards.length) return;
    if (!hasIO || reduceMotion) return;

    cards.forEach(function (card) { card.classList.add("reveal-card"); });
    var io = new IntersectionObserver(function (entries) {
      var batch = 0;
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        revealCardNode(entry.target, batch++);
        io.unobserve(entry.target);
      });
    }, { threshold: 0.08, rootMargin: "0px 0px -4% 0px" });
    cards.forEach(function (card) { io.observe(card); });

    window.addEventListener("scroll", function () {
      var h = window.innerHeight;
      var batch = 0;
      cards.forEach(function (card) {
        if (!card.classList.contains("in-view") && card.getBoundingClientRect().top < h * 1.02) {
          revealCardNode(card, batch++);
          io.unobserve(card);
        }
      });
    }, { passive: true });
  }
  initCardReveals();

  /* ------------------------------------------------------------------
     6. Menu price list stagger & live hover photo preview
     ------------------------------------------------------------------ */
  function indexMenuItems() {
    document.querySelectorAll(".menu-category").forEach(function (cat) {
      cat.querySelectorAll(".price-list li").forEach(function (li, i) {
        li.style.setProperty("--d", i);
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
    }, { threshold: 0.08 });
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
      card.classList.add("is-updated");
      window.setTimeout(function () { card.classList.remove("is-updated"); }, 400);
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
        previewImg.style.opacity = "0.3";
        window.setTimeout(function () {
          previewImg.src = base + src;
          previewImg.style.opacity = "1";
        }, 160);
      });
    });
  })();

  window.addEventListener("kawonia:cms-updated", function (e) {
    if (!e.detail) return;
    if (e.detail.key === "kawiarnia" || e.detail.key === "kwiaciarnia") indexMenuItems();
    if (e.detail.key === "galeria") initCardReveals();
  });

  /* ------------------------------------------------------------------
     8. Pop micro-animations on live counters
     ------------------------------------------------------------------ */
  (function initPops() {
    if (!("MutationObserver" in window)) return;
    document.querySelectorAll("[data-loyalty-count], [data-config-price]").forEach(function (el) {
      var mo = new MutationObserver(function () {
        el.classList.remove("pop");
        void el.offsetWidth;
        el.classList.add("pop");
      });
      mo.observe(el, { childList: true, characterData: true, subtree: true });
    });
  })();

  if (reduceMotion) return;

  /* ------------------------------------------------------------------
     9. Canvases: ambient petals & beans (behind glass) + fx bursts (above)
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

  var actx = ambCanvas.getContext("2d");
  var fctx = fxCanvas.getContext("2d");
  if (!actx || !fctx) return;

  var W = 0, H = 0, DPR = 1;
  var ambient = [];
  var fx = [];
  var mouse = { x: -9999, y: -9999, active: false };
  var pendingScroll = 0;
  var lastScrollY = window.scrollY || 0;
  var smoothVel = 0;

  function spawnAmbient(initial) {
    var kind = Math.random() < 0.62 ? "petal" : "bean";
    var z = rand(0.45, 1.05);
    return {
      kind: kind,
      z: z,
      x: rand(-20, W + 20),
      y: initial ? rand(-H * 0.1, H) : rand(-80, -20),
      size: (kind === "petal" ? rand(15, 32) : rand(11, 20)) * (0.6 + z * 0.55),
      vx: rand(-0.14, 0.16),
      vy: rand(0.28, 0.72),
      sway: rand(0.45, 1.3),
      swaySpeed: rand(0.008, 0.018),
      phase: rand(0, TAU),
      rot: rand(0, TAU),
      vr: rand(-0.009, 0.009),
      spin: 0,
      flip: rand(0, TAU),
      vflip: rand(0.008, 0.025),
      color: pick(AMBIENT_PALETTE[kind]),
      alpha: rand(0.28, 0.5) * (0.6 + z * 0.4),
    };
  }

  function resize() {
    W = window.innerWidth;
    H = window.innerHeight;
    DPR = Math.min(2, window.devicePixelRatio || 1);
    [ambCanvas, fxCanvas].forEach(function (c) {
      c.width = Math.round(W * DPR);
      c.height = Math.round(H * DPR);
    });
    actx.setTransform(DPR, 0, 0, DPR, 0, 0);
    fctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    var target = clamp(Math.round((W * H) / 36000), 14, 38);
    while (ambient.length < target) ambient.push(spawnAmbient(true));
    if (ambient.length > target) ambient.length = target;
    parallaxDirty = true;
  }

  function spawnFx(x, y, opts) {
    if (fx.length > 180) fx.shift();
    var kind = opts.kind || (Math.random() < 0.72 ? "petal" : "bean");
    fx.push({
      kind: kind,
      x: x,
      y: y,
      vx: opts.vx,
      vy: opts.vy,
      g: opts.g,
      size: opts.size || rand(8, 15),
      alpha: opts.alpha || 0.78,
      life: 1,
      decay: opts.decay || rand(0.012, 0.02),
      rot: rand(0, TAU),
      vr: rand(-0.08, 0.08),
      flip: rand(0, TAU),
      vflip: rand(0.03, 0.08),
      color: pick(FX_PALETTE[kind]),
    });
  }

  function burst(x, y, count, strong) {
    for (var i = 0; i < count; i++) {
      var ang = rand(0, TAU);
      var sp = rand(1.9, 5.0) * (strong ? 1.45 : 1);
      spawnFx(x, y, {
        vx: Math.cos(ang) * sp,
        vy: Math.sin(ang) * sp - 1.7,
        g: 0.11,
        size: rand(9, strong ? 20 : 15),
        alpha: 0.88,
        decay: rand(0.011, 0.019),
      });
    }
  }
  window.KawoniaMotion = { burst: burst };

  /* Cursor petal trail inside hero & visual zones (no cursor circle!) */
  var TRAIL_ZONES = ".hero-stage, .page-intro, .world-tile, .news-photo, .marquee, .config-summary, .hero-showcase, .news-spotlight, .signature-card, .craft-card";
  var lastTrail = { x: 0, y: 0, t: 0 };

  window.addEventListener("pointermove", function (e) {
    if (e.pointerType === "touch") return;
    mouse.x = e.clientX;
    mouse.y = e.clientY;
    mouse.active = true;
    if (!finePointer) return;
    var now = performance.now();
    var dx = e.clientX - lastTrail.x;
    var dy = e.clientY - lastTrail.y;
    if (dx * dx + dy * dy > 650 && now - lastTrail.t > 38) {
      var zone = e.target && e.target.closest ? e.target.closest(TRAIL_ZONES) : null;
      if (zone) {
        spawnFx(e.clientX, e.clientY, {
          vx: rand(-0.6, 0.6) - dx * 0.012,
          vy: rand(-0.7, 0.15),
          g: 0.032,
          size: rand(8, 14),
          alpha: 0.62,
          decay: rand(0.011, 0.018),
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
    burst(x, y, strong ? 20 : 12, strong);
  });

  window.addEventListener("scroll", function () {
    var y = window.scrollY || 0;
    pendingScroll += y - lastScrollY;
    lastScrollY = y;
  }, { passive: true });

  /* ------------------------------------------------------------------
     10. Parallax targets
     ------------------------------------------------------------------ */
  var parallaxDirty = true;
  var PARALLAX = [
    [".hero-showcase img", 28],
    [".hero-showcase .steam", 28],
    [".world-tile-bg img", 24],
    [".news-photo img", 26],
    [".hero-watermark", -55],
    [".hero-floating-badge", -10],
    [".botanical-sprig", -24],
  ];
  var parallaxEls = [];
  PARALLAX.forEach(function (def) {
    document.querySelectorAll(def[0]).forEach(function (el) {
      parallaxEls.push({ el: el, box: el.parentElement, speed: def[1] });
    });
  });

  function updateParallax() {
    for (var i = 0; i < parallaxEls.length; i++) {
      var item = parallaxEls[i];
      if (!item.box) continue;
      var r = item.box.getBoundingClientRect();
      if (r.bottom < -100 || r.top > H + 100) continue;
      var center = r.top + r.height / 2;
      var prog = clamp((center - H / 2) / (H / 2 + r.height / 2), -1, 1);
      item.el.style.translate = "0 " + (-prog * item.speed).toFixed(1) + "px";
    }
  }

  /* ------------------------------------------------------------------
     11. Scroll-velocity marquee
     ------------------------------------------------------------------ */
  var marquees = [];
  document.querySelectorAll("[data-marquee]").forEach(function (track) {
    var group = track.querySelector(".marquee-group");
    if (!group) return;
    track.classList.add("is-js");
    marquees.push({ track: track, group: group, dir: Number(track.dataset.marquee) || 1, x: 0, skew: 0, gw: 0 });
  });
  function measureMarquees() {
    marquees.forEach(function (m) { m.gw = m.group.getBoundingClientRect().width; });
  }

  function updateMarquees(dt) {
    for (var i = 0; i < marquees.length; i++) {
      var m = marquees[i];
      if (!m.gw) continue;
      var speed = (0.75 + Math.min(14, Math.abs(smoothVel)) * 0.34) * dt;
      var push = smoothVel >= 0 ? 1 : -1;
      m.x -= speed * m.dir * push;
      if (m.x <= -m.gw) m.x += m.gw;
      if (m.x > 0) m.x -= m.gw;
      var targetSkew = clamp(smoothVel * 0.35, -7, 7) * m.dir;
      m.skew += (targetSkew - m.skew) * 0.12;
      m.track.style.transform = "translate3d(" + m.x.toFixed(2) + "px,0,0) skewX(" + m.skew.toFixed(2) + "deg)";
    }
  }

  /* ------------------------------------------------------------------
     12. 3D tilt + spotlight cards and magnetic buttons (desktop)
     ------------------------------------------------------------------ */
  if (finePointer) {
    document.querySelectorAll(".world-tile, .widget-card, .gallery-card, .loyalty-card, .config-summary, .contact-card, .signature-card, .craft-step").forEach(function (el) {
      el.classList.add("tilt");
      el.addEventListener("pointerenter", function () { el.classList.add("is-tilting"); });
      el.addEventListener("pointermove", function (e) {
        var r = el.getBoundingClientRect();
        var px = (e.clientX - r.left) / r.width;
        var py = (e.clientY - r.top) / r.height;
        var strength = el.classList.contains("gallery-card") || el.classList.contains("world-tile") || el.classList.contains("signature-card") ? 1 : 0.55;
        el.style.setProperty("--rx", ((0.5 - py) * 7 * strength).toFixed(2) + "deg");
        el.style.setProperty("--ry", ((px - 0.5) * 9 * strength).toFixed(2) + "deg");
        el.style.setProperty("--mx", (px * 100).toFixed(1) + "%");
        el.style.setProperty("--my", (py * 100).toFixed(1) + "%");
      });
      el.addEventListener("pointerleave", function () {
        el.classList.remove("is-tilting");
        el.style.setProperty("--rx", "0deg");
        el.style.setProperty("--ry", "0deg");
      });
    });

    document.querySelectorAll(".btn-primary, .nav-cta").forEach(function (btn) {
      btn.classList.add("magnetic");
      btn.addEventListener("pointermove", function (e) {
        var r = btn.getBoundingClientRect();
        var dx = (e.clientX - (r.left + r.width / 2)) / (r.width / 2);
        var dy = (e.clientY - (r.top + r.height / 2)) / (r.height / 2);
        btn.style.translate = (dx * 6).toFixed(1) + "px " + (dy * 4).toFixed(1) + "px";
      });
      btn.addEventListener("pointerleave", function () {
        btn.style.translate = "0 0";
      });
    });
  }

  /* ------------------------------------------------------------------
     13. Main animation loop (Zero cursor circle)
     ------------------------------------------------------------------ */
  var last = performance.now();

  function tick(now) {
    var dt = Math.min(3, (now - last) / 16.667) || 1;
    last = now;
    var sd = pendingScroll;
    pendingScroll = 0;
    smoothVel += (sd - smoothVel) * 0.14;
    var wind = Math.sin(now * 0.00045) * 0.22;

    actx.clearRect(0, 0, W, H);
    for (var i = 0; i < ambient.length; i++) {
      var p = ambient[i];
      p.phase += p.swaySpeed * dt;
      p.flip += p.vflip * dt;
      p.rot += (p.vr + p.spin) * dt;
      p.spin *= 0.96;
      p.x += (p.vx + wind + Math.sin(p.phase) * p.sway * 0.55) * dt * p.z;
      p.y += p.vy * dt * p.z - sd * 0.4 * p.z;

      if (mouse.active) {
        var dx = p.x - mouse.x;
        var dy = p.y - mouse.y;
        var d2 = dx * dx + dy * dy;
        if (d2 < 26000 && d2 > 1) {
          var d = Math.sqrt(d2);
          var f = (1 - d / 162) * 3.0 * dt;
          p.x += (dx / d) * f;
          p.y += (dy / d) * f;
          p.spin += (dx > 0 ? 1 : -1) * 0.005 * f;
        }
      }

      if (p.y > H + 50) {
        ambient[i] = spawnAmbient(false);
        continue;
      }
      if (p.y < -90) p.y = H + 40;
      if (p.x < -50) p.x = W + 40;
      if (p.x > W + 50) p.x = -40;

      drawShape(actx, p, p.alpha);
    }

    if (fx.length || fxCanvas.dataset.dirty === "1") {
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
        drawShape(fctx, q, q.alpha * Math.min(1, q.life * 1.6));
      }
      fxCanvas.dataset.dirty = fx.length ? "1" : "0";
    }

    if (sd !== 0 || parallaxDirty) {
      updateParallax();
      parallaxDirty = false;
    }

    if (marquees.length) updateMarquees(dt);

    window.requestAnimationFrame(tick);
  }

  resize();
  measureMarquees();
  window.addEventListener("resize", function () {
    resize();
    measureMarquees();
  });
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(measureMarquees);
  }
  window.addEventListener("load", measureMarquees);
  window.requestAnimationFrame(tick);
})();
