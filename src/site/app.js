(function () {
  var form = document.getElementById('filters');
  var region = document.getElementById('region');
  var month = document.getElementById('month');
  var search = document.getElementById('search');
  var count = document.getElementById('result-count');
  var none = document.getElementById('no-results');
  var cards = Array.prototype.slice.call(document.querySelectorAll('#grid .card'));
  if (!form || !region || !month || !search || !count || !none || !window.NYFilter) return;

  form.hidden = false;
  form.addEventListener('submit', function (ev) { ev.preventDefault(); });

  function apply() {
    var criteria = { region: region.value, month: month.value, query: search.value };
    var shown = 0;
    cards.forEach(function (c) {
      var ok = window.NYFilter.matches({
        region: c.getAttribute('data-region'),
        month: c.getAttribute('data-month'),
        search: c.getAttribute('data-search')
      }, criteria);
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
