// Minimal forgiving HTML parser: enough to inspect structure of our generated pages.
const VOID = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr']);
const RAW = new Set(['script', 'style']);

export function parseHtml(html) {
  const root = { tag: '#root', attrs: {}, children: [], parent: null };
  let cur = root, i = 0;
  const re = /<!--[\s\S]*?-->|<!doctype[^>]*>|<\/([a-zA-Z][\w-]*)\s*>|<([a-zA-Z][\w-]*)((?:"[^"]*"|'[^']*'|[^>"'])*)>/gy;
  while (i < html.length) {
    const lt = html.indexOf('<', i);
    const textEnd = lt < 0 ? html.length : lt;
    if (textEnd > i) cur.children.push({ text: html.slice(i, textEnd) });
    if (lt < 0) break;
    re.lastIndex = lt;
    const m = re.exec(html);
    if (!m) { cur.children.push({ text: '<' }); i = lt + 1; continue; }
    i = re.lastIndex;
    if (m[1]) {
      const t = m[1].toLowerCase();
      let n = cur; while (n && n.tag !== t) n = n.parent;
      if (n && n.parent) cur = n.parent;
    } else if (m[2]) {
      const tag = m[2].toLowerCase();
      const attrs = {};
      for (const a of m[3].matchAll(/([^\s=/"'>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+)))?/g))
        attrs[a[1].toLowerCase()] = a[2] ?? a[3] ?? a[4] ?? '';
      const el = { tag, attrs, children: [], parent: cur };
      cur.children.push(el);
      if (RAW.has(tag)) {
        const end = html.toLowerCase().indexOf(`</${tag}`, i);
        const stop = end < 0 ? html.length : end;
        el.children.push({ text: html.slice(i, stop), raw: true });
        i = stop;
      } else if (!VOID.has(tag) && !m[3].trim().endsWith('/')) cur = el;
    }
  }
  return root;
}

export const isEl = (n) => n && n.tag;
export function* walk(n) { yield n; for (const c of n.children || []) yield* walk(c); }
export const classes = (el) => (el.attrs.class || '').split(/\s+/).filter(Boolean);
export function textOf(n, skip = () => false) {
  if (n.text !== undefined) return n.raw ? '' : n.text;
  if (skip(n) || n.tag === 'script' || n.tag === 'style') return '';
  return n.children.map((c) => textOf(c, skip)).join(' ');
}
export const words = (s) => s.replace(/&[a-z#0-9]+;/gi, ' ').split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w));
