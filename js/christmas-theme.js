/**
 * christmas-theme.js — Pixel by Maliya Festive 2026 Engine
 * Lightweight GPU-accelerated snowfall + Warm Welcome & Merry Christmas Greeting
 */
(function () {
  'use strict';

  var SESSION_KEY = 'pixel_xmas_2026_welcomed';
  var SNOW_PREF_KEY = 'pixel_xmas_snow_paused';

  function prefersReducedMotion() {
    return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  function createSnowLayer() {
    if (prefersReducedMotion()) return;
    if (document.getElementById('xmas-snow-layer')) return;

    var layer = document.createElement('div');
    layer.id = 'xmas-snow-layer';
    layer.setAttribute('aria-hidden', 'true');

    var isMobile = window.innerWidth < 768;
    var count = isMobile ? 10 : 18;
    var chars = ['❄', '❅', '❆', '✦'];

    for (var i = 0; i < count; i++) {
      var flake = document.createElement('span');
      flake.className = 'xmas-snowflake';
      flake.textContent = chars[i % chars.length];

      var left = ((i * (100 / count)) + (Math.random() * 4)) % 98;
      var size = isMobile ? (10 + Math.random() * 7) : (11 + Math.random() * 9);
      var fallDuration = 9 + Math.random() * 9;
      var swayDuration = 3 + Math.random() * 3;
      var delay = -(Math.random() * 12);
      var opacity = 0.45 + Math.random() * 0.4;

      flake.style.left = left.toFixed(1) + 'vw';
      flake.style.fontSize = size.toFixed(0) + 'px';
      flake.style.opacity = opacity.toFixed(2);
      flake.style.animationDuration = fallDuration.toFixed(1) + 's, ' + swayDuration.toFixed(1) + 's';
      flake.style.animationDelay = delay.toFixed(1) + 's, ' + (delay / 2).toFixed(1) + 's';

      layer.appendChild(flake);
    }

    document.body.appendChild(layer);

    try {
      if (localStorage.getItem(SNOW_PREF_KEY) === '1') {
        document.body.classList.add('xmas-snow-paused');
      }
    } catch (_) {}

    updateSnowButtons();
  }

  function updateSnowButtons() {
    var paused = document.body.classList.contains('xmas-snow-paused');
    var btns = document.querySelectorAll('[data-xmas-snow-btn]');
    btns.forEach(function (btn) {
      btn.setAttribute('aria-pressed', paused ? 'false' : 'true');
      var label = btn.querySelector('.snow-btn-label');
      if (label) {
        label.textContent = paused ? 'Snow Off' : 'Snow On';
      }
    });
  }

  window.toggleXmasSnow = function () {
    document.body.classList.toggle('xmas-snow-paused');
    var paused = document.body.classList.contains('xmas-snow-paused');
    try {
      localStorage.setItem(SNOW_PREF_KEY, paused ? '1' : '0');
    } catch (_) {}
    updateSnowButtons();
  };

  window.openXmasWelcome = function () {
    var modal = document.getElementById('xmas-welcome-modal');
    if (!modal) return;
    modal.classList.remove('hidden');
    modal.classList.add('flex');
    document.body.style.overflow = 'hidden';
  };

  window.closeXmasWelcome = function (e) {
    if (e && e.target && e.target.closest('.xmas-modal-card') && !e.target.closest('[data-close-xmas]')) {
      return;
    }
    var modal = document.getElementById('xmas-welcome-modal');
    if (!modal) return;
    modal.classList.add('hidden');
    modal.classList.remove('flex');
    document.body.style.overflow = '';
    try {
      sessionStorage.setItem(SESSION_KEY, '1');
    } catch (_) {}
  };

  function initWelcomeModal() {
    var modal = document.getElementById('xmas-welcome-modal');
    if (!modal) return;

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !modal.classList.contains('hidden')) {
        window.closeXmasWelcome();
      }
    });

    var alreadyWelcomed = false;
    try {
      alreadyWelcomed = sessionStorage.getItem(SESSION_KEY) === '1';
    } catch (_) {}

    if (!alreadyWelcomed) {
      setTimeout(function () {
        // Do not overlap if mobile drawer or lightbox is already open
        var lb = document.getElementById('lightbox');
        if (lb && !lb.classList.contains('hidden')) return;
        window.openXmasWelcome();
      }, 650);
    }
  }

  function init() {
    createSnowLayer();
    initWelcomeModal();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
