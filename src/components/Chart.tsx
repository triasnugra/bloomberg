'use client';
import { useEffect, useRef } from 'react'; import { createChart, LineStyle } from 'lightweight-charts';
import { useStore } from '@/lib/store'; import { ema, bb, vwap } from '@/lib/indicators'; import { analyze } from '@/lib/eliz';
export default function Chart() {
  const ref = useRef<HTMLDivElement>(null), S = useRef<any>({}), lines = useRef<any[]>([]);
  const { candles, positions, sym, tf, setTf } = useStore();
  useEffect(() => { const ch = createChart(ref.current!, { autoSize: true, layout: { background: { color: '#0a0a0a' }, textColor: '#aaa' }, grid: { vertLines: { color: '#161616' }, horzLines: { color: '#161616' } }, timeScale: { timeVisible: true } });
    const l = (color: string, w = 1) => ch.addLineSeries({ color, lineWidth: w as any, priceLineVisible: false, lastValueVisible: false });
    S.current = { c: ch.addCandlestickSeries(), e9: l('#ffd400'), e20: l('#ff8c00'), e50: l('#00bfff'), vw: l('#e040fb', 2), bu: l('#666'), bl: l('#666') }; return () => ch.remove(); }, []);
  useEffect(() => { if (candles.length < 60) return; const s = S.current, cl = candles.map((c: any) => c.close);
    const f = (v: number[]) => v.map((y, i) => ({ time: candles[i].time as any, value: y })).filter(x => isFinite(x.value)); const b = bb(cl);
    s.c.setData(candles); s.e9.setData(f(ema(cl, 9))); s.e20.setData(f(ema(cl, 20))); s.e50.setData(f(ema(cl, 50))); s.vw.setData(f(vwap(candles))); s.bu.setData(f(b.u)); s.bl.setData(f(b.l));
    lines.current.forEach(x => s.c.removePriceLine(x)); lines.current = []; const sig = analyze(candles);
    const add = (price: number, color: string, title: string) => lines.current.push(s.c.createPriceLine({ price, color, title, lineStyle: LineStyle.Dashed, lineWidth: 1, axisLabelVisible: true }));
    add(sig.hi, '#888', 'Range H'); add(sig.lo, '#888', 'Range L'); positions.filter((p: any) => p.sym === sym).forEach((p: any) => { add(p.entry, '#fff', 'ENTRY'); add(p.sl, '#f44', 'SL'); add(p.tp, '#4f4', 'TP'); }); }, [candles, positions, sym]);
  return <div className="h-full flex flex-col"><div className="flex gap-1 p-1 text-xs">{['1m', '5m', '15m', '1h', '4h'].map(t => <button key={t} onClick={() => setTf(t)} className={`px-2 ${tf === t ? 'bg-amber-500 text-black' : 'bg-zinc-800'}`}>{t}</button>)}<span className="ml-2 text-amber-400">{sym}</span></div><div ref={ref} className="flex-1" /></div>;
}
