// Zero-dependency colour helpers: parsing, WCAG contrast, hue.
const NAMED = { black: [0, 0, 0], white: [255, 255, 255], red: [255, 0, 0], blue: [0, 0, 255],
  purple: [128, 0, 128], indigo: [75, 0, 130], violet: [238, 130, 238], magenta: [255, 0, 255],
  rebeccapurple: [102, 51, 153], transparent: null };

const num = (s) => (s.endsWith('%') ? parseFloat(s) / 100 : parseFloat(s));

// Returns [r,g,b] (0-255) or null if not a recognisable colour.
export function parseColor(input) {
  const s = String(input).trim().toLowerCase();
  let m;
  if ((m = /^#([0-9a-f]{3,8})$/.exec(s))) {
    let h = m[1];
    if (h.length === 3 || h.length === 4) h = [...h].map((c) => c + c).join('');
    if (h.length !== 6 && h.length !== 8) return null;
    return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
  }
  if ((m = /^rgba?\(([^)]+)\)$/.exec(s))) {
    const p = m[1].split(/[\s,/]+/).filter(Boolean);
    if (p.length < 3) return null;
    return p.slice(0, 3).map((v) => Math.round(v.endsWith('%') ? (parseFloat(v) / 100) * 255 : parseFloat(v)));
  }
  if ((m = /^hsla?\(([^)]+)\)$/.exec(s))) {
    const p = m[1].split(/[\s,/]+/).filter(Boolean);
    if (p.length < 3) return null;
    return hslToRgb(parseFloat(p[0]), num(p[1]), num(p[2]));
  }
  return Object.hasOwn(NAMED, s) ? NAMED[s] : null;
}

export function hslToRgb(h, s, l) {
  h = ((h % 360) + 360) % 360;
  const k = (n) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return [f(0), f(8), f(4)].map((v) => Math.round(v * 255));
}

export function luminance([r, g, b]) {
  const c = [r, g, b].map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}

export function contrast(a, b) {
  const la = luminance(typeof a === 'string' ? parseColor(a) : a);
  const lb = luminance(typeof b === 'string' ? parseColor(b) : b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

// { h: 0-360, s: 0-1, l: 0-1 }
export function toHsl(input) {
  const [r, g, b] = (typeof input === 'string' ? parseColor(input) : input).map((v) => v / 255);
  const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
  const l = (max + min) / 2;
  let h = 0;
  if (d) {
    if (max === r) h = ((g - b) / d) % 6;
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60; if (h < 0) h += 360;
  }
  const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
  return { h, s, l };
}
export const hue = (c) => toHsl(c).h;

// Smallest angular distance between two hues, 0-180.
export function hueDistance(a, b) {
  const d = Math.abs(a - b) % 360;
  return d > 180 ? 360 - d : d;
}

// True for purple/indigo/violet (hue 250-290) with enough saturation to read as a colour.
export function isPurple(input) {
  const rgb = typeof input === 'string' ? parseColor(input) : input;
  if (!rgb) return false;
  const { h, s, l } = toHsl(rgb);
  return h >= 250 && h <= 290 && s >= 0.1 && l > 0.03 && l < 0.97;
}

// Find colour tokens (hex, rgb[a](), hsl[a](), a few names) inside a string.
export function findColors(str) {
  const out = [];
  const re = /#[0-9a-fA-F]{3,8}\b|(?:rgba?|hsla?)\([^)]*\)|\b(?:purple|indigo|violet|magenta|rebeccapurple)\b/gi;
  for (const m of String(str).matchAll(re)) { const rgb = parseColor(m[0]); if (rgb) out.push({ text: m[0], rgb }); }
  return out;
}
