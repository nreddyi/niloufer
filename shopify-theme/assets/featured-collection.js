/* Café Niloufer — product carousel: category filter and sort */
(function () {
  'use strict';
  var T = window.theme || {};

  function init(section) {
    if (section.dataset.ready) return;
    section.dataset.ready = '1';
    var list = section.querySelector('[data-rail-list]');
    if (!list) return;
    var cards = Array.prototype.slice.call(list.querySelectorAll('.product'));
    var btns = section.querySelectorAll('.seg-btn');
    var sortSel = section.querySelector('[data-sort]');
    var count = section.querySelector('[data-result-count]');
    var none = section.querySelector('[data-no-results]');
    var state = { filter: 'all', sort: 'featured' };

    function matches(card, f) {
      if (f === 'all') return true;
      var tags = (card.dataset.tags || '').split(' ');
      var cols = (card.dataset.collections || '').split(' ');
      if (cols.indexOf(f) > -1) return true;
      /* a product matches when its type equals the filter, or the type / a tag contains it */
      return card.dataset.type === f || (f && card.dataset.type.indexOf(f) > -1) || tags.indexOf(f) > -1;
    }

    function apply() {
      var shown = 0;
      cards.slice().sort(function (a, b) {
        if (state.sort === 'price-asc') return a.dataset.price - b.dataset.price;
        if (state.sort === 'price-desc') return b.dataset.price - a.dataset.price;
        return a.dataset.order - b.dataset.order;
      }).forEach(function (c) { list.appendChild(c); });
      cards.forEach(function (c) {
        c.hidden = !matches(c, state.filter);
        if (!c.hidden) shown++;
      });
      if (count) count.textContent = shown + (shown === 1 ? ' product' : ' products');
      if (none) none.hidden = shown > 0;
      list.scrollLeft = 0;
      if (T.updateRails) T.updateRails();
    }

    function setFilter(f) {
      state.filter = f;
      btns.forEach(function (b) {
        var on = b.dataset.filter === f;
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-pressed', String(on));
      });
      apply();
    }
    btns.forEach(function (b) { b.addEventListener('click', function () { setFilter(b.dataset.filter); }); });
    if (sortSel) sortSel.addEventListener('change', function () { state.sort = sortSel.value; apply(); });
    var reset = section.querySelector('[data-reset]');
    if (reset) reset.addEventListener('click', function () { if (sortSel) sortSel.value = 'featured'; state.sort = 'featured'; setFilter('all'); });
    apply();
  }

  function run(scope) {
    (scope || document).querySelectorAll('[data-featured-collection]').forEach(init);
    if (scope && scope.matches && scope.matches('[data-featured-collection]')) init(scope);
  }
  if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', function () { run(document); }); } else { run(document); }
  document.addEventListener('shopify:section:load', function (e) { run(e.target); });
})();
