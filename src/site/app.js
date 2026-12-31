(function () {
  var region = document.getElementById('region');
  var month = document.getElementById('month');
  var search = document.getElementById('search');
  var count = document.getElementById('result-count');
  var none = document.getElementById('no-results');
  var cards = Array.prototype.slice.call(document.querySelectorAll('#grid .card'));
  if (!region || !month || !search || !count || !none) return;

  function apply() {
    var r = region.value, m = month.value, q = search.value.trim().toLowerCase();
    var shown = 0;
    cards.forEach(function (c) {
      var ok = (!r || c.getAttribute('data-region') === r) &&
        (!m || c.getAttribute('data-month') === m) &&
        (!q || c.getAttribute('data-search').indexOf(q) !== -1);
      c.hidden = !ok;
      if (ok) shown++;
    });
    none.hidden = shown !== 0;
    count.textContent = shown === cards.length
      ? 'Showing all ' + shown + ' celebrations'
      : 'Showing ' + shown + ' of ' + cards.length + ' celebrations';
  }
  [region, month].forEach(function (el) { el.addEventListener('change', apply); });
  search.addEventListener('input', apply);
  apply();
})();
