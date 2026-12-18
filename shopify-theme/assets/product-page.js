/* Café Niloufer — product page: gallery, option pills → variant, recommendations */
(function () {
  'use strict';
  var T = window.theme || {};
  var S = T.strings || {};

  function money(cents) {
    var f = T.moneyFormat || '₹{{amount_no_decimals}}';
    function group(n, sep) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, sep); }
    var whole = Math.floor(cents / 100);
    var dec = ('0' + (cents % 100)).slice(-2);
    return f.replace(/\{\{\s*(\w+)\s*\}\}/, function (m, kind) {
      switch (kind) {
        case 'amount': return group(whole, ',') + '.' + dec;
        case 'amount_no_decimals': return group(Math.round(cents / 100), ',');
        case 'amount_with_comma_separator': return group(whole, '.') + ',' + dec;
        case 'amount_no_decimals_with_comma_separator': return group(Math.round(cents / 100), '.');
        case 'amount_with_apostrophe_separator': return group(whole, "'") + '.' + dec;
        default: return group(Math.round(cents / 100), ',');
      }
    });
  }

  function initGallery(root) {
    var slides = Array.prototype.slice.call(root.querySelectorAll('.pg-slide'));
    var thumbs = Array.prototype.slice.call(root.querySelectorAll('.pg-thumb'));
    var dots = Array.prototype.slice.call(root.querySelectorAll('.pg-dots i'));
    var now = root.querySelector('[data-pg-now]');
    var main = root.querySelector('.pg-main');
    var cur = 0;
    function show(i) {
      if (!slides.length) return;
      cur = (i + slides.length) % slides.length;
      slides.forEach(function (s, k) { s.classList.toggle('is-active', k === cur); });
      thumbs.forEach(function (t, k) {
        t.classList.toggle('is-active', k === cur);
        if (k === cur) t.setAttribute('aria-current', 'true'); else t.removeAttribute('aria-current');
      });
      dots.forEach(function (d, k) { d.classList.toggle('is-active', k === cur); });
      if (now) now.textContent = String(cur + 1);
    }
    thumbs.forEach(function (t, k) { t.addEventListener('click', function () { show(k); }); });
    root.querySelectorAll('.pg-arrow').forEach(function (b) {
      b.addEventListener('click', function () { show(cur + Number(b.dataset.dir)); });
    });
    if (main) {
      main.tabIndex = 0;
      main.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowLeft') show(cur - 1);
        if (e.key === 'ArrowRight') show(cur + 1);
      });
      var x0 = null;
      main.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; }, { passive: true });
      main.addEventListener('touchend', function (e) {
        if (x0 === null) return;
        var dx = e.changedTouches[0].clientX - x0;
        if (Math.abs(dx) > 40) show(cur + (dx < 0 ? 1 : -1));
        x0 = null;
      }, { passive: true });
      main.addEventListener('mousemove', function (e) {
        var img = slides[cur] && slides[cur].querySelector('img');
        if (!img) return;
        var r = main.getBoundingClientRect();
        img.style.transformOrigin = ((e.clientX - r.left) / r.width * 100) + '% ' + ((e.clientY - r.top) / r.height * 100) + '%';
      });
    }
    return { show: show, slides: slides };
  }

  function initProduct(section) {
    if (section.dataset.ready) return;
    section.dataset.ready = '1';
    var gallery = initGallery(section);
    var jsonEl = section.querySelector('[data-product-json]');
    var form = section.querySelector('[data-product-form]');
    if (!jsonEl || !form) return;
    var product = JSON.parse(jsonEl.textContent);
    var variants = product.variants || [];
    var idInput = form.querySelector('[data-variant-id]');
    var addBtn = form.querySelector('[data-add-to-cart]');
    var buyNow = form.querySelector('[data-buy-now]');
    var priceEl = section.querySelector('[data-buy-price]');
    var compareEl = section.querySelector('[data-buy-compare]');
    var skuEl = section.querySelector('[data-sku]');
    var availEl = section.querySelector('[data-availability]');
    var addLabel = addBtn ? (S.addToCart || 'Add to cart') : '';

    function selected() {
      var values = [];
      form.querySelectorAll('[data-option-group]').forEach(function (group) {
        var checked = group.querySelector('input:checked');
        values.push(checked ? checked.value : null);
        var lab = group.querySelector('[data-option-label]');
        if (lab && checked) lab.textContent = checked.value;
      });
      return values;
    }
    function findVariant(values) {
      if (!values.length) return variants[0];
      return variants.filter(function (v) {
        return values.every(function (val, i) { return v.options[i] === val; });
      })[0];
    }
    function apply(v) {
      if (!v) {
        if (addBtn) { addBtn.disabled = true; addBtn.textContent = 'Unavailable'; }
        if (buyNow) buyNow.disabled = true;
        return;
      }
      idInput.value = v.id;
      if (priceEl) priceEl.textContent = money(v.price);
      if (compareEl) {
        var onSale = v.compare_at_price && v.compare_at_price > v.price;
        compareEl.hidden = !onSale;
        if (onSale) compareEl.textContent = money(v.compare_at_price);
      }
      if (skuEl) skuEl.textContent = v.sku || '—';
      if (availEl) {
        availEl.innerHTML = '<span class="dot-ok' + (v.available ? '' : ' is-out') + '" aria-hidden="true"></span>';
        availEl.appendChild(document.createTextNode(v.available ? (S.inStock || 'In stock') : (S.soldOut || 'Sold out')));
      }
      if (addBtn) { addBtn.disabled = !v.available; addBtn.textContent = v.available ? addLabel : (S.soldOut || 'Sold out'); }
      if (buyNow) buyNow.disabled = !v.available;
      /* show the variant's own picture */
      if (v.featured_media && v.featured_media.id) {
        gallery.slides.forEach(function (s, k) { if (String(s.dataset.mediaId) === String(v.featured_media.id)) gallery.show(k); });
      }
      /* keep the address in step so the link can be shared */
      if (window.history && history.replaceState && !(window.Shopify && window.Shopify.designMode)) {
        var url = new URL(window.location.href);
        url.searchParams.set('variant', v.id);
        history.replaceState({}, '', url.toString());
      }
    }
    form.addEventListener('change', function (e) {
      if (e.target.matches('[data-option-index]')) apply(findVariant(selected()));
    });
    form.addEventListener('submit', function () {
      var err = form.querySelector('[data-form-error]');
      if (err) err.hidden = true;
    });
  }

  /* recommendations: fetched after load so the page is not slowed */
  function initRecs(el) {
    if (el.dataset.ready) return;
    el.dataset.ready = '1';
    if (el.querySelector('.rail')) { if (T.initRails) T.initRails(el); return; }
    var url = el.dataset.url;
    if (!url) return;
    fetch(url).then(function (r) { return r.text(); }).then(function (html) {
      var doc = new DOMParser().parseFromString(html, 'text/html');
      var fresh = doc.querySelector('[data-product-recommendations]');
      if (fresh && fresh.querySelector('.rail')) {
        el.innerHTML = fresh.innerHTML;
        if (T.initRails) T.initRails(el);
      } else { el.hidden = true; }
    }).catch(function () { el.hidden = true; });
  }

  function run(scope) {
    var root = scope || document;
    root.querySelectorAll('[data-product-section]').forEach(initProduct);
    root.querySelectorAll('[data-product-recommendations]').forEach(initRecs);
    if (scope && scope.matches) {
      if (scope.matches('[data-product-section]')) initProduct(scope);
      if (scope.matches('[data-product-recommendations]')) initRecs(scope);
    }
  }
  if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', function () { run(document); }); } else { run(document); }
  document.addEventListener('shopify:section:load', function (e) { run(e.target); });
})();
