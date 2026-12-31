// Recording Proxy stand-in for CanvasRenderingContext2D. No measureText on purpose:
// scenes must not draw text, so calling it throws.
export function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function seedOf(id) { let h = 2166136261; for (const c of id) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; }

const PROPS = {
  globalAlpha: 1, globalCompositeOperation: 'source-over', lineWidth: 1, lineCap: 'butt', lineJoin: 'miter',
  miterLimit: 10, lineDashOffset: 0, shadowBlur: 0, shadowColor: 'rgba(0,0,0,0)', shadowOffsetX: 0, shadowOffsetY: 0,
  fillStyle: '#000000', strokeStyle: '#000000', font: '10px sans-serif', textAlign: 'start', textBaseline: 'alphabetic',
  imageSmoothingEnabled: true, filter: 'none', direction: 'ltr',
};
const GRADIENT_FACTORIES = new Set(['createLinearGradient', 'createRadialGradient', 'createConicGradient', 'createPattern']);
const DRAW = new Set(['fill', 'stroke', 'fillRect', 'strokeRect', 'drawImage', 'putImageData', 'fillText', 'strokeText']);
const TEXT = new Set(['fillText', 'strokeText']);
const ABSENT = new Set(['measureText']);

const fmt = (v) => (typeof v === 'number' ? (Number.isFinite(v) ? String(Math.round(v * 1e6) / 1e6) : `NONFINITE(${v})`)
  : typeof v === 'function' ? 'fn' : v && typeof v === 'object' ? (v.__id ?? JSON.stringify(v)) : JSON.stringify(v));

export function createMockCtx(w, h, pal) {
  const log = [];
  const stats = { calls: 0, draws: 0, text: [], nonFinite: [] };
  let nextId = 0;
  const record = (s, args = []) => {
    log.push(s);
    for (const a of args) if (typeof a === 'number' && !Number.isFinite(a)) stats.nonFinite.push(s);
  };
  const makeProxy = (kind) => {
    const id = `${kind}#${nextId++}`;
    const state = { __id: id };
    return new Proxy(function () {}, {
      get(_, p) {
        if (p === '__id') return id;
        if (typeof p === 'symbol') return undefined;
        return (...args) => { record(`${id}.${p}(${args.map(fmt)})`, args); return undefined; };
      },
      set() { return true; },
    });
  };
  const state = { ...PROPS };
  const canvas = { width: w, height: h, dataset: { ...pal }, style: {} };
  const target = {};
  const ctx = new Proxy(target, {
    get(_, p) {
      if (typeof p === 'symbol') return undefined;
      if (p === 'canvas') return canvas;
      if (ABSENT.has(p)) return undefined;
      if (p in state) return state[p];
      if (p === 'getLineDash') return () => [];
      if (p === 'getTransform') return () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 });
      if (p === 'isPointInPath' || p === 'isPointInStroke') return () => false;
      return (...args) => {
        stats.calls++;
        if (DRAW.has(p)) stats.draws++;
        if (TEXT.has(p)) stats.text.push(p);
        record(`${p}(${args.map(fmt)})`, args);
        return GRADIENT_FACTORIES.has(p) ? makeProxy(p) : undefined;
      };
    },
    set(_, p, v) {
      if (typeof p === 'symbol') return true;
      state[p] = v;
      if (typeof v === 'number' && !Number.isFinite(v)) stats.nonFinite.push(`set ${p}`);
      log.push(`set ${p}=${fmt(v)}`);
      return true;
    },
    has: (_, p) => !ABSENT.has(p),
  });
  return { ctx, log, stats };
}
