// =====================================================================
// PIXEL BY MALIYA POS — CHRISTMAS 2026 FESTIVE ENGINE
// Lightweight Snowfall + Twinkling Fairy Lights + Festive Welcome Toasts
// =====================================================================
(function () {
  'use strict';

  const POS_SNOW_KEY = 'pixel_pos_xmas_snow_paused';

  function prefersReducedMotion() {
    return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  function initPosSnow() {
    if (prefersReducedMotion()) return;
    if (document.getElementById('pos-snow-layer')) return;

    const layer = document.createElement('div');
    layer.id = 'pos-snow-layer';
    layer.setAttribute('aria-hidden', 'true');

    const isMobile = window.innerWidth < 768;
    const count = isMobile ? 12 : 24;
    const glyphs = ['❄', '❅', '❆', '✦'];

    for (let i = 0; i < count; i++) {
      const el = document.createElement('span');
      el.className = 'pos-snowflake';
      el.textContent = glyphs[i % glyphs.length];

      const left = ((i * (100 / count)) + Math.random() * 4) % 98;
      const size = isMobile ? (10 + Math.random() * 6) : (11 + Math.random() * 10);
      const fallDur = 8 + Math.random() * 10;
      const swayDur = 3 + Math.random() * 3;
      const delay = -(Math.random() * 12);

      el.style.left = left.toFixed(1) + 'vw';
      el.style.fontSize = size.toFixed(0) + 'px';
      el.style.animationDuration = fallDur.toFixed(1) + 's, ' + swayDur.toFixed(1) + 's';
      el.style.animationDelay = delay.toFixed(1) + 's, ' + (delay / 2).toFixed(1) + 's';
      layer.appendChild(el);
    }

    document.body.appendChild(layer);

    try {
      if (localStorage.getItem(POS_SNOW_KEY) === '1') {
        document.body.classList.add('pos-snow-paused');
      }
    } catch (_) {}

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
    document.body.classList.toggle('pos-snow-paused');
    const paused = document.body.classList.contains('pos-snow-paused');
    try {
      localStorage.setItem(POS_SNOW_KEY, paused ? '1' : '0');
    } catch (_) {}
    syncSnowButtons();
    if (typeof toast === 'function') {
      toast(paused ? 'Snow effect paused' : '🎄 Snowfall activated!', 'info');
    }
  };

  window.showPosChristmasGreeting = function (storeName) {
    const label = storeName || 'Pixel POS';
    if (typeof toast === 'function') {
      toast(`🎄 Merry Christmas 2026! Welcome to ${label} Festive Edition ✨`, 'success');
    }
  };

  // Build clean CSS twinkling fairy lights strips inside designated containers
  function initFairyLights() {
    const colors = ['red', 'gold', 'emerald', 'sky'];
    document.querySelectorAll('[data-pos-lights]').forEach(host => {
      if (host.dataset.rendered) return;
      host.dataset.rendered = '1';
      const count = host.dataset.posLights === 'compact' ? 14 : 26;
      let html = '';
      for (let i = 0; i < count; i++) {
        const c = colors[i % colors.length];
        const delay = (i * 0.22).toFixed(2);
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
