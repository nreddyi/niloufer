/* Café Niloufer — gift picker: choose a box from the list, it shows large on the left. */
(function () {
  'use strict';
  var T = window.theme || {};
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function init(gp) {
    if (gp.dataset.ready) return;
    gp.dataset.ready = '1';
    var feature = gp.querySelector('[data-gp-feature]');
    if (!feature) return;
    var img = gp.querySelector('[data-gp-img]');
    var name = gp.querySelector('[data-gp-name]');
    var price = gp.querySelector('[data-gp-price]');
    var badge = gp.querySelector('[data-gp-badge]');
    var add = gp.querySelector('[data-gp-add]');
    var idInput = gp.querySelector('[data-gp-id]');
    var link = gp.querySelector('[data-gp-link]');
    var cat = feature.querySelector('.product-cat');
    var empty = gp.querySelector('[data-gp-empty]');
    var items = Array.prototype.slice.call(gp.querySelectorAll('.gp-item'));
    var chips = gp.querySelectorAll('.gp-chip');
    var S = (T.strings || {});

    function pick(btn) {
      items.forEach(function (b) {
        var on = b === btn;
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-pressed', String(on));
      });
      var out = btn.dataset.out === '1';
      var addable = btn.dataset.addable === '1';
      if (img && btn.dataset.img) {
        img.classList.add('is-swapping');
        setTimeout(function () {
          img.src = btn.dataset.img;
          img.removeAttribute('srcset');
          img.alt = btn.dataset.name;
          img.classList.remove('is-swapping');
        }, reduce ? 0 : 180);
      }
      name.textContent = btn.dataset.name;
      price.textContent = btn.dataset.price;
      if (cat) cat.textContent = btn.dataset.type;
      badge.textContent = out ? (S.soldOut || 'Sold out') : (S.inStock || 'In stock');
      badge.className = 'badge ' + (out ? 'badge-muted' : 'badge-ok');
      idInput.value = btn.dataset.id;
      link.href = btn.dataset.url;
      /* products with several options go to their page instead of adding straight away */
      if (!out && !addable) {
        add.disabled = true;
        add.textContent = S.chooseOptions || 'Choose options';
      } else {
        add.disabled = out;
        add.textContent = out ? (S.soldOut || 'Sold out') : (S.addToCart || 'Add to cart');
      }
    }

    items.forEach(function (b) {
      b.addEventListener('click', function () {
        pick(b);
        if (window.matchMedia('(max-width: 900px)').matches) {
          feature.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
        }
      });
    });
    chips.forEach(function (chip) {
      chip.addEventListener('click', function () {
        chips.forEach(function (c) {
          var on = c === chip;
          c.classList.toggle('is-active', on);
          c.setAttribute('aria-pressed', String(on));
        });
        var band = chip.dataset.band, firstShown = null;
        items.forEach(function (b) {
          var li = b.parentElement;
          li.hidden = band !== 'all' && li.dataset.band !== band;
          if (!li.hidden && !firstShown) firstShown = b;
        });
        if (empty) empty.hidden = !!firstShown;
        var active = gp.querySelector('.gp-item.is-active');
        if (firstShown && (!active || active.parentElement.hidden)) pick(firstShown);
      });
    });
  }

  function run(scope) {
    (scope || document).querySelectorAll('[data-gift-picker]').forEach(init);
    if (scope && scope.matches && scope.matches('[data-gift-picker]')) init(scope);
  }
  if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', function () { run(document); }); } else { run(document); }
  document.addEventListener('shopify:section:load', function (e) { run(e.target); });
})();
