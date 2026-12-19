const express = require('express');
const cors = require('cors');
const midtransClient = require('midtrans-client');

const app = express();
app.use(cors()); // Mengizinkan frontend script.js mengakses server ini
app.use(express.json());

// =========================================================================
// 1. MASUKKAN KEY DARI DASHBOARD MIDTRANS SANDBOX-MU DI SINI
// =========================================================================
const SERVER_KEY = process.env.MIDTRANS_SERVER_KEY || "YOUR_MIDTRANS_SERVER_KEY";
const CLIENT_KEY = process.env.MIDTRANS_CLIENT_KEY || "YOUR_MIDTRANS_CLIENT_KEY";

// 2. Inisialisasi SDK Midtrans
let snap = new midtransClient.Snap({
    isProduction: false, // false berarti menggunakan mode Sandbox (Simulasi)
    serverKey: SERVER_KEY,
    clientKey: CLIENT_KEY
});

// 3. Endpoint Utama untuk Membuat Snap Token
app.post('/api/v1/charge-transaction', async (req, res) => {
    try {
        const { orderId, amount, itemDescription } = req.body;

        // Parameter Transaksi sesuai Standar API Midtrans
        let parameter = {
            "transaction_details": {
                "order_id": orderId,
                "gross_amount": parseInt(amount)
            },
            "item_details": [{
                "id": "ITEM-01",
                "price": parseInt(amount),
                "quantity": 1,
                "name": itemDescription
            }],
            "credit_card": {
                "secure": true
            }
        };

        // Minta token ke server Midtrans secara aman (Server-to-Server)
        const transaction = await snap.createTransaction(parameter);
        
        // Kirim token kembali ke frontend script.js
        res.json({
            token: transaction.token,
            redirect_url: transaction.redirect_url
        });

    } catch (error) {
        console.error("Midtrans Error:", error);
        res.status(500).json({ error: error.message });
    }
});

// Jalankan server di port 5000
const PORT = 5001;
app.listen(PORT, () => {
    console.log(`🚀 Server OKANE Secure Backend berjalan di http://localhost:${PORT}`);
});