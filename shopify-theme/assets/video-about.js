/* Café Niloufer — about video: YouTube IFrame API, muted loop while on screen, speaker button for sound. */
(function () {
  'use strict';
  var done = new WeakSet();
  function init(scope) {
  /* About video: YouTube IFrame API player. Muted autoplay loop while on
     screen, no controls, captions switched off; the cover image stays on
     top until the video is actually playing. Speaker button for sound. */
  (function () {
    var boxes = Array.prototype.slice.call((scope || document).querySelectorAll('.about-video[data-yt]'));
    if (!boxes.length) return;
    var noMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var apiReady = null;
    function loadApi() {
      if (apiReady) return apiReady;
      apiReady = new Promise(function (resolve) {
        if (window.YT && window.YT.Player) { resolve(); return; }
        var prev = window.onYouTubeIframeAPIReady;
        window.onYouTubeIframeAPIReady = function () { if (prev) prev(); resolve(); };
        var s = document.createElement('script');
        s.src = 'https://www.youtube.com/iframe_api';
        document.head.appendChild(s);
      });
      return apiReady;
    }
    boxes.forEach(function (box) {
      if (done.has(box)) return; done.add(box);
      var id = box.dataset.yt;
      var frame = box.querySelector('.yt-frame');
      var sound = box.querySelector('.yt-sound');
      var player = null, ready = false, inView = false, wantSound = false;
      function noCaptions() {
        try { player.unloadModule('captions'); player.unloadModule('cc'); } catch (e) {}
      }
      function create() {
        if (player) return;
        var slot = document.createElement('div');
        frame.insertBefore(slot, sound);
        loadApi().then(function () {
          player = new YT.Player(slot, {
            videoId: id,
            host: 'https://www.youtube-nocookie.com',
            playerVars: { autoplay: 1, mute: 1, controls: 0, disablekb: 1, fs: 0, rel: 0, playsinline: 1,
              modestbranding: 1, iv_load_policy: 3, cc_load_policy: 0, loop: 1, playlist: id, origin: location.origin },
            events: {
              onReady: function (e) {
                ready = true;
                var f = e.target.getIframe();
                f.setAttribute('tabindex', '-1');
                f.title = 'Café Niloufer video';
                if (!wantSound) e.target.mute();
                noCaptions();
                if (inView || wantSound) e.target.playVideo();
              },
              onStateChange: function (e) {
                if (e.data === YT.PlayerState.PLAYING) {
                  noCaptions();
                  setTimeout(function () { frame.classList.add('is-playing'); }, 600);
                } else if (e.data === YT.PlayerState.ENDED) {
                  e.target.seekTo(0); e.target.playVideo();
                }
              }
            }
          });
        });
      }
      sound.addEventListener('click', function () {
        wantSound = sound.getAttribute('aria-pressed') !== 'true';
        sound.setAttribute('aria-pressed', String(wantSound));
        sound.setAttribute('aria-label', wantSound ? 'Turn sound off' : 'Turn sound on');
        create();
        if (ready) {
          if (wantSound) { player.unMute(); player.setVolume(80); player.playVideo(); } else { player.mute(); }
        }
      });
      if (noMotion) return;
      if ('IntersectionObserver' in window) {
        new IntersectionObserver(function (entries) {
          inView = entries[0].isIntersecting;
          if (inView) { create(); if (ready) player.playVideo(); }
          else if (ready) player.pauseVideo();
        }, { threshold: 0.35 }).observe(frame);
      } else { inView = true; create(); }
    });
  })();

  }
  if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', function () { init(document); }); } else { init(document); }
  document.addEventListener('shopify:section:load', function (e) { init(e.target); });
})();
