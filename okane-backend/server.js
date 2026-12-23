const express = require('express');
const cors = require('cors');
const midtransClient = require('midtrans-client');

const app = express();
app.use(cors()); // Mengizinkan frontend script.js mengakses server ini
app.use(express.json());

// =========================================================================
// 1. KONFIGURASI KEY MIDTRANS SANDBOX (ENV ATAU PLACEHOLDER DEMO)
// =========================================================================
const SERVER_KEY = process.env.MIDTRANS_SERVER_KEY || "YOUR_MIDTRANS_SERVER_KEY";
const CLIENT_KEY = process.env.MIDTRANS_CLIENT_KEY || "YOUR_MIDTRANS_CLIENT_KEY";
const isDemoMode =
    SERVER_KEY === "YOUR_MIDTRANS_SERVER_KEY" ||
    CLIENT_KEY === "YOUR_MIDTRANS_CLIENT_KEY";

// 2. Inisialisasi SDK Midtrans (hanya jika key asli tersedia)
let snap = null;
if (!isDemoMode) {
    snap = new midtransClient.Snap({
        isProduction: false,
        serverKey: SERVER_KEY,
        clientKey: CLIENT_KEY
    });
}

app.get('/api/v1/health', (req, res) => {
    res.json({
        status: 'ok',
        mode: isDemoMode ? 'demo' : 'midtrans_sandbox'
    });
});

// 3. Endpoint Utama untuk Membuat Snap Token
app.post('/api/v1/charge-transaction', async (req, res) => {
    try {
        const { orderId, amount, itemDescription } = req.body;

        if (isDemoMode || !snap) {
            return res.json({
                mode: 'demo',
                orderId,
                message: 'Midtrans sandbox key belum dikonfigurasi, gunakan simulasi gateway lokal.'
            });
        }

        const parameter = {
            transaction_details: {
                order_id: orderId,
                gross_amount: parseInt(amount, 10)
            },
            item_details: [{
                id: "ITEM-01",
                price: parseInt(amount, 10),
                quantity: 1,
                name: itemDescription
            }],
            credit_card: {
                secure: true
            }
        };

        const transaction = await snap.createTransaction(parameter);
        res.json({
            mode: 'midtrans_sandbox',
            token: transaction.token,
            redirect_url: transaction.redirect_url
        });
    } catch (error) {
        console.error("Midtrans Error:", error);
        res.status(500).json({ error: error.message });
    }
});

const PORT = process.env.PORT || 5001;
app.listen(PORT, () => {
    console.log(`Server OKANE Backend (${isDemoMode ? 'Demo Mode' : 'Midtrans Sandbox'}) berjalan di http://localhost:${PORT}`);
});
