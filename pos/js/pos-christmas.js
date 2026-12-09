// =====================================================================
// PIXEL BY MALIYA POS — CHRISTMAS 2026 & NEW YEAR 2027 FESTIVE ENGINE
// Luxury HiDPI Snowfall + Season's Greeting Toasts
// =====================================================================
(function () {
  'use strict';

  const POS_SNOW_KEY = 'pixel_pos_xmas_snow_paused';
  let posSnowCtrl = null;

  function initPosSnow() {
    if (window.PixelPremiumSnow) {
      posSnowCtrl = window.PixelPremiumSnow.mount({
        canvasId: 'pos-snow-layer',
        pausedClass: 'pos-snow-paused',
        storageKey: POS_SNOW_KEY,
        zIndex: 120,
        desktopCount: 84,
        mobileCount: 42
      });
    }
    syncSnowButtons();
  }

  function syncSnowButtons() {
    const paused = document.body.classList.contains('pos-snow-paused');
    document.querySelectorAll('[data-pos-snow-btn]').forEach(btn => {
      btn.setAttribute('aria-pressed', paused ? 'false' : 'true');
      const lbl = btn.querySelector('.pos-snow-label');
      if (lbl) lbl.textContent = paused ? 'Snow Off' : 'Snow On';
    });
  }

  window.togglePosSnow = function () {
    const nextPaused = !document.body.classList.contains('pos-snow-paused');
    if (posSnowCtrl && typeof posSnowCtrl.setPaused === 'function') {
      posSnowCtrl.setPaused(nextPaused);
    } else {
      document.body.classList.toggle('pos-snow-paused', nextPaused);
      try {
        localStorage.setItem(POS_SNOW_KEY, nextPaused ? '1' : '0');
      } catch (_) {}
    }
    syncSnowButtons();
    if (typeof toast === 'function') {
      toast(nextPaused ? 'Snowfall paused' : '🎄✨ Merry Christmas & Happy 2027! Luxury Snowfall On', 'info');
    }
  };

  window.showPosChristmasGreeting = function (storeName) {
    if (window.PIXEL_HOLIDAY_ACTIVE === false) return;
    const label = storeName || 'Pixel POS';
    if (typeof toast === 'function') {
      toast(`🎄✨ Merry Christmas & Happy New Year 2027! Welcome to ${label}`, 'success');
    }
  };

  function boot() {
    if (window.PIXEL_HOLIDAY_ACTIVE === false) return;
    initPosSnow();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
