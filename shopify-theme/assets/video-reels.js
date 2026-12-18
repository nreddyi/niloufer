/* Café Niloufer — reels: muted reels play while on screen; tap to pause / play; one reel with sound at a time. */
(function () {
  'use strict';
  var noMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function init(section) {
    if (section.dataset.ready) return;
    section.dataset.ready = '1';
    var cards = Array.prototype.slice.call(section.querySelectorAll('.ugc-card'));
    cards.forEach(function (card, i) {
      var video = card.querySelector('video');
      if (!video) return;
      var play = card.querySelector('.ugc-play');
      var sound = card.querySelector('.ugc-sound');
      card.userPaused = noMotion;
      function state() { card.classList.toggle('is-playing', !video.paused); }
      video.addEventListener('play', function () { state(); play.setAttribute('aria-label', 'Pause reel ' + (i + 1)); });
      video.addEventListener('pause', function () { state(); play.setAttribute('aria-label', 'Play reel ' + (i + 1)); });
      play.addEventListener('click', function () {
        if (video.paused) { card.userPaused = false; video.play().catch(function () {}); }
        else { card.userPaused = true; video.pause(); }
      });
      sound.addEventListener('click', function () {
        var on = video.muted;
        cards.forEach(function (c) {
          var v = c.querySelector('video');
          if (!v) return;
          v.muted = true;
          c.querySelector('.ugc-sound').setAttribute('aria-pressed', 'false');
        });
        video.muted = !on;
        sound.setAttribute('aria-pressed', String(on));
        sound.setAttribute('aria-label', (on ? 'Turn sound off' : 'Turn sound on') + ' for reel ' + (i + 1));
        if (on && video.paused) { card.userPaused = false; video.play().catch(function () {}); }
      });
    });
    if (!('IntersectionObserver' in window)) return;
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        var card = e.target, video = card.querySelector('video');
        if (!video) return;
        if (e.isIntersecting && e.intersectionRatio >= 0.6) { if (!card.userPaused) video.play().catch(function () {}); }
        else if (!video.paused) { video.pause(); }
      });
    }, { threshold: [0, 0.6] });
    cards.forEach(function (c) { io.observe(c); });
  }

  function run(scope) {
    (scope || document).querySelectorAll('[data-reels]').forEach(init);
    if (scope && scope.matches && scope.matches('[data-reels]')) init(scope);
  }
  if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', function () { run(document); }); } else { run(document); }
  document.addEventListener('shopify:section:load', function (e) { run(e.target); });
})();
