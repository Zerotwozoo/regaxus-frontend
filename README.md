# rega88

## Jalankan lokal

1. Install Node.js 20 LTS, lalu jalankan `npm ci`.
2. Salin `.env.example` menjadi `.env.local` dan isi key server-side. Jangan commit `.env.local`.
3. Jalankan `npm run dev`, lalu buka `http://localhost:3000`.

Tanpa konfigurasi API, beranda memakai katalog pratinjau lokal. Katalog Codejackpot memakai API server-side dan credential `standard` atau `sandbox`.
Dengan credential standard, tombol **Mainkan demo** mencoba game tanpa memakai saldo wallet. Mode demo memudahkan pemeriksaan integrasi; live casino tetap perlu credential standard.

## Katalog dan JackpotGroup

Untuk memakai akun standard, isi `CODEJACKPOT_APP_ID` dan `CODEJACKPOT_SECRET` dengan pasangan standard dari panel Codejackpot. Simpan secret hanya di environment server.

Atur jackpot di panel Codejackpot → **Jackpots**: pilih currency (EUR/USD), provider, aktifkan tier, lalu tinjau `payback` sebelum mengaktifkannya. Panel adalah cara tercepat untuk mengatur seed, pertumbuhan, batas taruhan, jadwal drop, dan win limits.

`CODEJACKPOT_JACKPOT_GROUP` memilih grup jackpot yang sudah tersedia pada akun ketika game diluncurkan. Kosong berarti grup utama; nama grup hanya boleh berisi `a-z`, `0-9`, `-`, `_` (maksimum 32 karakter). Untuk grup terpisah, buat grup bernama sama di konfigurasi jackpot panel, lalu isi variabel ini—misalnya `CODEJACKPOT_JACKPOT_GROUP=basic`. Jika grup utama memakai alias, gunakan aliasnya. Situs meneruskan nilai itu sebagai `JackpotGroup`; variabel ini tidak membuat grup atau mengubah tier.

## Menyiapkan wallet uang asli

Mode uang asli dinonaktifkan secara default. Jangan aktifkan sebelum:

1. Membuat project Supabase dan menjalankan `supabase/migrations/202612180001_wallet.sql` melalui SQL Editor.
2. Mengisi `SUPABASE_URL`, `SUPABASE_ANON_KEY`, dan `SUPABASE_SERVICE_ROLE_KEY` pada environment server. Service-role key bersifat rahasia dan tidak boleh dipakai di browser.
3. Deploy aplikasi Next.js ke domain HTTPS publik. Codejackpot tidak dapat mengakses `localhost`.
4. Mengatur callback wallet Codejackpot ke `https://DOMAIN-ANDA/api/codejackpot/wallet`, lalu menjalankan **Configuration → Wallet Callback → Test**. Test player `codejackpot-wallet-test` disediakan oleh migration.
5. Menghubungkan penyedia pembayaran/deposit dan menguji alur pengisian saldo. Halaman deposit belum terhubung ke payment gateway.

Sebelum semua langkah di atas siap, biarkan `CODEJACKPOT_REAL_MONEY_ENABLED=false` dan `CODEJACKPOT_WALLET_TESTED=false`. Setelah callback dan funding teruji, gunakan AppID/secret standard, mata uang akun yang sama dengan `CODEJACKPOT_CURRENCY`, lalu aktifkan kedua flag dari environment server. Restart/redeploy aplikasi setelah mengubah environment.
