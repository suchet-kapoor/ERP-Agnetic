/* Pure filter logic, shared by the browser (global NYFilter) and Node (require/import). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.NYFilter = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  // Lowercase and strip diacritics: "Tết" -> "tet", "Año" -> "ano".
  function fold(value) {
    return String(value == null ? '' : value)
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/gi, 'd')
      .toLowerCase();
  }

  // item: { region, month, search } where search is already folded.
  // criteria: { region, month, query } where empty values mean "any".
  function matches(item, criteria) {
    var r = criteria.region || '';
    var m = criteria.month == null ? '' : String(criteria.month);
    var q = fold(criteria.query || '').trim();
    return (!r || item.region === r) &&
      (!m || String(item.month) === m) &&
      (!q || fold(item.search).indexOf(q) !== -1);
  }

  return { fold: fold, matches: matches };
});
