export type C = { time: number; open: number; high: number; low: number; close: number; volume: number };
export const ema = (v: number[], n: number) => { const k = 2 / (n + 1); let p = v[0]; return v.map((x, i) => (i ? (p = x * k + p * (1 - k)) : p)); };
export function rsi(c: number[], n = 14) { const o = [NaN]; let g = 0, l = 0;
  for (let i = 1; i < c.length; i++) { const d = c[i] - c[i - 1], u = Math.max(d, 0), w = Math.max(-d, 0);
    if (i <= n) { g += u / n; l += w / n; } else { g = (g * (n - 1) + u) / n; l = (l * (n - 1) + w) / n; }
    o.push(i < n ? NaN : 100 - 100 / (1 + g / (l || 1e-9))); } return o; }
export function macd(c: number[]) { const f = ema(c, 12), s = ema(c, 26), m = f.map((x, i) => x - s[i]), sg = ema(m, 9); return { m, s: sg, h: m.map((x, i) => x - sg[i]) }; }
export function bb(c: number[], n = 20, k = 2) { const u: number[] = [], l: number[] = [];
  c.forEach((_, i) => { if (i < n - 1) { u.push(NaN); l.push(NaN); return; } const w = c.slice(i - n + 1, i + 1), mu = w.reduce((a, b) => a + b) / n, sd = Math.sqrt(w.reduce((a, b) => a + (b - mu) ** 2, 0) / n); u.push(mu + k * sd); l.push(mu - k * sd); });
  return { u, l }; }
export function atr(cs: C[], n = 14) { const o: number[] = []; let p = 0;
  cs.forEach((c, i) => { const tr = i ? Math.max(c.high - c.low, Math.abs(c.high - cs[i - 1].close), Math.abs(c.low - cs[i - 1].close)) : c.high - c.low; p = i < n ? (p * i + tr) / (i + 1) : (p * (n - 1) + tr) / n; o.push(p); }); return o; }
export function vwap(cs: C[]) { let pv = 0, v = 0, d = -1; return cs.map(c => { const k = Math.floor(c.time / 86400); if (k !== d) { d = k; pv = 0; v = 0; } pv += ((c.high + c.low + c.close) / 3) * c.volume; v += c.volume; return pv / (v || 1); }); }
