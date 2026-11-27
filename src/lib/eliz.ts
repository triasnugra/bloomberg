// Scenario engine ala EliZ: range edge -> deviation+reclaim / breakout-retest. NO TRIGGER, NO TRADE.
import { C, atr } from './indicators';
export type Sig = { state: 'TRIGGER' | 'WAIT'; side?: 'long' | 'short'; entry?: number; sl?: number; tp1?: number; tp2?: number; rr?: number; why: string; lo: number; hi: number; atr: number };
export function analyze(cs: C[]): Sig {
  if (cs.length < 60) return { state: 'WAIT', why: 'Memuat data...', lo: 0, hi: 0, atr: 0 };
  const a = atr(cs).at(-1)!, rg = cs.slice(-60, -4), hi = Math.max(...rg.map(c => c.high)), lo = Math.min(...rg.map(c => c.low)), mid = (hi + lo) / 2;
  const L = cs.at(-1)!, rec = cs.slice(-4), vavg = cs.slice(-21, -1).reduce((s, c) => s + c.volume, 0) / 20;
  const base = { lo, hi, atr: a }, wait = (why: string): Sig => ({ state: 'WAIT', why, ...base });
  if (hi - lo < 2 * a) return wait('Range terlalu sempit: tidak ada struktur');
  if (!rec.some(c => c.volume > 1.2 * vavg)) return wait('Volume tidak mengonfirmasi');
  const swLo = Math.min(...rec.map(c => c.low)), swHi = Math.max(...rec.map(c => c.high)), e = L.close;
  const mk = (side: 'long' | 'short', sl: number, tp1: number, tp2: number, why: string): Sig => {
    const rr = Math.abs(tp2 - e) / Math.abs(e - sl); return rr < 2 ? wait(`${why} tapi RR ${rr.toFixed(1)} < 2`) : { state: 'TRIGGER', side, entry: e, sl, tp1, tp2, rr, why, ...base }; };
  if (swLo < lo && e > lo && e < mid) return mk('long', swLo - 0.25 * a, mid, hi, 'Deviation + reclaim range low');
  if (swHi > hi && e < hi && e > mid) return mk('short', swHi + 0.25 * a, mid, lo, 'Deviation + reclaim range high');
  const prev = cs.slice(-10, -2);
  if (prev.some(c => c.close > hi) && L.low <= hi + 0.3 * a && e > hi && e > L.open) { const sl = Math.min(L.low, hi) - 0.25 * a, r = e - sl; return mk('long', sl, e + 1.5 * r, e + 3 * r, 'Breakout-retest hi'); }
  if (prev.some(c => c.close < lo) && L.high >= lo - 0.3 * a && e < lo && e < L.open) { const sl = Math.max(L.high, lo) + 0.25 * a, r = sl - e; return mk('short', sl, e - 1.5 * r, e - 3 * r, 'Breakdown-retest lo'); }
  return wait('Belum ada trigger di edge range');
}
