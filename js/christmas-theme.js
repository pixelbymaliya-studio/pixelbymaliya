/**
 * christmas-theme.js — Pixel by Maliya Festive 2026 Engine
 * Mounts luxury HiDPI canvas snowfall + Warm Welcome & Merry Christmas Greeting
 */
(function () {
  'use strict';

  var SESSION_KEY = 'pixel_xmas_2026_welcomed';
  var SNOW_PREF_KEY = 'pixel_xmas_snow_paused';
  var snowCtrl = null;

  function initSnowEngine() {
    if (window.PixelPremiumSnow) {
      snowCtrl = window.PixelPremiumSnow.mount({
        canvasId: 'xmas-snow-layer',
        pausedClass: 'xmas-snow-paused',
        storageKey: SNOW_PREF_KEY,
        zIndex: 48,
        desktopCount: 96,
        mobileCount: 48
      });
    }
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
    var nextPaused = !document.body.classList.contains('xmas-snow-paused');
    if (snowCtrl && typeof snowCtrl.setPaused === 'function') {
      snowCtrl.setPaused(nextPaused);
    } else {
      document.body.classList.toggle('xmas-snow-paused', nextPaused);
      try {
        localStorage.setItem(SNOW_PREF_KEY, nextPaused ? '1' : '0');
      } catch (_) {}
    }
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
        var lb = document.getElementById('lightbox');
        if (lb && !lb.classList.contains('hidden')) return;
        window.openXmasWelcome();
      }, 650);
    }
  }

  function init() {
    if (window.PIXEL_HOLIDAY_ACTIVE === false) return;
    initSnowEngine();
    initWelcomeModal();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
