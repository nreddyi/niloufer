/* ==========================================================
   Café Niloufer — homepage "store, creative" scripts
   Hero slider, shop filters + carousel, search panel,
   sun-arc tea timeline, drawers and a demo cart.
   In Shopify: cart calls go to /cart/add.js and /cart.js,
   search to /search/suggest.json.
   ========================================================== */
(function () {
  'use strict';

  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var money = function (n) { return '₹' + Number(n).toLocaleString('en-IN'); };

  /* ---------- Images: local file first, live store CDN as fallback ---------- */
  var CDN = 'https://cafeniloufer.com/cdn/shop/files/';
  $$('img[data-remote]').forEach(function (img) {
    var swap = function () {
      if (img.dataset.fallback) return;
      img.dataset.fallback = '1';
      img.src = CDN + img.dataset.remote + '?width=' + (img.dataset.w || 800);
    };
    img.addEventListener('error', swap);
    if (img.complete && img.naturalWidth === 0 && img.getAttribute('src')) swap();
  });

  /* ---------- Header height (hero fills the rest of the screen) ---------- */
  var header = $('#siteHeader');
  var setChrome = function () { document.documentElement.style.setProperty('--header-h', header.offsetHeight + 'px'); };
  setChrome();
  window.addEventListener('resize', setChrome);
  if (window.ResizeObserver) new ResizeObserver(setChrome).observe(header);

  /* ---------- Toast ---------- */
  var toastEl = $('#toast');
  var toastTimer;
  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('is-on'); }, 2400);
  }

  /* ---------- Hero slider (best sellers) ---------- */
  (function () {
    var hero = $('#heroSlider');
    if (!hero) return;
    var slides = $$('.slide', hero);
    var tabs = $$('.hseg', hero);
    var nowEl = $('#stageNow');
    var pauseBtn = $('#sliderPause');
    var DELAY = 6000;
    var current = 0, timer = null, userPaused = reduceMotion, hoverPaused = false;
    hero.style.setProperty('--slide-ms', DELAY + 'ms');

    function show(i) {
      current = (i + slides.length) % slides.length;
      slides.forEach(function (el, k) {
        var on = k === current;
        el.classList.toggle('is-active', on);
        if (on) el.removeAttribute('aria-hidden'); else el.setAttribute('aria-hidden', 'true');
        $$('a, button', el).forEach(function (f) { f.tabIndex = on ? 0 : -1; });
        if (on) {
          hero.style.setProperty('--hero-bg', el.dataset.bg);
          hero.style.setProperty('--hero-ink', el.dataset.ink);
          hero.classList.toggle('is-intro', el.classList.contains('slide-intro'));
        }
      });
      tabs.forEach(function (el, k) {
        var on = k === current;
        el.classList.toggle('is-active', on);
        if (on) el.setAttribute('aria-current', 'true'); else el.removeAttribute('aria-current');
        el.classList.toggle('is-done', k < current);
        var bar = $('i', el);
        if (bar) { bar.style.animation = 'none'; void bar.offsetWidth; bar.style.animation = ''; }
      });
      if (nowEl) nowEl.textContent = String(current + 1).padStart(2, '0');
      schedule();
    }
    function schedule() {
      clearTimeout(timer);
      var paused = userPaused || hoverPaused;
      hero.classList.toggle('is-paused', paused);
      if (!paused) timer = setTimeout(function () { show(current + 1); }, DELAY);
    }
    tabs.forEach(function (t, k) { t.addEventListener('click', function () { show(k); }); });
    $$('.stage-arrow', hero).forEach(function (b) { b.addEventListener('click', function () { show(current + Number(b.dataset.dir)); }); });
    pauseBtn.addEventListener('click', function () {
      userPaused = !userPaused;
      pauseBtn.setAttribute('aria-pressed', String(userPaused));
      pauseBtn.setAttribute('aria-label', userPaused ? 'Play slideshow' : 'Pause slideshow');
      schedule();
    });
    if (reduceMotion) { pauseBtn.setAttribute('aria-pressed', 'true'); pauseBtn.setAttribute('aria-label', 'Play slideshow'); }
    hero.addEventListener('mouseenter', function () { hoverPaused = true; schedule(); });
    hero.addEventListener('mouseleave', function () { hoverPaused = false; schedule(); });
    hero.addEventListener('focusin', function () { hoverPaused = true; schedule(); });
    hero.addEventListener('focusout', function (e) { if (!hero.contains(e.relatedTarget)) { hoverPaused = false; schedule(); } });
    hero.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') show(current + 1);
      else if (e.key === 'ArrowLeft') show(current - 1);
    });
    var x0 = null;
    hero.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; }, { passive: true });
    hero.addEventListener('touchend', function (e) {
      if (x0 === null) return;
      var dx = e.changedTouches[0].clientX - x0;
      if (Math.abs(dx) > 50) show(current + (dx < 0 ? 1 : -1));
      x0 = null;
    });
    document.addEventListener('visibilitychange', function () { if (document.hidden) clearTimeout(timer); else schedule(); });
    show(0);
  })();

  /* ---------- Carousels ---------- */
  var rails = {};
  function railStep(rail) {
    var card = $$(':scope > .product', rail).filter(function (c) { return !c.hidden; })[0];
    if (!card) return { step: rail.clientWidth, per: 1 };
    var gap = parseFloat(getComputedStyle(rail).columnGap) || 0;
    var step = card.getBoundingClientRect().width + gap;
    var per = Math.max(1, Math.floor((rail.clientWidth + gap + 1) / step));
    return { step: step, per: per };
  }
  function updateRail(id) {
    var rail = document.getElementById(id);
    if (!rail) return;
    var max = rail.scrollWidth - rail.clientWidth;
    var x = rail.scrollLeft;
    $$('.rail-btn[data-rail="' + id + '"]').forEach(function (b) {
      var dir = Number(b.dataset.dir);
      b.disabled = dir < 0 ? x <= 2 : x >= max - 2;
    });
    var bar = $('[data-progress="' + id + '"]');
    if (bar) {
      var prog = bar.parentElement;
      var ratio = rail.scrollWidth ? rail.clientWidth / rail.scrollWidth : 1;
      prog.classList.toggle('is-full', ratio >= 0.995);
      bar.style.width = (ratio * 100) + '%';
      bar.style.left = (max > 0 ? (x / max) * (1 - ratio) * 100 : 0) + '%';
    }
  }
  $$('.rail[id]').forEach(function (rail) {
    rails[rail.id] = rail;
    rail.addEventListener('scroll', function () { updateRail(rail.id); }, { passive: true });
    updateRail(rail.id);
  });
  $$('.rail-btn[data-rail]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var rail = rails[btn.dataset.rail];
      var m = railStep(rail);
      rail.scrollBy({ left: Number(btn.dataset.dir) * m.step * m.per, behavior: reduceMotion ? 'auto' : 'smooth' });
    });
  });
  window.addEventListener('resize', function () { Object.keys(rails).forEach(updateRail); });

  /* ---------- Quantity steppers ---------- */
  document.addEventListener('click', function (e) {
    var b = e.target.closest('.product .qty-btn');
    if (!b) return;
    var input = $('.qty-input', b.closest('.qty'));
    var v = Math.min(20, Math.max(1, (parseInt(input.value, 10) || 1) + Number(b.dataset.step)));
    input.value = v;
  });
  $$('.product .qty-input').forEach(function (input) {
    input.addEventListener('change', function () {
      input.value = Math.min(20, Math.max(1, parseInt(input.value, 10) || 1));
    });
  });

  /* ---------- Shop: filter, sort, search ---------- */
  var grid = $('#productGrid');
  var cards = $$(':scope > .product', grid);
  var state = { filter: 'all', sort: 'featured', query: '' };
  var shopSearch = $('#shopSearch');

  function applyShop() {
    var sorted = cards.slice().sort(function (a, b) {
      if (state.sort === 'price-asc') return a.dataset.price - b.dataset.price || a.dataset.order - b.dataset.order;
      if (state.sort === 'price-desc') return b.dataset.price - a.dataset.price || a.dataset.order - b.dataset.order;
      return a.dataset.order - b.dataset.order;
    });
    sorted.forEach(function (c) { grid.appendChild(c); });
    var q = state.query.trim().toLowerCase();
    var shown = 0;
    cards.forEach(function (c) {
      var ok = (state.filter === 'all' || c.dataset.cat === state.filter) && (!q || c.dataset.name.toLowerCase().indexOf(q) > -1);
      c.hidden = !ok;
      if (ok) shown++;
    });
    $('#resultCount').textContent = shown + (shown === 1 ? ' product' : ' products');
    $('#noResults').hidden = shown > 0;
    $('#searchNote').hidden = !q;
    $('#searchTerm').textContent = state.query.trim();
    $$('.cat-opt').forEach(function (b) {
      var on = b.dataset.filter === state.filter;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-pressed', String(on));
    });
    grid.scrollLeft = 0;
    updateRail('productGrid');
  }
  $$('.cat-opt').forEach(function (b) {
    b.addEventListener('click', function () { state.filter = b.dataset.filter; applyShop(); });
  });
  $$('input[name="sort"]').forEach(function (r) {
    r.addEventListener('change', function () { if (r.checked) { state.sort = r.value; applyShop(); } });
  });
  shopSearch.addEventListener('input', function () {
    state.query = shopSearch.value;
    if (state.query.trim()) state.filter = 'all';
    applyShop();
  });
  function resetShop() {
    state.filter = 'all'; state.query = ''; shopSearch.value = '';
    applyShop();
  }
  $('#searchClear').addEventListener('click', resetShop);
  $('#resetAll').addEventListener('click', resetShop);
  $$('[data-jump]').forEach(function (a) {
    a.addEventListener('click', function () {
      state.filter = a.dataset.jump; state.query = ''; shopSearch.value = '';
      applyShop();
    });
  });

  /* ---------- Overlay, drawers and search panel ---------- */
  var overlay = $('#overlay');
  var openPanel = null, lastFocus = null;
  var FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])';

  function open(panel, focusEl) {
    if (openPanel) close(true);
    lastFocus = document.activeElement;
    openPanel = panel;
    panel.hidden = false;
    overlay.hidden = false;
    document.body.classList.add('is-locked');
    requestAnimationFrame(function () {
      panel.classList.add('is-open');
      overlay.classList.add('is-open');
      var f = focusEl || $(FOCUSABLE, panel);
      if (f) f.focus();
    });
  }
  function close(instant) {
    if (!openPanel) return;
    var panel = openPanel;
    openPanel = null;
    panel.classList.remove('is-open');
    overlay.classList.remove('is-open');
    document.body.classList.remove('is-locked');
    var done = function () { panel.hidden = true; overlay.hidden = true; };
    if (instant || reduceMotion) done(); else setTimeout(done, 300);
    if (!instant && lastFocus && lastFocus.focus) lastFocus.focus();
  }
  overlay.addEventListener('click', function () { close(); });
  document.addEventListener('keydown', function (e) {
    if (!openPanel) return;
    if (e.key === 'Escape') { close(); return; }
    if (e.key === 'Tab') {
      var f = $$(FOCUSABLE, openPanel).filter(function (el) { return el.offsetParent !== null; });
      if (!f.length) return;
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });
  $$('[data-close]').forEach(function (el) {
    el.addEventListener('click', function () {
      close();
      var goto = el.dataset.goto;
      if (goto) { var t = $(goto); if (t) t.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth' }); }
    });
  });
  $('#menuOpen').addEventListener('click', function () { open($('#menuDrawer')); });
  $('#cartOpen').addEventListener('click', function () { open($('#cartDrawer')); });

  /* ---------- Search panel (live results from products on the page) ---------- */
  var searchPanel = $('#searchPanel');
  var searchInput = $('#searchInput');
  var searchResults = $('#searchResults');
  var searchEmpty = $('#searchEmpty');
  var catalog = [];
  $$('.rail > .product').forEach(function (c) {
    var img = $('.product-media img', c);
    var link = $('.product-media', c);
    var btn = $('.add-to-cart', c);
    var key = c.dataset.name;
    if (catalog.some(function (p) { return p.name === key; })) return;
    catalog.push({
      name: key,
      price: Number(c.dataset.price),
      img: img ? img.currentSrc || img.src : '',
      href: link ? link.getAttribute('href') : '#',
      soldOut: !btn
    });
  });

  function renderSearch() {
    var q = searchInput.value.trim().toLowerCase();
    searchResults.innerHTML = '';
    if (!q) { searchEmpty.hidden = true; return; }
    var hits = catalog.filter(function (p) { return p.name.toLowerCase().indexOf(q) > -1; });
    searchEmpty.hidden = hits.length > 0;
    hits.forEach(function (p) {
      var li = document.createElement('li');
      li.className = 'search-hit';
      var img = document.createElement('img');
      img.src = p.img; img.alt = ''; img.width = 56; img.height = 56;
      var info = document.createElement('div');
      var a = document.createElement('a');
      a.className = 'search-hit-name'; a.href = p.href; a.textContent = p.name;
      var pr = document.createElement('span');
      pr.className = 'search-hit-price'; pr.textContent = money(p.price) + (p.soldOut ? ' · Sold out' : '');
      info.appendChild(a); info.appendChild(pr);
      li.appendChild(img); li.appendChild(info);
      if (!p.soldOut) {
        var b = document.createElement('button');
        b.type = 'button'; b.className = 'btn btn-primary'; b.textContent = 'Add';
        b.setAttribute('aria-label', 'Add ' + p.name + ' to cart');
        b.addEventListener('click', function () { addToCart(p.name, p.price, p.img, 1); });
        li.appendChild(b);
      }
      searchResults.appendChild(li);
    });
  }
  /* header search bar: Enter / Search opens the results panel */
  var headForm = $('#headSearchForm');
  var headSearch = $('#headSearch');
  if (headForm) headForm.addEventListener('submit', function (e) {
    e.preventDefault();
    searchInput.value = headSearch.value;
    renderSearch();
    open(searchPanel, searchInput);
  });
  searchInput.addEventListener('input', renderSearch);
  $$('.chip[data-q]', searchPanel).forEach(function (c) {
    c.addEventListener('click', function () { searchInput.value = c.dataset.q; renderSearch(); searchInput.focus(); });
  });

  /* ---------- Cart (demo, in memory) ---------- */
  var cart = [];
  var cartLines = $('#cartLines');

  function addToCart(name, price, img, qty) {
    var line = cart.filter(function (l) { return l.name === name; })[0];
    if (line) line.qty = Math.min(99, line.qty + qty);
    else cart.push({ name: name, price: price, img: img, qty: qty });
    renderCart();
    var count = $('#cartCount');
    count.classList.remove('bump'); void count.offsetWidth; count.classList.add('bump');
    toast('Added ' + qty + ' × ' + name);
  }
  function renderCart() {
    var items = 0, total = 0;
    cartLines.innerHTML = '';
    cart.forEach(function (l, i) {
      items += l.qty; total += l.qty * l.price;
      var li = document.createElement('li');
      li.className = 'cart-line';
      li.innerHTML =
        '<img alt="" width="64" height="64">' +
        '<p class="cart-line-name"></p>' +
        '<p class="cart-line-price"></p>' +
        '<div class="qty"><button type="button" class="qty-btn" data-cart-step="-1">−</button>' +
        '<span class="qty-input" aria-live="polite"></span>' +
        '<button type="button" class="qty-btn" data-cart-step="1">+</button></div>' +
        '<button type="button" class="cart-remove">Remove</button>';
      $('img', li).src = l.img;
      $('.cart-line-name', li).textContent = l.name;
      $('.cart-line-price', li).textContent = money(l.price * l.qty);
      $('.qty-input', li).textContent = l.qty;
      $('[data-cart-step="-1"]', li).setAttribute('aria-label', 'Decrease quantity of ' + l.name);
      $('[data-cart-step="1"]', li).setAttribute('aria-label', 'Increase quantity of ' + l.name);
      $('.cart-remove', li).setAttribute('aria-label', 'Remove ' + l.name);
      $$('[data-cart-step]', li).forEach(function (b) {
        b.addEventListener('click', function () {
          l.qty += Number(b.dataset.cartStep);
          if (l.qty < 1) cart.splice(i, 1);
          renderCart();
          var again = $$('.cart-line')[Math.min(i, cart.length - 1)];
          if (again) $('.qty-btn[data-cart-step="' + b.dataset.cartStep + '"]', again).focus();
        });
      });
      $('.cart-remove', li).addEventListener('click', function () {
        cart.splice(i, 1); renderCart();
        var f = $('.cart-remove') || $('#cartDrawer [data-close]');
        if (f) f.focus();
      });
      cartLines.appendChild(li);
    });
    $('#cartCount').textContent = items;
    $('#cartHeaderTotal').textContent = money(total);
    $('#cartTotal').textContent = money(total);
    $('#drawerCount').textContent = items ? '(' + items + ')' : '';
    $('#cartEmpty').hidden = items > 0;
    $('#cartFoot').hidden = items === 0;
    cartLines.hidden = items === 0;
  }
  document.addEventListener('click', function (e) {
    var btn = e.target.closest('.add-to-cart');
    if (!btn) return;
    var card = btn.closest('[data-name]');
    if (!card) return;
    var input = $('.qty-input', card);
    var qty = input ? Math.max(1, parseInt(input.value, 10) || 1) : 1;
    var img = $('.product-media img', card);
    var src = img ? img.currentSrc || img.src : (card.dataset.img || '');
    addToCart(card.dataset.name, Number(card.dataset.price), src, qty);
    if (input) input.value = 1;
    var label = btn.textContent;
    btn.classList.add('is-added');
    btn.textContent = 'Added ✓';
    setTimeout(function () { btn.classList.remove('is-added'); btn.textContent = label; }, 1400);
  });
  renderCart();

  /* ---------- Chai through the day: sun arc ---------- */
  (function () {
    var tabs = $$('.moment[role="tab"]');
    if (!tabs.length) return;
    var panels = tabs.map(function (t) { return document.getElementById(t.getAttribute('aria-controls')); });
    var marks = $$('.mk[data-i]');
    var sun = $('#sun');
    var arcFill = $('#arcFill');
    var clockEl = $('#clockNow');
    var starts = tabs.map(function (t) { return Number(t.dataset.start); });
    var DAY_START = 6, DAY_END = 20, CX = 300, CY = 290, R = 250;
    var fmt = new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', hour: 'numeric', minute: '2-digit', hour12: true });
    var fmtParts = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
    var current = -1, flagged = -1, flagText = '', userPicked = false;

    function hyderabadHour() {
      var p = fmtParts.formatToParts(new Date());
      var h = 0, m = 0;
      p.forEach(function (x) { if (x.type === 'hour') h = Number(x.value); if (x.type === 'minute') m = Number(x.value); });
      return h + m / 60;
    }
    function select(i, focus) {
      current = i;
      tabs.forEach(function (t, k) {
        var on = k === i;
        t.setAttribute('aria-selected', String(on));
        t.tabIndex = on ? 0 : -1;
        panels[k].hidden = !on;
      });
      marks.forEach(function (m) { m.classList.toggle('is-selected', Number(m.dataset.i) === i); });
      if (focus) tabs[i].focus();
    }
    function update() {
      var h = hyderabadHour();
      clockEl.textContent = fmt.format(new Date()).toUpperCase();

      /* which moment is now */
      var idx, text;
      if (h < starts[0]) { idx = 0; text = 'Up next'; }
      else if (h >= 22) { idx = 0; text = 'Tomorrow'; }
      else {
        idx = 0;
        starts.forEach(function (s, k) { if (h >= s) idx = k; });
        text = 'Now';
      }
      if (idx !== flagged || text !== flagText) {
        flagged = idx; flagText = text;
        tabs.forEach(function (t, k) {
          var f = $('.moment-flag', t);
          f.hidden = k !== idx; f.textContent = k === idx ? text : '';
          if (k === idx) t.setAttribute('aria-description', text); else t.removeAttribute('aria-description');
        });
        panels.forEach(function (p, k) {
          var f = $('.panel-flag', p);
          f.hidden = k !== idx; f.textContent = k === idx ? text : '';
        });
      }
      if (!userPicked) select(idx, false);

      /* sun along the arc */
      var t = Math.min(1, Math.max(0, (h - DAY_START) / (DAY_END - DAY_START)));
      var a = Math.PI * (1 - t);
      sun.setAttribute('transform', 'translate(' + (CX + R * Math.cos(a)).toFixed(1) + ' ' + (CY - R * Math.sin(a)).toFixed(1) + ')');
      sun.classList.toggle('is-hidden', h < DAY_START || h > DAY_END);
      arcFill.style.strokeDashoffset = String(100 - t * 100);
      marks.forEach(function (m) {
        var s = starts[Number(m.dataset.i)];
        m.classList.toggle('is-past', h >= s && h <= DAY_END + 2);
      });
    }
    tabs.forEach(function (t, k) {
      t.addEventListener('click', function () { userPicked = true; select(k, false); });
      t.addEventListener('keydown', function (e) {
        var n = null;
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') n = (k + 1) % tabs.length;
        else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') n = (k - 1 + tabs.length) % tabs.length;
        else if (e.key === 'Home') n = 0;
        else if (e.key === 'End') n = tabs.length - 1;
        if (n !== null) { e.preventDefault(); userPicked = true; select(n, true); }
      });
    });
    update();
    setInterval(update, 30000);
  })();

  /* ---------- Newsletter (demo) ---------- */
  var nl = $('.newsletter-form');
  if (nl) nl.addEventListener('submit', function (e) {
    e.preventDefault();
    toast('Thanks — you are on the list.');
    nl.reset();
  });

  /* Offers & news strip: on desktop it starts exactly where the search bar ends */
  (function () {
    var search = document.querySelector('#headSearchForm');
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

  /* Reviews (creative option): one quote at a time */
  (function () {
    var slides = Array.prototype.slice.call(document.querySelectorAll('.rv-slide'));
    if (!slides.length) return;
    var people = document.querySelectorAll('.rv-person');
    var nowEl = document.getElementById('rvNow');
    var cur = 0;
    function show(i) {
      cur = (i + slides.length) % slides.length;
      slides.forEach(function (s, k) { s.hidden = k !== cur; s.classList.toggle('is-active', k === cur); });
      people.forEach(function (p, k) {
        p.classList.toggle('is-active', k === cur);
        if (k === cur) p.setAttribute('aria-current', 'true'); else p.removeAttribute('aria-current');
      });
      if (nowEl) nowEl.textContent = String(cur + 1).padStart(2, '0');
    }
    people.forEach(function (p, k) { p.addEventListener('click', function () { show(k); }); });
    document.querySelectorAll('.rv-arrow').forEach(function (b) {
      b.addEventListener('click', function () { show(cur + Number(b.dataset.dir)); });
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
