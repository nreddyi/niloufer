/* Café Niloufer — all products page (option B) scripts (no dependencies) */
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

  /* ----------------------------------------------------------
     5. Quantity steppers (cards and cart lines share the style)
     ---------------------------------------------------------- */
  function clampQty(n) { return Math.max(1, Math.min(20, n || 1)); }

  document.querySelectorAll('.qty').forEach(function (qty) {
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

  /* Header search: demo only (in Shopify the form posts to /search) */
  var sf = document.getElementById('searchForm');
  if (sf) sf.addEventListener('submit', function (e) { e.preventDefault(); showToast('Search opens the store search in Shopify'); });

  /* ----------------------------------------------------------
     All products: category, in-stock and sort (hash opens a category)
     ---------------------------------------------------------- */
  var grid = document.getElementById('collGrid');
  var cards = Array.prototype.slice.call(grid.querySelectorAll('.coll-card'));
  var chipsEls = Array.prototype.slice.call(document.querySelectorAll('[data-filter]'));
  var sortEl = document.getElementById('collSort');
  var stockEl = document.getElementById('collStock');
  var countEl = document.getElementById('collCount');
  var titleEl = document.getElementById('collTitle');
  var crumbEl = document.getElementById('crumbNow');
  var emptyEl = document.getElementById('collEmpty');
  var titleHTML = titleEl.innerHTML;
  var state = { filter: 'all', sort: 'featured', stock: false };
  var names = {};
  chipsEls.forEach(function (c) { names[c.dataset.filter] = c.querySelector('span').textContent; });

  function apply(push) {
    var sorted = cards.slice().sort(function (a, b) {
      if (state.sort === 'price-asc') return a.dataset.sortPrice - b.dataset.sortPrice || a.dataset.order - b.dataset.order;
      if (state.sort === 'price-desc') return b.dataset.sortPrice - a.dataset.sortPrice || a.dataset.order - b.dataset.order;
      if (state.sort === 'name') return a.dataset.title.localeCompare(b.dataset.title);
      return a.dataset.order - b.dataset.order;
    });
    sorted.forEach(function (c) { grid.appendChild(c); });
    var shown = 0;
    cards.forEach(function (c) {
      var ok = (state.filter === 'all' || c.dataset.cat === state.filter) && (!state.stock || c.dataset.stock === '1');
      c.hidden = !ok;
      if (ok) shown++;
    });
    countEl.textContent = shown + (shown === 1 ? ' product' : ' products');
    emptyEl.hidden = shown > 0;
    chipsEls.forEach(function (c) {
      var on = c.dataset.filter === state.filter;
      c.classList.toggle('is-active', on);
      c.setAttribute('aria-pressed', String(on));
    });
    var label = names[state.filter] || 'All products';
    if (state.filter === 'all') titleEl.innerHTML = titleHTML; else titleEl.textContent = label;
    crumbEl.textContent = label;
    document.title = label + ' | Café Niloufer';
    if (push) {
      var h = state.filter === 'all' ? location.pathname + location.search : '#' + state.filter;
      history.replaceState(null, '', h);
    }
  }
  chipsEls.forEach(function (c) { c.addEventListener('click', function () { state.filter = c.dataset.filter; apply(true); }); });
  sortEl.addEventListener('change', function () { state.sort = sortEl.value; apply(); });
  stockEl.addEventListener('change', function () { state.stock = stockEl.checked; apply(); });
  document.getElementById('collReset').addEventListener('click', function () {
    state.filter = 'all'; state.stock = false; stockEl.checked = false; apply(true);
  });
  function fromHash() {
    var h = location.hash.slice(1);
    state.filter = names[h] ? h : 'all';
    apply();
  }
  window.addEventListener('hashchange', fromHash);
  fromHash();

  /* Product links keep the saffron (carousel-2) look when it is active */
  if (document.documentElement.classList.contains('home-carousel-2')) {
    document.querySelectorAll('a[data-keep-home]').forEach(function (a) {
      if (/^product\.html/.test(a.getAttribute('href'))) a.href = 'product.html?home=carousel-2';
    });
  }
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
