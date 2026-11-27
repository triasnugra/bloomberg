'use client';
import { create } from 'zustand'; import { persist } from 'zustand/middleware';
import { C, atr } from './indicators'; import { analyze } from './eliz'; import { macroState } from './macro'; import { sizeFor } from './risk'; import { liveOrder } from './live';
export type Pos = { id: number; sym: string; side: 'long' | 'short'; entry: number; qty: number; sl: number; tp: number; r: number; part: boolean };
let ws: WebSocket | null = null;
export const useStore = create<any>()(persist((set, get) => ({
  sym: 'BTCUSDT', tf: '15m', candles: [] as C[], bids: [], asks: [], trades: [], last: 0,
  mode: 'paper', ex: 'binance', market: 'swap', balance: 10000, start: 10000, dayPnl: 0, day: new Date().toDateString(),
  riskPct: 0.5, dailyLimit: 3, maxNotional: 5000, positions: [] as Pos[], closed: [] as any[], layout: null,
  setSym: (sym: string) => { set({ sym }); get().connect(); }, setTf: (tf: string) => { set({ tf }); get().connect(); }, set: (p: any) => set(p),
  connect: async () => {
    const { sym, tf } = get(); ws?.close();
    const r = await fetch(`https://api.binance.com/api/v3/klines?symbol=${sym}&interval=${tf}&limit=500`).then(r => r.json());
    const candles = r.map((k: any) => ({ time: k[0] / 1000, open: +k[1], high: +k[2], low: +k[3], close: +k[4], volume: +k[5] }));
    set({ candles, last: candles.at(-1).close, trades: [] });
    const s = sym.toLowerCase();
    ws = new WebSocket(`wss://stream.binance.com:9443/stream?streams=${s}@kline_${tf}/${s}@depth20@100ms/${s}@aggTrade`);
    ws.onmessage = e => { const { stream, data: d } = JSON.parse(e.data); let px = 0;
      if (stream.includes('kline')) { const k = d.k, c = { time: k.t / 1000, open: +k.o, high: +k.h, low: +k.l, close: +k.c, volume: +k.v }; px = c.close;
        set((st: any) => { const a = st.candles.slice(); a.at(-1).time === c.time ? (a[a.length - 1] = c) : a.push(c); return { candles: a, last: px }; }); }
      else if (stream.includes('depth')) set({ bids: d.bids.map((x: string[]) => [+x[0], +x[1]]), asks: d.asks.map((x: string[]) => [+x[0], +x[1]]) });
      else { px = +d.p; set((st: any) => ({ trades: [{ p: px, q: +d.q, sell: d.m, t: d.T }, ...st.trades].slice(0, 40), last: px })); }
      if (px) get().tick(px); };
  },
  close: (id: number, px: number, frac = 1) => set((s: any) => { const p = s.positions.find((x: Pos) => x.id === id); if (!p) return s;
    const q = p.qty * frac, pnl = (p.side === 'long' ? 1 : -1) * (px - p.entry) * q - px * q * 0.0004, rest = p.qty - q;
    return { balance: s.balance + pnl, dayPnl: s.dayPnl + pnl, positions: rest > 1e-9 ? s.positions.map((x: Pos) => x.id === id ? { ...x, qty: rest } : x) : s.positions.filter((x: Pos) => x.id !== id), closed: [{ id: Date.now(), sym: p.sym, side: p.side, px, pnl }, ...s.closed].slice(0, 50) }; }),
  tick: (px: number) => { const s = get(); if (s.day !== new Date().toDateString()) set({ day: new Date().toDateString(), dayPnl: 0 });
    for (const p of s.positions) { if (p.sym !== s.sym) continue; const d = p.side === 'long' ? 1 : -1, upd = (o: any) => set((st: any) => ({ positions: st.positions.map((x: Pos) => x.id === p.id ? { ...x, ...o } : x) }));
      if ((px - p.sl) * d <= 0) get().close(p.id, p.sl); else if ((px - p.tp) * d >= 0) get().close(p.id, p.tp);
      else if (!p.part && (px - p.entry) * d >= p.r) { get().close(p.id, px, 0.5); upd({ part: true, sl: p.entry }); } // partial TP @1R + BE
      else if (p.part) { const t = px - d * p.r; if ((t - p.sl) * d > 0) upd({ sl: t }); } } }, // trailing 1R
  trade: async (side: 'long' | 'short', force = false) => {
    const s = get(), sig = analyze(s.candles), m = macroState(), a = atr(s.candles).at(-1)!;
    if (m.mult === 0) return alert(`MACRO LOCK: ${m.ev!.n} baru rilis. Tunggu 30 menit.`);
    if (s.dayPnl <= -s.start * s.dailyLimit / 100) return alert('Daily loss limit tercapai. Stop trading hari ini.');
    let sl: number, tp: number;
    if (sig.state === 'TRIGGER' && sig.side === side) { sl = sig.sl!; tp = sig.tp2!; }
    else if (force) { const r = 1.2 * a; sl = side === 'long' ? s.last - r : s.last + r; tp = side === 'long' ? s.last + 2 * r : s.last - 2 * r; }
    else return alert('NO TRIGGER, NO TRADE. (Shift+klik/tombol = force)');
    let qty = sizeFor(s.balance, s.riskPct, s.last, sl, m.mult); if (qty * s.last > s.maxNotional) qty = Math.floor(s.maxNotional / s.last * 1e6) / 1e6;
    if (!qty) return;
    if (s.mode === 'live') {
      if (!confirm('LIVE = UANG SUNGGUHAN. Lanjut?') || !confirm(`Konfirmasi ${side.toUpperCase()} ${qty} ${s.sym} SL ${sl.toFixed(2)} TP ${tp.toFixed(2)}`) || prompt('Ketik LIVE untuk eksekusi') !== 'LIVE') return;
      try { alert(JSON.stringify(await liveOrder({ exchange: s.ex, market: s.market, symbol: s.sym, side, qty, price: s.last, sl, tp }))); } catch (e) { alert(String(e)); }
    } else set({ positions: [...s.positions, { id: Date.now(), sym: s.sym, side, entry: s.last, qty, sl, tp, r: Math.abs(s.last - sl), part: false }] });
  },
}), { name: 'eliz-terminal', partialize: (s: any) => ({ sym: s.sym, tf: s.tf, balance: s.balance, start: s.start, dayPnl: s.dayPnl, day: s.day, riskPct: s.riskPct, dailyLimit: s.dailyLimit, maxNotional: s.maxNotional, positions: s.positions, closed: s.closed, layout: s.layout, ex: s.ex, market: s.market }) }));
