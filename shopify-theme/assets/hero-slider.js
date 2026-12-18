/* Café Niloufer — hero slider
   Text left, product right. Autoplays; pauses on hover / focus / Pause button;
   arrows, segments, keyboard and swipe. Safe to run again when the theme editor reloads the section. */
(function () {
  'use strict';
  var T = window.theme || {};
  var root = document.documentElement;
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function init(slider) {
    if (slider.dataset.ready) { return; }
    slider.dataset.ready = '1';

    var slides = slider.querySelectorAll('.slide');
    var packs = slider.querySelectorAll('.pack');
    var segs = slider.querySelectorAll('.hseg');
    var nowEl = slider.querySelector('[data-stage-now]');
    var pauseBtn = slider.querySelector('[data-slider-pause]');
    var DELAY = Number(slider.dataset.delay) || 6000;
    var count = slides.length;
    var current = 0;
    var timer = null;
    var userPaused = reduceMotion;
    var hovering = false;
    slider.style.setProperty('--slide-ms', DELAY + 'ms');

    /* hero height = screen height minus everything above it */
    function setChromeHeight() {
      var top = slider.getBoundingClientRect().top + window.scrollY;
      root.style.setProperty('--chrome-h', Math.round(top) + 'px');
    }
    setChromeHeight();
    window.addEventListener('resize', setChromeHeight);
    window.addEventListener('load', setChromeHeight);

    function show(index) {
      current = (index + count) % count;
      slides.forEach(function (s, i) {
        var active = i === current;
        s.classList.toggle('is-active', active);
        s.setAttribute('aria-hidden', String(!active));
        if (active) {
          s.removeAttribute('inert');
          slider.style.setProperty('--hero-bg', s.dataset.bg);
          slider.style.setProperty('--hero-ink', s.dataset.ink);
          slider.classList.toggle('is-intro', s.classList.contains('slide-intro'));
        } else { s.setAttribute('inert', ''); }
      });
      packs.forEach(function (p, i) {
        var was = p.classList.contains('is-active');
        p.classList.toggle('is-active', i === current);
        p.classList.toggle('is-leaving', was && i !== current);
        if (i !== current && !was) p.classList.remove('is-leaving');
      });
      segs.forEach(function (g, i) {
        g.classList.toggle('is-active', i === current);
        g.classList.toggle('is-done', i < current);
        if (i === current) { g.setAttribute('aria-current', 'true'); } else { g.removeAttribute('aria-current'); }
        var bar = g.querySelector('i');
        bar.style.animation = 'none'; void bar.offsetWidth; bar.style.animation = '';
      });
      if (nowEl) nowEl.textContent = String(current + 1).padStart(2, '0');
      start();
    }
    function stop() { clearTimeout(timer); timer = null; }
    function start() {
      stop();
      var paused = userPaused || hovering || count < 2;
      slider.classList.toggle('is-paused', paused);
      if (paused) return;
      timer = setTimeout(function () { show(current + 1); }, DELAY);
    }
    function syncPauseBtn() {
      if (!pauseBtn) return;
      pauseBtn.setAttribute('aria-pressed', String(userPaused));
      pauseBtn.setAttribute('aria-label', userPaused ? 'Play slideshow' : 'Pause slideshow');
    }

    slider.querySelectorAll('.stage-arrow').forEach(function (btn) {
      btn.addEventListener('click', function () { show(current + Number(btn.dataset.dir)); });
    });
    segs.forEach(function (g, i) { g.addEventListener('click', function () { show(i); }); });
    if (pauseBtn) pauseBtn.addEventListener('click', function () { userPaused = !userPaused; syncPauseBtn(); start(); });
    slider.addEventListener('mouseenter', function () { hovering = true; start(); });
    slider.addEventListener('mouseleave', function () { hovering = false; start(); });
    slider.addEventListener('focusin', function () { hovering = true; start(); });
    slider.addEventListener('focusout', function (e) { if (!slider.contains(e.relatedTarget)) { hovering = false; start(); } });
    slider.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') { show(current - 1); }
      if (e.key === 'ArrowRight') { show(current + 1); }
    });
    document.addEventListener('visibilitychange', function () { if (document.hidden) { stop(); } else { start(); } });

    /* theme editor: jump to the slide being edited */
    slider.addEventListener('shopify:block:select', function (e) {
      var idx = Array.prototype.indexOf.call(slider.querySelectorAll('.slide'), e.target);
      if (idx > -1) { userPaused = true; syncPauseBtn(); show(idx); }
    });

    var startX = null;
    slider.addEventListener('touchstart', function (e) { startX = e.touches[0].clientX; }, { passive: true });
    slider.addEventListener('touchend', function (e) {
      if (startX === null) return;
      var dx = e.changedTouches[0].clientX - startX;
      if (Math.abs(dx) > 48) { show(current + (dx < 0 ? 1 : -1)); }
      startX = null;
    }, { passive: true });

    syncPauseBtn();
    show(0);
  }

  function run(scope) {
    (scope || document).querySelectorAll('[data-hero-slider]').forEach(init);
    if (scope && scope.matches && scope.matches('[data-hero-slider]')) init(scope);
  }
  if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', function () { run(document); }); } else { run(document); }
  document.addEventListener('shopify:section:load', function (e) { run(e.target); });
})();
