/* PriceMyJob calculators. Pure math in C.*; the page binder runs only in a browser.
   Every number used here is a starting assumption the visitor can change on the page. */
(function (root) {
  var C = {};

  // House cleaning: minutes from size and rooms, scaled by clean type.
  C.cleaning = function (i) {
    var base = 30 + i.sqft * 0.06 + i.bedrooms * 10 + i.bathrooms * 20;
    var typeMult = { standard: 1, deep: 1.6, move: 1.9 }[i.type] || 1;
    var laborMin = base * typeMult + (i.extras || 0) * 15;
    var laborHrs = laborMin / 60;
    var disc = { once: 0, monthly: 0.05, biweekly: 0.10, weekly: 0.15 }[i.freq] || 0;
    var raw = (laborHrs * i.rate + i.supplies) * (1 - disc);
    var price = Math.max(raw, i.minPrice);
    return {
      laborHrs: laborHrs,
      onSiteHrs: laborHrs / Math.max(1, i.crew),
      disc: disc,
      price: price,
      perHour: laborHrs > 0 ? price / laborHrs : 0,
      raisedToMin: raw < i.minPrice
    };
  };

  // Lawn mowing: minutes from mowed area and mower speed, plus extras.
  C.lawn = function (i) {
    var speed = { push: 8000, self: 11000, rider: 40000 }[i.mower] || 8000; // sq ft per hour
    var min = (i.lot / speed) * 60;
    if (i.trim) min *= 1.15;
    if (i.edge) min += 10;
    if (i.blow) min += 10;
    min += i.setup;
    var hrs = min / 60;
    var raw = hrs * i.rate + i.fuel;
    var price = Math.max(raw, i.minPrice);
    var visits = { weekly: 4.33, biweekly: 2.17, once: 1 }[i.freq] || 1;
    return { min: min, price: price, monthly: price * visits, raisedToMin: raw < i.minPrice };
  };

  // Freelance hourly rate: what you need to charge to reach a yearly take-home goal.
  C.freelance = function (i) {
    var weeks = Math.max(0, 52 - i.weeksOff);
    var billable = i.hoursWeek * weeks;
    var taxShare = Math.min(Math.max(i.tax, 0), 90) / 100;
    var needed = (i.income + i.expenses) / (1 - taxShare);
    var rate = billable > 0 ? needed / billable : 0;
    return {
      rate: rate,
      day: rate * (i.hoursWeek / 5),
      monthly: needed / 12,
      billable: billable,
      needed: needed
    };
  };

  root.PriceCalc = C;
  if (typeof module !== 'undefined' && module.exports) module.exports = C;

  if (typeof document === 'undefined') return;

  function money(v) {
    return '$' + v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }
  function fmt(v, f) {
    if (typeof v !== 'number' || !isFinite(v)) return '–';
    if (f === 'money') return money(v);
    if (f === 'money0') return '$' + Math.round(v).toLocaleString('en-US');
    if (f === 'hrs') return v.toFixed(1) + ' h';
    if (f === 'min') return Math.round(v) + ' min';
    if (f === 'pct') return Math.round(v * 100) + '%';
    if (f === 'int') return Math.round(v).toLocaleString('en-US');
    return String(v);
  }

  function bind() {
    var form = document.querySelector('form[data-calc]');
    if (!form) return;
    var fn = C[form.getAttribute('data-calc')];
    function run() {
      var i = {};
      for (var n = 0; n < form.elements.length; n++) {
        var el = form.elements[n];
        if (!el.name) continue;
        if (el.type === 'checkbox') i[el.name] = el.checked;
        else if (el.type === 'number') i[el.name] = Math.max(0, parseFloat(el.value) || 0);
        else if (el.type === 'radio') { if (el.checked) i[el.name] = el.value; }
        else i[el.name] = el.value;
      }
      var r = fn(i);
      var outs = document.querySelectorAll('[data-out]');
      for (var k = 0; k < outs.length; k++) {
        outs[k].textContent = fmt(r[outs[k].getAttribute('data-out')], outs[k].getAttribute('data-fmt'));
      }
      var flags = document.querySelectorAll('[data-show]');
      for (var f = 0; f < flags.length; f++) {
        flags[f].hidden = !r[flags[f].getAttribute('data-show')];
      }
    }
    form.addEventListener('input', run);
    form.addEventListener('change', run);
    form.addEventListener('submit', function (e) { e.preventDefault(); });
    run();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bind);
  else bind();
})(this);
