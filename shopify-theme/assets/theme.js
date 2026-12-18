/* Café Niloufer — shared theme script (no dependencies)
   Drawers, AJAX cart, quantity steppers, carousels, header behaviour.
   Everything uses event delegation so it keeps working when the theme
   editor re-renders a section. */
(function () {
  'use strict';

  var T = window.theme = window.theme || {};
  var root = document.documentElement;
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  T.reduceMotion = reduceMotion;
  T.smooth = reduceMotion ? 'auto' : 'smooth';
  var strings = T.strings || {};

  /* Run `fn(sectionOrDocument)` on load and whenever the theme editor reloads a section. */
  T.onSection = function (fn) {
    function go(el) { try { fn(el || document); } catch (e) { if (window.console) console.error(e); } }
    if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', function () { go(document); }); }
    else { go(document); }
    document.addEventListener('shopify:section:load', function (e) { go(e.target); });
  };

  /* ---------------------------------------------------------- Toast */
  var toastTimer = null;
  T.toast = function (text) {
    var toast = document.getElementById('toast');
    if (!toast) return;
    toast.textContent = text;
    toast.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toast.classList.remove('is-on'); }, 2400);
  };

  /* ---------------------------------------------------------- Drawers */
  var openDrawer = null;
  var lastFocus = null;

  function overlayEl() { return document.getElementById('overlay'); }

  T.openDrawer = function (drawer) {
    var overlay = overlayEl();
    if (!drawer || !overlay || openDrawer === drawer) return;
    if (openDrawer) T.closeDrawer(true);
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
  };

  T.closeDrawer = function (keepFocus) {
    if (!openDrawer) return;
    var overlay = overlayEl();
    var drawer = openDrawer;
    openDrawer = null;
    drawer.classList.remove('is-open');
    if (overlay) overlay.classList.remove('is-open');
    document.body.classList.remove('is-locked');
    setTimeout(function () {
      if (openDrawer !== drawer) drawer.hidden = true;
      if (!openDrawer && overlay) overlay.hidden = true;
    }, reduceMotion ? 0 : 300);
    if (!keepFocus && lastFocus && lastFocus.focus) lastFocus.focus();
  };

  document.addEventListener('click', function (e) {
    var t = e.target;
    if (t.closest('#menuOpen')) { T.openDrawer(document.getElementById('menuDrawer')); return; }
    if (t.closest('#cartOpen')) {
      /* keep the plain link behaviour on the cart page itself */
      if (document.body.classList.contains('template-cart')) { return; }
      T.openDrawer(document.getElementById('cartDrawer'));
      return;
    }
    if (t.closest('#overlay')) { T.closeDrawer(); return; }
    var closer = t.closest('[data-close]');
    if (closer) {
      T.closeDrawer();
      if (closer.dataset.goto) { var dest = document.querySelector(closer.dataset.goto); if (dest) dest.scrollIntoView({ behavior: T.smooth }); }
    }
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') T.closeDrawer();
    if (e.key === 'Tab' && openDrawer) {
      var f = openDrawer.querySelectorAll('a[href], button:not([disabled]), input');
      var visible = Array.prototype.filter.call(f, function (el) { return el.offsetParent !== null; });
      if (!visible.length) return;
      var first = visible[0], last = visible[visible.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });

  /* ---------------------------------------------------------- Quantity steppers
     Product cards, the product page and gift picker use +/- buttons next to a number input. */
  function clampQty(n) { return Math.max(1, Math.min(20, n || 1)); }

  document.addEventListener('click', function (e) {
    var btn = e.target.closest('.qty-btn[data-step]');
    if (!btn) return;
    var input = btn.closest('.qty').querySelector('.qty-input');
    if (!input || input.tagName !== 'INPUT') return;
    input.value = clampQty(Number(input.value) + Number(btn.dataset.step));
    input.dispatchEvent(new Event('change', { bubbles: true }));
  });
  document.addEventListener('change', function (e) {
    if (e.target.matches && e.target.matches('.qty-input') && e.target.tagName === 'INPUT') {
      e.target.value = clampQty(Number(e.target.value));
    }
  });

  /* ---------------------------------------------------------- Cart (Shopify AJAX + Section Rendering API) */
  function headerCount() { return document.getElementById('cartCount'); }

  function applyCartHtml(html) {
    var doc = new DOMParser().parseFromString(html, 'text/html');
    var fresh = doc.getElementById('cartDrawerContent');
    var cur = document.getElementById('cartDrawerContent');
    if (!fresh || !cur) return;
    cur.replaceWith(fresh);
    var count = fresh.dataset.count || '0';
    var total = fresh.dataset.total || '';
    var c = headerCount();
    if (c) { c.textContent = count; c.classList.remove('bump'); void c.offsetWidth; c.classList.add('bump'); }
    var t = document.getElementById('cartHeaderTotal');
    if (t && total) t.textContent = total;
    if (window.nlCouponSync) window.nlCouponSync();
  }

  function sectionsParams() { return { sections: 'cart-drawer', sections_url: window.location.pathname }; }

  T.cartChange = function (line, quantity) {
    var body = Object.assign({ line: line, quantity: quantity }, sectionsParams());
    return fetch(T.routes.cartChange + '.js', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify(body)
    }).then(function (r) { return r.json(); }).then(function (data) {
      if (data.sections && data.sections['cart-drawer']) applyCartHtml(data.sections['cart-drawer']);
      return data;
    });
  };

  T.cartAdd = function (formData) {
    formData.append('sections', 'cart-drawer');
    formData.append('sections_url', window.location.pathname);
    return fetch(T.routes.cartAdd + '.js', {
      method: 'POST',
      headers: { 'X-Requested-With': 'XMLHttpRequest', 'Accept': 'application/json' },
      body: formData
    }).then(function (r) {
      return r.json().then(function (data) {
        if (!r.ok || data.status) { var err = new Error(data.description || data.message || strings.error); err.data = data; throw err; }
        return data;
      });
    }).then(function (data) {
      if (data.sections && data.sections['cart-drawer']) applyCartHtml(data.sections['cart-drawer']);
      return data;
    });
  };

  /* quantity buttons and Remove inside the cart drawer */
  document.addEventListener('click', function (e) {
    var btn = e.target.closest('#cartDrawer [data-cart-line]');
    if (!btn || btn.disabled) return;
    btn.disabled = true;
    T.cartChange(Number(btn.dataset.cartLine), Number(btn.dataset.cartQty)).catch(function () {
      T.toast(strings.error || 'Something went wrong');
    });
  });

  /* add to cart: product cards, product page, gift picker */
  document.addEventListener('submit', function (e) {
    var form = e.target;
    if (!form.matches || !form.matches('form[action*="/cart/add"]')) return;
    var submitter = e.submitter;
    /* "Buy it now" submits with name=checkout: let it go straight to checkout */
    if (submitter && submitter.name === 'checkout') return;
    var btn = form.querySelector('[data-add-to-cart]');
    if (!btn) return;
    e.preventDefault();
    if (btn.disabled) return;

    var label = btn.textContent;
    btn.disabled = true;
    btn.classList.add('is-loading');

    var data = new FormData(form);
    T.cartAdd(data).then(function (item) {
      var qty = item.quantity || Number(data.get('quantity') || 1);
      var title = btn.dataset.productTitle || item.product_title || '';
      T.toast(qty + ' × ' + title + ' ' + (strings.added || 'added to cart'));
      btn.textContent = strings.added_label || 'Added';
      btn.classList.add('is-added');
      var qtyInput = form.querySelector('.card-qty, .qty-input');
      if (qtyInput && form.hasAttribute('data-card-form')) qtyInput.value = 1;
      var openIt = document.documentElement.getAttribute('data-open-cart') !== 'false';
      if (openIt && form.hasAttribute('data-open-drawer')) T.openDrawer(document.getElementById('cartDrawer'));
      setTimeout(function () { btn.textContent = label; btn.classList.remove('is-added'); btn.disabled = false; btn.classList.remove('is-loading'); }, 1300);
    }).catch(function (err) {
      T.toast(err.message || strings.error || 'Could not add to cart');
      btn.textContent = label;
      btn.disabled = false;
      btn.classList.remove('is-loading');
    });
  });

  /* ---------------------------------------------------------- Carousels (arrows, disabled ends, progress line) */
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
  T.updateRails = function () { document.querySelectorAll('.rail').forEach(updateRail); };
  T.initRails = function (scope) {
    (scope || document).querySelectorAll('.rail').forEach(function (rail) {
      if (!rail.dataset.railBound) {
        rail.dataset.railBound = '1';
        rail.addEventListener('scroll', function () { updateRail(rail); }, { passive: true });
      }
      updateRail(rail);
    });
  };
  document.addEventListener('click', function (e) {
    var btn = e.target.closest('.rail-btn[data-rail]');
    if (!btn) return;
    var rail = document.getElementById(btn.dataset.rail);
    if (!rail) return;
    var card = rail.querySelector('.product:not([hidden])');
    var gap = parseFloat(getComputedStyle(rail).columnGap) || 0;
    var step = card ? card.getBoundingClientRect().width + gap : rail.clientWidth;
    var perView = Math.max(1, Math.floor((rail.clientWidth + gap + 1) / step));
    rail.scrollBy({ left: Number(btn.dataset.dir) * step * perView, behavior: T.smooth });
  });
  window.addEventListener('resize', T.updateRails);
  window.addEventListener('load', T.updateRails);
  T.onSection(function (scope) { T.initRails(scope); });

  /* ---------------------------------------------------------- Header: mobile search icon */
  document.addEventListener('click', function (e) {
    var toggle = e.target.closest('.site-header .search-toggle');
    if (!toggle) return;
    var header = toggle.closest('.site-header');
    var form = header.querySelector('form[role="search"]');
    var input = form && form.querySelector('input[type="search"]');
    var open = !header.classList.contains('search-open');
    header.classList.toggle('search-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Close search' : 'Search');
    if (open && input) input.focus();
  });
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    var header = document.querySelector('.site-header.search-open');
    if (!header) return;
    header.classList.remove('search-open');
    var toggle = header.querySelector('.search-toggle');
    if (toggle) { toggle.setAttribute('aria-expanded', 'false'); toggle.focus(); }
  });

  /* ---------------------------------------------------------- Header: Offers & news strip */
  function alignStrip() {
    var search = document.getElementById('searchForm');
    var inner = document.querySelector('.cat-nav-inner');
    var strip = document.querySelector('.news-marquee');
    if (!search || !inner || !strip) return;
    if (window.matchMedia('(max-width: 900px)').matches) { strip.style.removeProperty('flex-basis'); return; }
    var w = inner.getBoundingClientRect().right - search.getBoundingClientRect().right;
    var pad = parseFloat(getComputedStyle(inner).paddingRight) || 0;
    strip.style.flexBasis = Math.max(260, Math.round(w - pad)) + 'px';
  }
  window.addEventListener('resize', alignStrip);
  window.addEventListener('load', alignStrip);
  T.onSection(alignStrip);

  /* phones: hide the strip while scrolling down, show it again when scrolling up */
  (function () {
    var mq = window.matchMedia('(max-width: 900px)');
    var lastY = window.pageYOffset, ticking = false, lockUntil = 0;
    function header() { return document.querySelector('.site-header'); }
    function setHidden(h) {
      var el = header();
      if (!el || el.classList.contains('news-hidden') === h) return;
      el.classList.toggle('news-hidden', h);
      lockUntil = Date.now() + 450;
    }
    function update() {
      ticking = false;
      var el = header();
      if (!el || !el.querySelector('.news-marquee')) return;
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
  })();

})();

/* Coupon code box: remember the code and send it to checkout */
(function () {
  var KEY = 'nl_coupon';
  function get() { try { return localStorage.getItem(KEY) || ''; } catch (e) { return ''; } }
  function set(v) { try { v ? localStorage.setItem(KEY, v) : localStorage.removeItem(KEY); } catch (e) {} }
  function sync() {
    var code = get();
    document.querySelectorAll('[data-coupon]').forEach(function (box) {
      var input = box.querySelector('[data-coupon-input]');
      var status = box.querySelector('[data-coupon-status]');
      var btn = box.querySelector('[data-coupon-apply]');
      if (!input || !status) return;
      if (code) {
        input.value = code; input.readOnly = true; btn.textContent = 'Remove';
        status.hidden = false;
        status.textContent = 'Code ' + code + ' will be applied at checkout.';
      } else {
        input.readOnly = false; btn.textContent = 'Apply'; status.hidden = true; status.textContent = '';
      }
    });
  }
  function apply(box) {
    var input = box.querySelector('[data-coupon-input]');
    if (get()) { set(''); input.value = ''; sync(); return; }
    var v = (input.value || '').replace(/\s+/g, '').toUpperCase();
    if (!v) { input.focus(); return; }
    set(v); sync();
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-coupon-apply]');
    if (b) { e.preventDefault(); apply(b.closest('[data-coupon]')); }
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && e.target.matches && e.target.matches('[data-coupon-input]')) {
      e.preventDefault(); apply(e.target.closest('[data-coupon]'));
    }
  });
  /* checkout buttons in the cart page and drawer carry the code with them */
  document.addEventListener('submit', function (e) {
    var sub = e.submitter, code = get();
    if (!code || !sub || sub.name !== 'checkout' || sub.hasAttribute('data-buy-now')) return;
    e.preventDefault();
    window.location.href = '/checkout?discount=' + encodeURIComponent(code);
  }, true);
  window.nlCouponSync = sync;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', sync); else sync();
})();
