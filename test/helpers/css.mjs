// Tiny CSS reader: flat rule list (at-rule context kept) and balanced function extraction.
export function stripComments(css) { return css.replace(/\/\*[\s\S]*?\*\//g, ''); }

// Returns [{ selector, body, at: ['@media ...'] }]
export function parseRules(css) {
  css = stripComments(css);
  const rules = [];
  (function walk(src, at) {
    let i = 0;
    while (i < src.length) {
      const open = src.indexOf('{', i);
      if (open < 0) break;
      let depth = 1, j = open + 1;
      while (j < src.length && depth) { if (src[j] === '{') depth++; else if (src[j] === '}') depth--; j++; }
      const body = src.slice(open + 1, j - 1);
      const sel = src.slice(i, open).replace(/^[\s\S]*;/, '').trim();
      if (sel.startsWith('@')) {
        if (/^@(media|supports|layer|container)/.test(sel)) walk(body, [...at, sel]);
        else rules.push({ selector: sel, body, at });
      } else rules.push({ selector: sel, body, at });
      i = j;
    }
  })(css, []);
  return rules;
}

export function declarations(body) {
  const out = [];
  let depth = 0, cur = '';
  for (const ch of body) {
    if (ch === '(') depth++; if (ch === ')') depth--;
    if (ch === ';' && !depth) { out.push(cur); cur = ''; } else cur += ch;
  }
  if (cur.trim()) out.push(cur);
  return out.map((d) => { const k = d.indexOf(':'); return k < 0 ? null : [d.slice(0, k).trim().toLowerCase(), d.slice(k + 1).trim()]; }).filter(Boolean);
}

// Extract full calls like linear-gradient(...) with balanced parens. names: regex source.
export function extractCalls(src, names = '(?:repeating-)?(?:linear|radial|conic)-gradient') {
  const out = [];
  const re = new RegExp(`${names}\\(`, 'gi');
  let m;
  while ((m = re.exec(src))) {
    let depth = 1, j = re.lastIndex;
    while (j < src.length && depth) { if (src[j] === '(') depth++; else if (src[j] === ')') depth--; j++; }
    out.push(src.slice(m.index, j));
  }
  return out;
}

export function splitTopLevel(str, sep = ',') {
  const out = []; let depth = 0, cur = '';
  for (const ch of str) {
    if (ch === '(') depth++; if (ch === ')') depth--;
    if (ch === sep && !depth) { out.push(cur.trim()); cur = ''; } else cur += ch;
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}

// length in px for px/rem/em values, else null
export function toPx(v) {
  const m = /^(-?[\d.]+)(px|rem|em)?$/.exec(String(v).trim());
  if (!m) return null;
  return m[2] === 'rem' || m[2] === 'em' ? parseFloat(m[1]) * 16 : parseFloat(m[1]);
}
