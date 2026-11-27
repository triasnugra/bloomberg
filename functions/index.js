// Backend order proxy. API key hanya ada di Secret Manager. SANDBOX default ON.
const { onRequest } = require('firebase-functions/v2/https');
const { defineSecret } = require('firebase-functions/params');
const admin = require('firebase-admin'); const ccxt = require('ccxt');
admin.initializeApp();
const S = Object.fromEntries(['BINANCE_KEY','BINANCE_SECRET','BYBIT_KEY','BYBIT_SECRET','OKX_KEY','OKX_SECRET','OKX_PASSWORD'].map(n => [n, defineSecret(n)]));
exports.order = onRequest({ secrets: Object.values(S), cors: true, region: 'asia-southeast1' }, async (req, res) => {
  try {
    if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
    const tok = (req.headers.authorization || '').replace('Bearer ', '');
    const u = await admin.auth().verifyIdToken(tok);
    if (u.email !== process.env.ALLOWED_EMAIL) return res.status(403).json({ error: 'forbidden' });
    const { exchange, market, symbol, side, qty, price, sl, tp, confirm } = req.body;
    if (confirm !== 'LIVE') return res.status(400).json({ error: 'confirm LIVE required' });
    if (!['binance', 'bybit', 'okx'].includes(exchange)) return res.status(400).json({ error: 'bad exchange' });
    if (!(qty > 0) || qty * price > Number(process.env.MAX_NOTIONAL_USD || 200)) return res.status(400).json({ error: 'notional > MAX_NOTIONAL_USD' });
    const K = exchange.toUpperCase();
    const ex = new ccxt[exchange === 'binance' && market !== 'spot' ? 'binanceusdm' : exchange]({
      apiKey: S[K + '_KEY'].value(), secret: S[K + '_SECRET'].value(), password: exchange === 'okx' ? S.OKX_PASSWORD.value() : undefined,
      options: { defaultType: market === 'spot' ? 'spot' : 'swap' } });
    if (process.env.LIVE_SANDBOX !== 'false') ex.setSandboxMode(true);
    const sym = market === 'spot' ? symbol.replace('USDT', '/USDT') : symbol.replace('USDT', '/USDT:USDT');
    const params = market === 'spot' ? {} : { stopLoss: { triggerPrice: sl }, takeProfit: { triggerPrice: tp } };
    const o = await ex.createOrder(sym, 'market', side === 'long' ? 'buy' : 'sell', qty, undefined, params);
    res.json({ ok: true, id: o.id, sandbox: process.env.LIVE_SANDBOX !== 'false' });
  } catch (e) { res.status(500).json({ error: String(e.message || e) }); }
});
