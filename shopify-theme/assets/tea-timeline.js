/* Café Niloufer — "Chai through the day": marks the moment for the current Hyderabad time (Asia/Kolkata). */
(function () {
  'use strict';
  var timers = [];

  function hyderabadNow() {
    try {
      var parts = new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', hour: 'numeric', minute: '2-digit', hour12: false }).formatToParts(new Date());
      var h = 0, m = 0;
      parts.forEach(function (p) { if (p.type === 'hour') h = Number(p.value) % 24; if (p.type === 'minute') m = Number(p.value); });
      return { h: h, m: m };
    } catch (e) { var d = new Date(); return { h: d.getHours(), m: d.getMinutes() }; }
  }

  function init(section) {
    if (section.dataset.ready) return;
    section.dataset.ready = '1';
    var slots = Array.prototype.slice.call(section.querySelectorAll('.slot'));
    var clock = section.querySelector('[data-clock-now]');
    var line = section.querySelector('[data-timeline]');
    if (!slots.length) return;

    function update() {
      var now = hyderabadNow();
      var hour = now.h + now.m / 60;
      var h12 = now.h % 12 || 12;
      if (clock) clock.textContent = h12 + ':' + (now.m < 10 ? '0' : '') + now.m + (now.h < 12 ? ' AM' : ' PM');
      var starts = slots.map(function (s) { return Number(s.dataset.start); });
      var active = -1;
      starts.forEach(function (st, i) { if (hour >= st) active = i; });
      var label = 'Now';
      if (active === -1) { active = 0; label = 'Up next'; }
      if (active === slots.length - 1 && hour >= 22) { active = 0; label = 'Tomorrow'; }
      slots.forEach(function (slot, i) {
        var on = i === active;
        var flag = slot.querySelector('.slot-flag');
        slot.classList.toggle('is-now', on);
        slot.classList.toggle('is-past', label === 'Now' && i < active);
        if (flag) { flag.hidden = !on; flag.textContent = on ? label : ''; }
        if (on) slot.setAttribute('aria-current', 'time'); else slot.removeAttribute('aria-current');
      });
      return slots[active];
    }

    var current = update();
    timers.push(setInterval(function () { if (document.body.contains(section)) update(); }, 60000));
    if (current && line && line.scrollWidth > line.clientWidth) {
      line.scrollLeft = current.offsetLeft - line.offsetLeft - 8;
    }
  }

  function run(scope) {
    (scope || document).querySelectorAll('[data-tea-timeline]').forEach(init);
    if (scope && scope.matches && scope.matches('[data-tea-timeline]')) init(scope);
  }
  if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', function () { run(document); }); } else { run(document); }
  document.addEventListener('shopify:section:load', function (e) { run(e.target); });
})();
