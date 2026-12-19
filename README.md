# OKANE — Financial Dashboard & Micro Saving

Aplikasi web manajemen finansial dan *micro saving* berbasis metode **Round-Up Transaction** dengan integrasi simulasi pembayaran **Midtrans Snap API**.

- **Peran Saya:** System Analyst & System Design (Team Project) — menganalisis kebutuhan sistem, merancang alur bisnis dan spesifikasi fitur *Round-Up Micro Saving*, serta menyusun arsitektur alur integrasi antara dashboard frontend dan layanan pembayaran Midtrans Snap API.

## Fitur Utama
- **Autentikasi & Dashboard Finansial:** Ringkasan saldo tabungan *round-up*, grafik pertumbuhan dengan Chart.js, serta riwayat transaksi.
- **Round-Up Micro Saving:** Simulasi pembulatan transaksi ke tabungan otomatis.
- **Integrasi Midtrans Snap (Sandbox):** Endpoint backend `POST /api/v1/charge-transaction` pada `okane-backend/server.js`.

## Tech Stack
- **Frontend:** HTML5, CSS3, Tailwind CSS, Vanilla JavaScript, Chart.js, Font Awesome
- **Backend:** Node.js, Express.js, CORS, `midtrans-client`

## Menjalankan di Lokal
1. Masuk ke folder backend dan pasang dependensi:
   ```powershell
   cd okane-backend
   npm install
   $env:MIDTRANS_SERVER_KEY="YOUR_MIDTRANS_SERVER_KEY"
   $env:MIDTRANS_CLIENT_KEY="YOUR_MIDTRANS_CLIENT_KEY"
   node server.js
   ```
2. Jalankan frontend di terminal terpisah:
   ```powershell
   python -m http.server 8003
   ```
3. Buka `http://localhost:8003/` di browser.
