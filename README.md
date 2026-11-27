# EliZ Scalping Terminal

Terminal trading ala Bloomberg untuk crypto scalping, berbasis logika scenario @eliz883: range edge, deviation+reclaim, breakout-retest. **No trigger, no trade.**

> ## ⚠ DISCLAIMER
> Ini alat trading **berisiko sangat tinggi**. Tidak ada jaminan profit. Leverage bisa menghabiskan seluruh modal. Ini bukan nasihat keuangan dan logikanya belum terbukti profitable secara statistik. Gunakan Paper mode dulu, lalu testnet, baru uang kecil. Semua risiko ada pada Anda.

## Arsitektur (penting)
GitHub Pages hanya hosting **statis**, jadi Next.js API Routes / Server Actions **tidak bisa jalan** di sana. Maka:
- **Frontend** (Next.js static export di GitHub Pages): chart, order book, tape, sinyal, paper trading. Data langsung dari WebSocket publik Binance.
- **Backend live trading** (`functions/`, Firebase Cloud Functions + ccxt): API key exchange hanya di Firebase Secret Manager, tidak pernah di browser/repo. Dilindungi Firebase Auth (hanya `ALLOWED_EMAIL`), konfirmasi `LIVE`, batas `MAX_NOTIONAL_USD`, dan **sandbox/testnet ON secara default**.

## 1. Upload ke GitHub (lewat web)
1. Ekstrak zip di komputer. GitHub web **tidak** mengekstrak zip otomatis.
2. Repo baru > Add file > Upload files > seret **isi** folder (bukan zip).
3. Folder `.github` sering tersembunyi. Cek di tab Code bahwa `.github/workflows/deploy.yml` ada. Jika tidak: Add file > Create new file, ketik nama `.github/workflows/deploy.yml`, tempel isi file `deploy.yml` yang disertakan.

## 2. GitHub Pages
Settings > Pages > Source: **GitHub Actions**. Push ke `main` akan men-deploy otomatis. URL: `https://USER.github.io/NAMA-REPO/`.
(Jika repo bernama `USER.github.io`, hapus baris `NEXT_PUBLIC_BASE_PATH` di workflow.)

## 3. Firebase (opsional, hanya untuk LIVE)
1. Firebase Console: buat project, upgrade ke **Blaze** (wajib untuk Functions + Secret Manager).
2. Authentication > Sign-in method > aktifkan **Google**. Settings > Authorized domains > tambahkan `USER.github.io`.
3. Project settings > Web app: salin config.
4. Buka **Google Cloud Shell** (console.cloud.google.com, ikon terminal). Isi secret:
   ```
   firebase functions:secrets:set BINANCE_KEY --project PROJECT_ID
   firebase functions:secrets:set BINANCE_SECRET --project PROJECT_ID
   ```
   Ulangi untuk `BYBIT_KEY/SECRET`, `OKX_KEY/SECRET/PASSWORD`. Untuk exchange yang tidak dipakai, isi nilai dummy.
5. API key di exchange: **tanpa izin withdraw**, batasi IP jika bisa. Mulai dengan key testnet.
6. IAM > Service Accounts: buat service account dengan role *Cloud Functions Admin*, *Service Account User*, *Firebase Admin*, *Secret Manager Viewer*. Buat key JSON.
7. GitHub Settings > Secrets and variables > Actions:
   - **Secret** `FIREBASE_SERVICE_ACCOUNT` = isi JSON key.
   - **Variables**: `FIREBASE_API_KEY`, `FIREBASE_AUTH_DOMAIN`, `FIREBASE_PROJECT_ID`, `FIREBASE_APP_ID`, `ALLOWED_EMAIL`, `MAX_NOTIONAL_USD` (mis. 50), `LIVE_SANDBOX` (`true`), `DEPLOY_FUNCTIONS` (`true`), `ORDER_URL` (URL function `order` dari log deploy pertama, lalu jalankan ulang workflow).
8. Hanya set `LIVE_SANDBOX=false` setelah testnet terbukti jalan.

## Fitur & shortcut
Dashboard drag/resize (react-grid-layout, layout tersimpan), chart multi-TF dengan EMA 9/20/50, VWAP, Bollinger, RSI/MACD/ATR di panel sinyal, order book + depth, tape, watchlist, posisi + jurnal, risk panel, kalender makro.
`B` long · `S` short · `Shift+B/S` force tanpa trigger · `X` tutup semua. Sizing berdasarkan % risk, partial TP 50% di 1R lalu SL ke BE dan trailing 1R. Daily loss limit dan High Volatility Alert (size x0.5 satu jam sebelum rilis, entry diblokir 30 menit sesudah).

## Batasan saat ini
- Tanggal makro di `src/lib/macro.ts` **harus Anda verifikasi** di situs resmi.
- Belum ada: Volume Profile, VWAP bands, drawing tools, alert level, panel news/X, journal database, shadcn/ui.
- Posisi LIVE dikelola exchange (SL/TP dikirim sebagai parameter ccxt, verifikasi perilakunya per exchange di testnet). Spot tidak mengirim SL/TP. Partial TP/trailing hanya aktif di paper.
- Paper fill = harga last, fee 0.04% flat, tanpa slippage. Hasil paper lebih optimis dari realita.
- Paper P&L hanya dipantau untuk simbol yang sedang dibuka.
