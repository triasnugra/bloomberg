// VERIFIKASI tanggal di kalender resmi (federalreserve.gov, bls.gov) sebelum dipakai. Edit array ini.
export const EVENTS = [{ n: 'NFP', t: '2026-12-04T13:30:00Z' }, { n: 'FOMC', t: '2026-12-09T19:00:00Z' }, { n: 'CPI', t: '2026-12-10T13:30:00Z' }];
// PRE: 60 mnt sebelum rilis -> size x0.5. POST: 30 mnt sesudah -> entry diblokir.
export function macroState(now = Date.now()) {
  for (const e of EVENTS) { const d = (Date.parse(e.t) - now) / 60000;
    if (d <= 60 && d > 0) return { level: 'PRE', mult: 0.5, ev: e, d };
    if (d <= 0 && d >= -30) return { level: 'POST', mult: 0, ev: e, d }; }
  return { level: 'CLEAR', mult: 1, ev: null, d: 0 };
}
export const nextEvent = (now = Date.now()) => EVENTS.find(e => Date.parse(e.t) > now);
