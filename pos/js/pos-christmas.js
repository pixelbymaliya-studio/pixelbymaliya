// =====================================================================
// PIXEL BY MALIYA POS — CHRISTMAS 2026 FESTIVE ENGINE
// Luxury HiDPI Snowfall + Hanging Twinkling Lights + Greeting Toasts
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
      toast(nextPaused ? 'Snowfall paused' : '🎄🎆 Merry Christmas & Happy 2027! Luxury Snowfall On ✨', 'info');
    }
  };

  window.showPosChristmasGreeting = function (storeName) {
    const label = storeName || 'Pixel POS';
    if (typeof toast === 'function') {
      toast(`🎄🎆 Merry Christmas & Happy New Year 2027! සුබ නව වසරක් වේවා! Welcome to ${label} 🎅`, 'success');
    }
  };

  function initFairyLights() {
    const colors = ['red', 'gold', 'emerald', 'sky'];
    document.querySelectorAll('[data-pos-lights]').forEach(host => {
      if (host.dataset.rendered) return;
      host.dataset.rendered = '1';
      const count = 24;
      let html = '';
      for (let i = 0; i < count; i++) {
        const c = colors[i % colors.length];
        const delay = (i * 0.16).toFixed(2);
        html += `<span class="pos-bulb pos-bulb-${c}" style="animation-delay:${delay}s"></span>`;
      }
      host.innerHTML = html;
    });
  }

  function boot() {
    initPosSnow();
    initFairyLights();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
