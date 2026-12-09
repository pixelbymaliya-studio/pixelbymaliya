/**
 * premium-snow.js — Pixel by Maliya Luxury HiDPI Winter Snowfall Engine
 * Renders multi-depth 6-point vector ice crystals, 3D pearl frost snowballs,
 * soft foreground bokeh flares, and twinkling diamond sparkles for Light & Dark modes.
 */
(function (global) {
  'use strict';

  var TWO_PI = Math.PI * 2;
  var SPRITE_SIZE = 84;

  function prefersReducedMotion() {
    return Boolean(global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  function isDarkTheme() {
    return document.documentElement.classList.contains('dark');
  }

  function createOffscreenCanvas(size) {
    var c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    return c;
  }

  /**
   * Draw a filled 3D pearl frost sphere / soft foreground bokeh sprite.
   * Uses subtle upper-left specular gleam and cool glacier shading in Light Mode so
   * orbs read like luminous 3D snow pearls rather than hollow outlines on white backgrounds.
   */
  function drawOrbSprite(dark, isBokeh) {
    var canvas = createOffscreenCanvas(SPRITE_SIZE);
    var ctx = canvas.getContext('2d');
    var mid = SPRITE_SIZE / 2;
    var r = isBokeh ? mid * 0.86 : mid * 0.58;

    var grad = ctx.createRadialGradient(mid, mid, 0, mid, mid, r);
    if (dark) {
      grad.addColorStop(0, isBokeh ? 'rgba(255, 255, 255, 0.68)' : 'rgba(255, 255, 255, 0.98)');
      grad.addColorStop(0.45, isBokeh ? 'rgba(224, 242, 254, 0.34)' : 'rgba(186, 230, 253, 0.78)');
      grad.addColorStop(0.82, isBokeh ? 'rgba(125, 211, 252, 0.10)' : 'rgba(56, 189, 248, 0.22)');
      grad.addColorStop(1, 'rgba(125, 211, 252, 0)');
    } else {
      // Solid soft frosted-ice gradient core fading smoothly out (no bubble rim)
      grad.addColorStop(0, isBokeh ? 'rgba(125, 211, 252, 0.52)' : 'rgba(56, 189, 248, 0.72)');
      grad.addColorStop(0.38, isBokeh ? 'rgba(186, 230, 253, 0.36)' : 'rgba(125, 211, 252, 0.45)');
      grad.addColorStop(0.75, isBokeh ? 'rgba(224, 242, 254, 0.14)' : 'rgba(186, 230, 253, 0.16)');
      grad.addColorStop(1, 'rgba(224, 242, 254, 0)');
    }

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(mid, mid, r, 0, TWO_PI);
    ctx.fill();

    return canvas;
  }

  /**
   * Draw an intricate symmetric 6-branch winter crystal sprite.
   * Rendered cleanly on retina offscreen canvas with glacier depth shadow + bright ice highlight.
   */
  function drawCrystalSprite(dark, variant) {
    var canvas = createOffscreenCanvas(SPRITE_SIZE);
    var ctx = canvas.getContext('2d');
    var mid = SPRITE_SIZE / 2;
    var arm = mid * 0.74;

    function traceCrystalGeometry() {
      ctx.beginPath();
      for (var i = 0; i < 6; i++) {
        var angle = (i * Math.PI) / 3;
        var cos = Math.cos(angle);
        var sin = Math.sin(angle);

        ctx.moveTo(mid, mid);
        ctx.lineTo(mid + cos * arm, mid + sin * arm);

        var pairs = variant === 0 ? [0.44, 0.74] : [0.36, 0.62, 0.82];
        for (var p = 0; p < pairs.length; p++) {
          var t = pairs[p];
          var px = mid + cos * arm * t;
          var py = mid + sin * arm * t;
          var branchLen = arm * (0.36 - p * 0.08);
          var leftA = angle - Math.PI / 3.1;
          var rightA = angle + Math.PI / 3.1;

          ctx.moveTo(px, py);
          ctx.lineTo(px + Math.cos(leftA) * branchLen, py + Math.sin(leftA) * branchLen);
          ctx.moveTo(px, py);
          ctx.lineTo(px + Math.cos(rightA) * branchLen, py + Math.sin(rightA) * branchLen);
        }
      }
    }

    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Crisp glacier body & atmospheric aura
    ctx.shadowColor = dark ? 'rgba(186, 230, 253, 0.78)' : 'rgba(2, 132, 199, 0.42)';
    ctx.shadowBlur = dark ? 7 : 5;
    ctx.strokeStyle = dark ? 'rgba(125, 211, 252, 0.62)' : 'rgba(14, 116, 144, 0.72)';
    ctx.lineWidth = dark ? 3.2 : 3.6;
    traceCrystalGeometry();
    ctx.stroke();

    // Inner bright frost highlight filament
    ctx.shadowBlur = 0;
    ctx.strokeStyle = dark ? 'rgba(255, 255, 255, 0.98)' : 'rgba(240, 249, 255, 0.96)';
    ctx.lineWidth = dark ? 1.5 : 1.55;
    traceCrystalGeometry();
    ctx.stroke();

    // Center crystal hex gem
    ctx.fillStyle = dark ? '#ffffff' : '#38bdf8';
    ctx.beginPath();
    ctx.arc(mid, mid, 2.8, 0, TWO_PI);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(mid, mid, 1.4, 0, TWO_PI);
    ctx.fill();

    return canvas;
  }

  /**
   * Draw a crisp 4-point winter diamond sparkle (frost cyan or champagne gold).
   */
  function drawSparkleSprite(dark, gold) {
    var canvas = createOffscreenCanvas(SPRITE_SIZE);
    var ctx = canvas.getContext('2d');
    var mid = SPRITE_SIZE / 2;
    var r = mid * 0.58;

    var halo = ctx.createRadialGradient(mid, mid, 0, mid, mid, r);
    halo.addColorStop(0, gold ? 'rgba(245, 158, 11, 0.72)' : (dark ? 'rgba(186, 230, 253, 0.75)' : 'rgba(56, 189, 248, 0.55)'));
    halo.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(mid, mid, r, 0, TWO_PI);
    ctx.fill();

    ctx.fillStyle = gold ? '#f59e0b' : (dark ? '#ffffff' : '#0284c7');
    ctx.beginPath();
    ctx.moveTo(mid, mid - r * 0.78);
    ctx.quadraticCurveTo(mid, mid, mid + r * 0.78, mid);
    ctx.quadraticCurveTo(mid, mid, mid, mid + r * 0.78);
    ctx.quadraticCurveTo(mid, mid, mid - r * 0.78, mid);
    ctx.quadraticCurveTo(mid, mid, mid, mid - r * 0.78);
    ctx.closePath();
    ctx.fill();

    return canvas;
  }

  function buildSpritePalette(dark) {
    return {
      orb: drawOrbSprite(dark, false),
      bokeh: drawOrbSprite(dark, true),
      crystalA: drawCrystalSprite(dark, 0),
      crystalB: drawCrystalSprite(dark, 1),
      sparkleIce: drawSparkleSprite(dark, false),
      sparkleGold: drawSparkleSprite(dark, true)
    };
  }

  function createParticle(width, height, randomY) {
    var roll = Math.random();
    var type;
    var depth;
    var size;

    if (roll < 0.22) {
      // Distant snow mist orb
      type = 'orb';
      depth = 0.35 + Math.random() * 0.35;
      size = 5 + Math.random() * 4.5;
    } else if (roll < 0.50) {
      // Soft 3D midground snow pearl
      type = 'orb';
      depth = 0.72 + Math.random() * 0.42;
      size = 9 + Math.random() * 7;
    } else if (roll < 0.80) {
      // Crisp tumbling 6-point hexagonal crystal (30% share for unmistakable winter elegance)
      type = Math.random() < 0.5 ? 'crystalA' : 'crystalB';
      depth = 0.82 + Math.random() * 0.55;
      size = 15 + Math.random() * 14;
    } else if (roll < 0.89) {
      // Soft foreground camera bokeh puff
      type = 'bokeh';
      depth = 1.2 + Math.random() * 0.5;
      size = 18 + Math.random() * 14;
    } else {
      // Twinkling New Year champagne-gold & winter diamond frost sparkles
      type = Math.random() < 0.60 ? 'sparkleGold' : 'sparkleIce';
      depth = 0.65 + Math.random() * 0.5;
      size = 12 + Math.random() * 9;
    }

    return {
      type: type,
      x: Math.random() * width,
      y: randomY ? Math.random() * height : -(18 + Math.random() * 40),
      size: size,
      depth: depth,
      vy: (0.44 + Math.random() * 0.58) * depth,
      vxBase: (Math.random() - 0.5) * 0.22,
      swayAmp: (0.28 + Math.random() * 0.55) * depth,
      swayFreq: 0.009 + Math.random() * 0.012,
      phase: Math.random() * TWO_PI,
      rot: Math.random() * TWO_PI,
      vRot: (type.indexOf('crystal') === 0 ? (Math.random() - 0.5) * 0.016 : 0),
      baseAlpha: type === 'bokeh' ? (0.42 + Math.random() * 0.28) : (0.68 + Math.random() * 0.30)
    };
  }

  /**
   * Mounts the luxury HiDPI winter snowfall canvas inside document.body.
   * Returns controller with setPaused(bool), particleCount().
   */
  function mount(options) {
    var cfg = options || {};
    var canvasId = cfg.canvasId || 'xmas-snow-layer';
    var pausedClass = cfg.pausedClass || 'xmas-snow-paused';
    var storageKey = cfg.storageKey || 'pixel_xmas_snow_paused';
    var zIndex = cfg.zIndex || 48;

    if (global.PIXEL_HOLIDAY_ACTIVE === false || prefersReducedMotion()) {
      return { setPaused: function () {}, isPaused: function () { return true; }, particleCount: function () { return 0; } };
    }

    var existing = document.getElementById(canvasId);
    if (existing && existing.__pixelSnowCtrl) {
      return existing.__pixelSnowCtrl;
    }

    var canvas = document.createElement('canvas');
    canvas.id = canvasId;
    canvas.setAttribute('aria-hidden', 'true');
    canvas.style.position = 'fixed';
    canvas.style.inset = '0';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.pointerEvents = 'none';
    canvas.style.zIndex = String(zIndex);
    canvas.style.transition = 'opacity 0.45s ease';
    document.body.appendChild(canvas);

    var ctx = canvas.getContext('2d');
    var palettes = {
      light: buildSpritePalette(false),
      dark: buildSpritePalette(true)
    };

    var width = 0;
    var height = 0;
    var dpr = 1;
    var particles = [];
    var rafId = 0;
    var tick = 0;
    var mountStart = performance.now();
    var pointerWindTarget = 0;
    var pointerWind = 0;
    var lastPaused = false;

    function targetCount() {
      return global.innerWidth < 768 ? (cfg.mobileCount || 48) : (cfg.desktopCount || 96);
    }

    function resize() {
      width = global.innerWidth || document.documentElement.clientWidth || 1024;
      height = global.innerHeight || document.documentElement.clientHeight || 768;
      dpr = Math.min(global.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      var desired = targetCount();
      while (particles.length < desired) {
        particles.push(createParticle(width, height, true));
      }
      if (particles.length > desired) {
        particles.length = desired;
      }
    }

    function renderFrame(now) {
      if (lastPaused || document.hidden) {
        rafId = 0;
        return;
      }

      tick += 1;
      var elapsed = Math.max(0, (now || performance.now()) - mountStart);
      var fadeAlpha = Math.min(1, 0.35 + elapsed / 550);
      pointerWind += (pointerWindTarget - pointerWind) * 0.035;

      var ambientGust = Math.sin(tick * 0.0055) * 0.38;
      var activeWind = ambientGust + pointerWind;
      var spriteSet = isDarkTheme() ? palettes.dark : palettes.light;

      ctx.clearRect(0, 0, width, height);

      for (var i = 0; i < particles.length; i++) {
        var p = particles[i];
        p.y += p.vy;
        p.x += p.vxBase + activeWind * p.depth + Math.sin(p.phase + tick * p.swayFreq) * p.swayAmp;
        p.rot += p.vRot;

        if (p.y > height + 40) {
          particles[i] = createParticle(width, height, false);
          continue;
        }
        if (p.x > width + 40) p.x = -38;
        else if (p.x < -40) p.x = width + 38;

        var sprite = spriteSet[p.type];
        var alpha = p.baseAlpha * fadeAlpha;
        if (p.type === 'sparkleGold' || p.type === 'sparkleIce') {
          alpha *= 0.5 + 0.5 * (0.5 + 0.5 * Math.sin(p.phase + tick * 0.065));
        }

        ctx.globalAlpha = alpha;
        if (p.rot !== 0) {
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.drawImage(sprite, -p.size / 2, -p.size / 2, p.size, p.size);
          ctx.restore();
        } else {
          ctx.drawImage(sprite, p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
        }
      }

      ctx.globalAlpha = 1;
      rafId = global.requestAnimationFrame(renderFrame);
    }

    function startLoop() {
      if (!rafId && !lastPaused && !document.hidden) {
        rafId = global.requestAnimationFrame(renderFrame);
      }
    }

    function stopLoop() {
      if (rafId) {
        global.cancelAnimationFrame(rafId);
        rafId = 0;
      }
    }

    function setPaused(paused) {
      lastPaused = Boolean(paused);
      document.body.classList.toggle(pausedClass, lastPaused);
      canvas.style.opacity = lastPaused ? '0' : '1';
      try {
        localStorage.setItem(storageKey, lastPaused ? '1' : '0');
      } catch (_) {}
      if (lastPaused) {
        stopLoop();
      } else {
        mountStart = performance.now();
        startLoop();
      }
    }

    resize();

    try {
      lastPaused = localStorage.getItem(storageKey) === '1';
    } catch (_) {}
    document.body.classList.toggle(pausedClass, lastPaused);
    canvas.style.opacity = lastPaused ? '0' : '1';

    global.addEventListener('resize', resize, { passive: true });
    global.addEventListener('mousemove', function (e) {
      if (width <= 0) return;
      pointerWindTarget = ((e.clientX / width) - 0.5) * 0.9;
    }, { passive: true });

    document.addEventListener('visibilitychange', function () {
      if (document.hidden) stopLoop();
      else startLoop();
    });

    startLoop();

    var controller = {
      setPaused: setPaused,
      isPaused: function () { return lastPaused; },
      particleCount: function () { return particles.length; }
    };
    canvas.__pixelSnowCtrl = controller;
    return controller;
  }

  global.PixelPremiumSnow = {
    mount: mount
  };
})(window);
