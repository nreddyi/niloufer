/* Café Niloufer — collection page: sort (reloads with ?sort_by=) and in-stock toggle (instant) */
(function () {
  'use strict';
  var T = window.theme || {};

  function init(section) {
    if (section.dataset.ready) return;
    section.dataset.ready = '1';
    var grid = section.querySelector('[data-coll-grid]');
    var sort = section.querySelector('[data-coll-sort]');
    var stock = section.querySelector('[data-coll-stock]');
    var count = section.querySelector('[data-coll-count]');
    var empty = section.querySelector('[data-coll-empty]');
    var reset = section.querySelector('[data-coll-reset]');

    if (sort) {
      sort.addEventListener('change', function () {
        var url = new URL(window.location.href);
        url.searchParams.set('sort_by', sort.value);
        url.searchParams.delete('page');
        window.location.href = url.toString();
      });
    }
    if (!grid) return;
    var cards = Array.prototype.slice.call(grid.querySelectorAll('.product'));
    var total = cards.length;
    var original = count ? count.textContent : '';

    function apply() {
      var only = stock && stock.checked;
      var shown = 0;
      cards.forEach(function (c) {
        c.hidden = only && c.dataset.stock === '0';
        if (!c.hidden) shown++;
      });
      if (count) count.textContent = only ? shown + (shown === 1 ? ' product in stock' : ' products in stock') : original;
      if (empty) empty.hidden = shown > 0;
    }
    if (stock) stock.addEventListener('change', apply);
    if (reset) reset.addEventListener('click', function () { if (stock) stock.checked = false; apply(); });
    try {
      if (new URL(window.location.href).searchParams.get('stock') === '1' && stock) { stock.checked = true; apply(); }
    } catch (e) {}
  }

  function run(scope) {
    (scope || document).querySelectorAll('[data-collection-section]').forEach(init);
    if (scope && scope.matches && scope.matches('[data-collection-section]')) init(scope);
  }
  if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', function () { run(document); }); } else { run(document); }
  document.addEventListener('shopify:section:load', function (e) { run(e.target); });
})();
