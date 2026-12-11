/* Café Niloufer — "corporate store, carousel" homepage scripts (no dependencies) */
(function () {
  'use strict';

  var root = document.documentElement;
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var smooth = reduceMotion ? 'auto' : 'smooth';

  /* ----------------------------------------------------------
     1. Image fallback
     Images load from /images first. If one is missing, the
     <img data-remote="file.ext"> falls back to the live store's CDN.
     ---------------------------------------------------------- */
  var CDN = 'https://cafeniloufer.com/cdn/shop/files/';

  function useRemote(img) {
    if (img.dataset.fallbackDone) return;
    img.dataset.fallbackDone = '1';
    img.src = CDN + img.dataset.remote + '?width=' + (img.dataset.w || 900);
  }

  document.querySelectorAll('img[data-remote]').forEach(function (img) {
    if (img.complete && img.naturalWidth === 0 && img.getAttribute('src')) {
      useRemote(img);
    } else {
      img.addEventListener('error', function () { useRemote(img); });
    }
  });

  /* ----------------------------------------------------------
     2. Hero height: screen height minus everything above it
     ---------------------------------------------------------- */
  var slider = document.getElementById('heroSlider');

  function setChromeHeight() {
    if (!slider) return;
    var top = slider.getBoundingClientRect().top + window.scrollY;
    root.style.setProperty('--chrome-h', Math.round(top) + 'px');
  }
  setChromeHeight();
  window.addEventListener('resize', setChromeHeight);
  window.addEventListener('load', setChromeHeight);

  /* ----------------------------------------------------------
     3. Hero slider
     Text left, product right. Autoplays every 6s; pauses on hover /
     focus / Pause button; arrows, segments, keyboard and swipe.
     ---------------------------------------------------------- */
  if (slider) {
    var slides = slider.querySelectorAll('.slide');
    var packs = slider.querySelectorAll('.pack');
    var segs = slider.querySelectorAll('.hseg');
    var nowEl = document.getElementById('stageNow');
    var pauseBtn = document.getElementById('sliderPause');
    var DELAY = 6000;
    var count = slides.length;
    var current = 0;
    var timer = null;
    var userPaused = reduceMotion;
    var hovering = false;
    slider.style.setProperty('--slide-ms', DELAY + 'ms');

    function show(index) {
      current = (index + count) % count;
      slides.forEach(function (s, i) {
        var active = i === current;
        s.classList.toggle('is-active', active);
        s.setAttribute('aria-hidden', String(!active));
        if (active) {
          s.removeAttribute('inert');
          slider.style.setProperty('--hero-bg', s.dataset.bg);
          slider.classList.toggle('is-intro', s.classList.contains('slide-intro'));
          slider.style.setProperty('--hero-ink', s.dataset.ink);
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
      var paused = userPaused || hovering;
      slider.classList.toggle('is-paused', paused);
      if (paused) return;
      timer = setTimeout(function () { show(current + 1); }, DELAY);
    }
    function syncPauseBtn() {
      pauseBtn.setAttribute('aria-pressed', String(userPaused));
      pauseBtn.setAttribute('aria-label', userPaused ? 'Play slideshow' : 'Pause slideshow');
    }

    slider.querySelectorAll('.stage-arrow').forEach(function (btn) {
      btn.addEventListener('click', function () { show(current + Number(btn.dataset.dir)); });
    });
    segs.forEach(function (g, i) { g.addEventListener('click', function () { show(i); }); });
    pauseBtn.addEventListener('click', function () { userPaused = !userPaused; syncPauseBtn(); start(); });
    slider.addEventListener('mouseenter', function () { hovering = true; start(); });
    slider.addEventListener('mouseleave', function () { hovering = false; start(); });
    slider.addEventListener('focusin', function () { hovering = true; start(); });
    slider.addEventListener('focusout', function (e) { if (!slider.contains(e.relatedTarget)) { hovering = false; start(); } });
    slider.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') { show(current - 1); }
      if (e.key === 'ArrowRight') { show(current + 1); }
    });
    document.addEventListener('visibilitychange', function () { if (document.hidden) { stop(); } else { start(); } });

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

  /* ----------------------------------------------------------
     3b. Gift picker: choose a box from the list, it shows large
     on the left. Budget chips filter the list.
     ---------------------------------------------------------- */
  var gp = document.getElementById('giftPicker');
  if (gp) {
    var gpFeature = document.getElementById('gpFeature');
    var gpImg = document.getElementById('gpImg');
    var gpName = document.getElementById('gpName');
    var gpPrice = document.getElementById('gpPrice');
    var gpBadge = document.getElementById('gpBadge');
    var gpAdd = document.getElementById('gpAdd');
    var gpEmpty = document.getElementById('gpEmpty');
    var gpItems = Array.prototype.slice.call(gp.querySelectorAll('.gp-item'));
    var gpChips = gp.querySelectorAll('.gp-chip');

    function pickGift(btn) {
      gpItems.forEach(function (b) {
        var on = b === btn;
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-pressed', String(on));
      });
      var thumb = btn.querySelector('img');
      var src = thumb.currentSrc || thumb.src;
      var out = btn.dataset.out === '1';
      gpFeature.dataset.name = btn.dataset.name;
      gpFeature.dataset.price = btn.dataset.price;
      gpFeature.dataset.img = src;
      gpImg.classList.add('is-swapping');
      setTimeout(function () {
        gpImg.src = src;
        gpImg.alt = btn.dataset.name;
        gpImg.classList.remove('is-swapping');
      }, reduceMotion ? 0 : 180);
      gpName.textContent = btn.dataset.name;
      gpPrice.textContent = '₹' + Number(btn.dataset.price).toLocaleString('en-IN');
      gpBadge.textContent = out ? 'Sold out' : 'In stock';
      gpBadge.className = 'badge ' + (out ? 'badge-muted' : 'badge-ok');
      gpAdd.disabled = out;
      gpAdd.textContent = out ? 'Sold out' : 'Add to cart';
    }
    gpItems.forEach(function (b) {
      b.addEventListener('click', function () {
        pickGift(b);
        /* phones: the big view is above the list, so bring it into view */
        if (window.matchMedia('(max-width: 900px)').matches) {
          gpFeature.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
        }
      });
    });
    gpChips.forEach(function (chip) {
      chip.addEventListener('click', function () {
        gpChips.forEach(function (c) {
          var on = c === chip;
          c.classList.toggle('is-active', on);
          c.setAttribute('aria-pressed', String(on));
        });
        var band = chip.dataset.band;
        var firstShown = null;
        gpItems.forEach(function (b) {
          var li = b.parentElement;
          li.hidden = band !== 'all' && li.dataset.band !== band;
          if (!li.hidden && !firstShown) firstShown = b;
        });
        gpEmpty.hidden = !!firstShown;
        var active = gp.querySelector('.gp-item.is-active');
        if (firstShown && (!active || active.parentElement.hidden)) pickGift(firstShown);
      });
    });
  }

  /* ----------------------------------------------------------
     4. Shop grid: category filter + sort + search
     All three work together on #productGrid.
     ---------------------------------------------------------- */
  var shop = document.getElementById('shop');
  var grid = document.getElementById('productGrid');
  var cards = Array.prototype.slice.call(grid.querySelectorAll('.product'));
  var segBtns = document.querySelectorAll('.seg-btn');
  var sortSelect = document.getElementById('sortSelect');
  var resultCount = document.getElementById('resultCount');
  var noResults = document.getElementById('noResults');
  var searchForm = document.getElementById('searchForm');
  var searchInput = document.getElementById('searchInput');
  var searchNote = document.getElementById('searchNote');
  var searchTerm = document.getElementById('searchTerm');
  var state = { filter: 'all', sort: 'featured', query: '' };

  function applyShop() {
    var q = state.query.toLowerCase();
    var shown = 0;

    var sorted = cards.slice().sort(function (a, b) {
      if (state.sort === 'price-asc') return a.dataset.price - b.dataset.price;
      if (state.sort === 'price-desc') return b.dataset.price - a.dataset.price;
      return a.dataset.order - b.dataset.order;
    });
    sorted.forEach(function (card) { grid.appendChild(card); });

    cards.forEach(function (card) {
      var matchCat = state.filter === 'all' || card.dataset.cat === state.filter;
      var matchQuery = !q || card.dataset.name.toLowerCase().indexOf(q) !== -1 || card.dataset.cat.indexOf(q) !== -1;
      card.hidden = !(matchCat && matchQuery);
      if (!card.hidden) shown += 1;
    });

    resultCount.textContent = shown + (shown === 1 ? ' product' : ' products');
    grid.scrollLeft = 0;
    updateRails();
    noResults.hidden = shown > 0;
    searchNote.hidden = !state.query;
    searchTerm.textContent = state.query;
  }

  function setFilter(filter) {
    state.filter = filter;
    segBtns.forEach(function (b) {
      var on = b.dataset.filter === filter;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-pressed', String(on));
    });
    applyShop();
  }

  segBtns.forEach(function (btn) {
    btn.addEventListener('click', function () { setFilter(btn.dataset.filter); });
  });
  sortSelect.addEventListener('change', function () { state.sort = sortSelect.value; applyShop(); });

  /* links that jump to the shop with a category already chosen */
  document.querySelectorAll('[data-jump]').forEach(function (link) {
    link.addEventListener('click', function (e) {
      e.preventDefault();
      state.query = '';
      searchInput.value = '';
      setFilter(link.dataset.jump);
      shop.scrollIntoView({ behavior: smooth });
    });
  });

  /* search: filters as you type; Enter jumps to the results */
  searchInput.addEventListener('input', function () {
    state.query = searchInput.value.trim();
    if (state.query && state.filter !== 'all') { setFilter('all'); } else { applyShop(); } /* search across every category */
  });
  searchForm.addEventListener('submit', function (e) {
    e.preventDefault(); /* prototype: search the products on this page */
    state.query = searchInput.value.trim();
    if (state.query) setFilter('all'); else applyShop();
    shop.scrollIntoView({ behavior: smooth });
  });

  function resetShop() {
    state.query = '';
    searchInput.value = '';
    sortSelect.value = 'featured';
    state.sort = 'featured';
    setFilter('all');
  }
  document.getElementById('searchClear').addEventListener('click', resetShop);
  document.getElementById('resetAll').addEventListener('click', resetShop);

  /* applyShop runs again once the carousels are set up (below) */

  /* ----------------------------------------------------------
     4b. Carousels: arrows, disabled ends and a progress line
     ---------------------------------------------------------- */
  var rails = Array.prototype.slice.call(document.querySelectorAll('.rail'));

  function updateRail(rail) {
    var max = rail.scrollWidth - rail.clientWidth;
    var at = rail.scrollLeft;
    document.querySelectorAll('.rail-btn[data-rail="' + rail.id + '"]').forEach(function (btn) {
      btn.disabled = Number(btn.dataset.dir) < 0 ? at <= 2 : at >= max - 2;
    });
    var bar = document.querySelector('[data-progress="' + rail.id + '"]');
    if (bar) {
      var visible = rail.scrollWidth ? rail.clientWidth / rail.scrollWidth : 1;
      bar.style.width = Math.min(100, visible * 100) + '%';
      bar.style.left = (max > 0 ? (at / max) * (1 - visible) * 100 : 0) + '%';
      bar.parentNode.classList.toggle('is-full', max <= 2);
    }
  }
  function updateRails() { rails.forEach(updateRail); }

  rails.forEach(function (rail) {
    rail.addEventListener('scroll', function () { updateRail(rail); }, { passive: true });
  });
  document.querySelectorAll('.rail-btn').forEach(function (btn) {
    var rail = document.getElementById(btn.dataset.rail);
    btn.addEventListener('click', function () {
      var card = rail.querySelector('.product:not([hidden])');
      var gap = parseFloat(getComputedStyle(rail).columnGap) || 0;
      var step = card ? card.getBoundingClientRect().width + gap : rail.clientWidth;
      var perView = Math.max(1, Math.floor((rail.clientWidth + gap + 1) / step)); /* whole cards in view */
      rail.scrollBy({ left: Number(btn.dataset.dir) * step * perView, behavior: smooth });
    });
  });
  window.addEventListener('resize', updateRails);
  window.addEventListener('load', updateRails);
  applyShop();

  /* ----------------------------------------------------------
     5. Quantity steppers (cards and cart lines share the style)
     ---------------------------------------------------------- */
  function clampQty(n) { return Math.max(1, Math.min(20, n || 1)); }

  document.querySelectorAll('.product .qty').forEach(function (qty) {
    var input = qty.querySelector('.qty-input');
    qty.querySelectorAll('.qty-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        input.value = clampQty(Number(input.value) + Number(btn.dataset.step));
      });
    });
    input.addEventListener('change', function () { input.value = clampQty(Number(input.value)); });
  });

  /* ----------------------------------------------------------
     6. Drawers (menu + cart)
     ---------------------------------------------------------- */
  var overlay = document.getElementById('overlay');
  var menuDrawer = document.getElementById('menuDrawer');
  var cartDrawer = document.getElementById('cartDrawer');
  var openDrawer = null;
  var lastFocus = null;

  function open(drawer) {
    if (openDrawer === drawer) return;
    if (openDrawer) close(true);
    lastFocus = document.activeElement;
    openDrawer = drawer;
    drawer.hidden = false;
    overlay.hidden = false;
    document.body.classList.add('is-locked');
    requestAnimationFrame(function () {
      drawer.classList.add('is-open');
      overlay.classList.add('is-open');
      var first = drawer.querySelector('[data-close]');
      if (first) first.focus();
    });
  }

  function close(keepFocus) {
    if (!openDrawer) return;
    var drawer = openDrawer;
    openDrawer = null;
    drawer.classList.remove('is-open');
    overlay.classList.remove('is-open');
    document.body.classList.remove('is-locked');
    setTimeout(function () {
      if (openDrawer !== drawer) drawer.hidden = true;
      if (!openDrawer) overlay.hidden = true;
    }, reduceMotion ? 0 : 300);
    if (!keepFocus && lastFocus) lastFocus.focus();
  }

  document.getElementById('menuOpen').addEventListener('click', function () { open(menuDrawer); });
  document.getElementById('cartOpen').addEventListener('click', function () { open(cartDrawer); });
  overlay.addEventListener('click', function () { close(); });
  document.querySelectorAll('[data-close]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      close();
      if (btn.dataset.goto) document.querySelector(btn.dataset.goto).scrollIntoView({ behavior: smooth });
    });
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') close();
    if (e.key === 'Tab' && openDrawer) { /* keep Tab inside the open drawer */
      var f = openDrawer.querySelectorAll('a[href], button:not([disabled]), input');
      var visible = Array.prototype.filter.call(f, function (el) { return el.offsetParent !== null; });
      if (!visible.length) return;
      var first = visible[0], last = visible[visible.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });

  /* ----------------------------------------------------------
     7. Cart (demo only, kept in memory — in Shopify, replace with
        /cart/add.js, /cart/change.js and /cart.js)
     ---------------------------------------------------------- */
  var cart = []; /* [{ name, price, qty, img }] */
  var cartCount = document.getElementById('cartCount');
  var cartHeaderTotal = document.getElementById('cartHeaderTotal');
  var cartLines = document.getElementById('cartLines');
  var cartEmpty = document.getElementById('cartEmpty');
  var cartFoot = document.getElementById('cartFoot');
  var cartTotal = document.getElementById('cartTotal');
  var drawerCount = document.getElementById('drawerCount');
  var toast = document.getElementById('toast');
  var toastTimer = null;

  function rupees(n) { return '₹' + n.toLocaleString('en-IN'); }

  function el(tag, cls, text) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function showToast(text) {
    toast.textContent = text;
    toast.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toast.classList.remove('is-on'); }, 2200);
  }

  function renderCart() {
    var count = 0, total = 0;
    cartLines.textContent = '';

    cart.forEach(function (item, index) {
      count += item.qty;
      total += item.qty * item.price;

      var line = el('li', 'cart-line');
      var img = el('img');
      img.src = item.img; img.alt = ''; img.width = 64; img.height = 64;
      line.appendChild(img);
      line.appendChild(el('span', 'cart-line-name', item.name));
      line.appendChild(el('span', 'cart-line-price', rupees(item.price * item.qty)));

      var qty = el('div', 'qty');
      var minus = el('button', 'qty-btn', '−');
      minus.type = 'button';
      minus.setAttribute('aria-label', 'Decrease quantity of ' + item.name);
      minus.addEventListener('click', function () { changeQty(index, -1); });
      var plus = el('button', 'qty-btn', '+');
      plus.type = 'button';
      plus.setAttribute('aria-label', 'Increase quantity of ' + item.name);
      plus.addEventListener('click', function () { changeQty(index, 1); });
      qty.appendChild(minus);
      qty.appendChild(el('span', 'qty-input', String(item.qty)));
      qty.appendChild(plus);
      line.appendChild(qty);

      var remove = el('button', 'cart-remove', 'Remove');
      remove.type = 'button';
      remove.setAttribute('aria-label', 'Remove ' + item.name);
      remove.addEventListener('click', function () { changeQty(index, -item.qty); });
      line.appendChild(remove);

      cartLines.appendChild(line);
    });

    var empty = cart.length === 0;
    cartEmpty.hidden = !empty;
    cartFoot.hidden = empty;
    cartTotal.textContent = rupees(total);
    cartHeaderTotal.textContent = rupees(total);
    cartCount.textContent = String(count);
    drawerCount.textContent = empty ? '' : '(' + count + ')';
  }

  function changeQty(index, delta) {
    cart[index].qty = Math.min(20, cart[index].qty + delta);
    if (cart[index].qty <= 0) cart.splice(index, 1);
    renderCart();
  }

  document.querySelectorAll('.add-to-cart').forEach(function (btn) {
    var label = btn.textContent;
    btn.addEventListener('click', function () {
      var card = btn.closest('[data-name]');
      var name = card.dataset.name;
      var price = Number(card.dataset.price);
      var input = card.querySelector('.qty-input');
      var qty = input ? clampQty(Number(input.value)) : 1;
      var media = card.querySelector('.product-media img');
      var img = media ? (media.currentSrc || media.src) : (card.dataset.img || '');

      var existing = cart.filter(function (i) { return i.name === name; })[0];
      if (existing) { existing.qty = Math.min(20, existing.qty + qty); }
      else { cart.push({ name: name, price: price, qty: qty, img: img }); }
      renderCart();

      if (input) input.value = 1;
      cartCount.classList.remove('bump');
      void cartCount.offsetWidth; /* restart the animation */
      cartCount.classList.add('bump');
      showToast(qty + ' × ' + name + ' added to cart');

      btn.textContent = 'Added';
      btn.classList.add('is-added');
      setTimeout(function () { btn.textContent = label; btn.classList.remove('is-added'); }, 1200);
    });
  });

  renderCart();

  /* ----------------------------------------------------------
     8. Chai through the day: mark the moment for the current
        Hyderabad time (Asia/Kolkata), whatever the visitor's zone
     ---------------------------------------------------------- */
  var slotsEls = Array.prototype.slice.call(document.querySelectorAll('#teaTimeline .slot'));
  var clockNow = document.getElementById('clockNow');

  function hyderabadNow() {
    try {
      var parts = new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', hour: 'numeric', minute: '2-digit', hour12: false }).formatToParts(new Date());
      var h = 0, m = 0;
      parts.forEach(function (p) { if (p.type === 'hour') h = Number(p.value) % 24; if (p.type === 'minute') m = Number(p.value); });
      return { h: h, m: m };
    } catch (e) {
      var d = new Date();
      return { h: d.getHours(), m: d.getMinutes() };
    }
  }

  function updateTimeline() {
    if (!slotsEls.length) return;
    var now = hyderabadNow();
    var hour = now.h + now.m / 60;
    var h12 = now.h % 12 || 12;
    clockNow.textContent = h12 + ':' + (now.m < 10 ? '0' : '') + now.m + (now.h < 12 ? ' AM' : ' PM');

    var starts = slotsEls.map(function (s) { return Number(s.dataset.start); });
    var activeIndex = -1;
    starts.forEach(function (start, i) { if (hour >= start) activeIndex = i; });
    var label = 'Now';
    if (activeIndex === -1) { activeIndex = 0; label = 'Up next'; } /* before the first moment */
    if (activeIndex === slotsEls.length - 1 && hour >= 22) { activeIndex = 0; label = 'Tomorrow'; } /* late night */

    slotsEls.forEach(function (slot, i) {
      var on = i === activeIndex;
      var flag = slot.querySelector('.slot-flag');
      slot.classList.toggle('is-now', on);
      slot.classList.toggle('is-past', label === 'Now' && i < activeIndex);
      flag.hidden = !on;
      flag.textContent = on ? label : '';
      if (on) { slot.setAttribute('aria-current', 'time'); } else { slot.removeAttribute('aria-current'); }
    });
    return slotsEls[activeIndex];
  }

  var currentSlot = updateTimeline();
  setInterval(updateTimeline, 60000);

  /* bring the current moment into view where the timeline scrolls sideways */
  var timeline = document.getElementById('teaTimeline');
  if (currentSlot && timeline && timeline.scrollWidth > timeline.clientWidth) {
    timeline.scrollLeft = currentSlot.offsetLeft - timeline.offsetLeft - 8;
  }

  /* Offers & news strip: on desktop it starts exactly where the search bar ends */
  (function () {
    var search = document.querySelector('#searchForm');
    var inner = document.querySelector('.cat-nav-inner');
    var strip = document.querySelector('.news-marquee');
    if (!search || !inner || !strip) return;
    function alignStrip() {
      if (window.matchMedia('(max-width: 900px)').matches) { strip.style.removeProperty('flex-basis'); return; }
      var w = inner.getBoundingClientRect().right - search.getBoundingClientRect().right;
      var pad = parseFloat(getComputedStyle(inner).paddingRight) || 0;
      strip.style.flexBasis = Math.max(260, Math.round(w - pad)) + 'px';
    }
    alignStrip();
    window.addEventListener('resize', alignStrip);
    window.addEventListener('load', alignStrip);
  })();

  /* UGC reels: muted reels play while on screen; tap to pause / play,
     speaker button for sound (one reel with sound at a time). */
  (function () {
    var cards = Array.prototype.slice.call(document.querySelectorAll('.ugc-card'));
    if (!cards.length) return;
    var noMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    function setState(card) { card.classList.toggle('is-playing', !card.querySelector('video').paused); }
    cards.forEach(function (card, i) {
      var video = card.querySelector('video');
      var play = card.querySelector('.ugc-play');
      var sound = card.querySelector('.ugc-sound');
      card.userPaused = noMotion;
      video.addEventListener('play', function () { setState(card); play.setAttribute('aria-label', 'Pause reel ' + (i + 1)); });
      video.addEventListener('pause', function () { setState(card); play.setAttribute('aria-label', 'Play reel ' + (i + 1)); });
      play.addEventListener('click', function () {
        if (video.paused) { card.userPaused = false; video.play().catch(function () {}); }
        else { card.userPaused = true; video.pause(); }
      });
      sound.addEventListener('click', function () {
        var on = video.muted;
        cards.forEach(function (c) {
          var v = c.querySelector('video');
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
        if (e.isIntersecting && e.intersectionRatio >= 0.6) {
          if (!card.userPaused) video.play().catch(function () {});
        } else if (!video.paused) {
          video.pause();
        }
      });
    }, { threshold: [0, 0.6] });
    cards.forEach(function (c) { io.observe(c); });
  })();

  /* About video: YouTube IFrame API player. Muted autoplay loop while on
     screen, no controls, captions switched off; the cover image stays on
     top until the video is actually playing. Speaker button for sound. */
  (function () {
    var boxes = Array.prototype.slice.call(document.querySelectorAll('.about-video[data-yt]'));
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
})();
(function () {
  /* Mobile search icon: shows / hides the header search bar */
  (function () {
    var header = document.querySelector('.site-header');
    var toggle = header && header.querySelector('.search-toggle');
    var form = header && header.querySelector('form[role="search"]');
    if (!toggle || !form) return;
    var input = form.querySelector('input');
    if (!form.id) form.id = 'headerSearch';
    toggle.setAttribute('aria-controls', form.id);
    function set(open) {
      header.classList.toggle('search-open', open);
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? 'Close search' : 'Search');
      if (open && input) input.focus();
    }
    toggle.addEventListener('click', function () { set(!header.classList.contains('search-open')); });
    form.addEventListener('keydown', function (e) { if (e.key === 'Escape') { set(false); toggle.focus(); } });
  })();
})();

/* Mobile: hide the Offers & news strip while scrolling down.
   The header is sticky, so folding the strip shifts the page a little;
   changes are ignored for a moment after each toggle so that shift is
   not mistaken for the visitor scrolling back up. */
(function () {
  var header = document.querySelector('.site-header');
  if (!header || !header.querySelector('.news-marquee')) return;
  var mq = window.matchMedia('(max-width: 900px)');
  var lastY = window.pageYOffset, ticking = false, lockUntil = 0;
  function setHidden(h) {
    if (header.classList.contains('news-hidden') === h) return;
    header.classList.toggle('news-hidden', h);
    lockUntil = Date.now() + 450;
  }
  function update() {
    ticking = false;
    var y = window.pageYOffset;
    if (!mq.matches || y < 80) { setHidden(false); lastY = y; return; }
    if (Date.now() < lockUntil) { lastY = y; return; }
    if (y > lastY + 8) setHidden(true);
    else if (y < lastY - 24) setHidden(false);
    else return;
    lastY = y;
  }
  window.addEventListener('scroll', function () {
    if (!ticking) { ticking = true; window.requestAnimationFrame(update); }
  }, { passive: true });
  mq.addEventListener ? mq.addEventListener('change', update) : mq.addListener(update);
})();
