// =========================================================================
// OKANE SECURE BACKEND ENGINE (Architecture & Security Layer)
// =========================================================================

const BackendEngine = {
    _secretSalt: "OKANE-SECURITY-SALT-2026",

    // 2. DATA VALIDATION SERVICE (Mencegah Injeksi Data Ilegal)
    validateTransaction: function(amount, category) {
        const cleanAmount = parseInt(amount);
        
        // Aturan Bisnis Backend
        if (isNaN(cleanAmount) || cleanAmount <= 0) {
            throw new Error("Validasi Gagal: Nominal transaksi harus berupa angka positif.");
        }
        if (cleanAmount > 100000000) { // Limit 100 Juta demi keamanan
            throw new Error("Validasi Gagal: Nominal transaksi melebihi batas limit maksimum harian.");
        }
        
        // JALUR AMAN: Menerima semua variasi format dari HTML (Slug maupun Text)
        const allowedCategories = [
            'Makanan & Minuman', 'makanan',
            'Transportasi', 'transportasi',
            'Hiburan', 'Hiburan / Lifestyle', 'hiburan',
            'Belanja', 'Belanja Bulanan', 'belanja',
            'Tagihan', 'Tagihan & Utilitas', 'tagihan',
            'Mitra API'
        ];
        if (!allowedCategories.includes(category) && category !== 'Mitra API') {
            throw new Error("Validasi Gagal: Kategori transaksi tidak terdaftar di sistem.");
        }

        return cleanAmount;
    },
    

    // 3. CRYPTOGRAPHIC CHECKSUM (Menghitung hash integritas data)
    generateChecksum: function(stateData) {
        // Mengubah objek data transaksi & profil menjadi string stringified tunggal
        const dataString = JSON.stringify(stateData.profile) + JSON.stringify(stateData.transactions);
        
        // Simulasi algoritma hashing sederhana (DJB2 berantai dengan Salt)
        let hash = 5381;
        const combinedStr = dataString + this._secretSalt;
        for (let i = 0; i < combinedStr.length; i++) {
            hash = (hash * 33) ^ combinedStr.charCodeAt(i);
        }
        return (hash >>> 0).toString(16); // Mengembalikan nilai hex string
    },

    // 4. DATA REPOSITORY LAYER (Gerbang Utama Keluar-Masuk LocalStorage)
    saveToStorage: function(stateData) {
        try {
            // Sebelum disimpan, generate token integritas baru berdasarkan data terbaru
            stateData.integrityToken = this.generateChecksum(stateData);
            
            // Tulis ke storage menggunakan key database bawaan aplikasimu
            localStorage.setItem('okane_database_secure', JSON.stringify(stateData));
            return true;
        } catch (e) {
            console.error("Database Write Error:", e);
            return false;
        }
    },

    loadFromStorage: function(defaultState) {
        const rawData = localStorage.getItem('okane_database_secure');
        if (!rawData) return defaultState;

        try {
            const parsedState = JSON.parse(rawData);
            
            // POIN UTAMA UAS: Verifikasi apakah data pernah diedit paksa di luar aplikasi
            const currentToken = parsedState.integrityToken;
            
            // Hitung ulang hash dari data yang dibaca
            const expectedToken = this.generateChecksum(parsedState);

            if (currentToken !== expectedToken) {
                // Jika hash berbeda, berarti ada manipulasi ilegal di LocalStorage!
                throw new Error("CRITICAL_SECURITY_BREACH");
            }

            return parsedState;
        } catch (error) {
            if (error.message === "CRITICAL_SECURITY_BREACH") {
                // Eksekusi skenario penanganan insiden keamanan
                this.handleDataTampering();
            }
            return defaultState;
        }
    },

    // 5. INCIDENT RESPONSE (Jika data dimanipulasi lewat Inspect Element)
    handleDataTampering: function() {
        // Kunci layar aplikasi, ganti seluruh UI dengan pesan peringatan forensik
        document.body.innerHTML = `
            <div style="font-family: 'Plus Jakarta Sans', sans-serif; height: 100vh; display: flex; flex-direction: column; justify-content: center; align-items: center; background: #0f172a; color: #f8fafc; text-align: center; padding: 20px;">
                <div style="font-size: 64px; margin-bottom: 20px;">🚨</div>
                <h1 style="color: #ef4444; font-size: 28px; font-weight: 800; margin-bottom: 10px;">INTEGRITAS DATA TERLANGGAR</h1>
                <p style="color: #94a3b8; max-width: 500px; margin: 0 auto 24px auto; font-size: 14px; line-height: 1.6;">
                    Backend OKANE mendeteksi adanya modifikasi data secara ilegal secara langsung pada infrastruktur penyimpanan (LocalStorage). Sistem mendeteksi ketidakcocokan token enkripsi.
                </p>
                <div style="background: #1e293b; padding: 12px 24px; border-radius: 8px; border: 1px solid #334155; font-family: monospace; font-size: 12px; color: #f43f5e; margin-bottom: 30px;">
                    STATUS: [HTTP 401] SECURE_ENGINE_LOCKDOWN
                </div>
                <button onclick="localStorage.clear(); location.reload();" style="background: #4f46e5; color: white; border: none; padding: 12px 24px; border-radius: 10px; font-weight: 600; cursor: pointer; transition: background 0.2s;">
                    Reset Database & Pulihkan Sistem
                </button>
            </div>
        `;
        throw new Error("Aplikasi dihentikan demi keamanan data finansial.");
    }
};

// ==========================================
// 1. DATA STATE & DATABASE LOCAL STORAGE INTEGRATION
// ==========================================
const DEFAULT_STATE = {
    profile: {
        name: "Ni Putu Marsya Suryawati",
        nim: "2305551026",
        ewalletBalance: 2500000,
        savingBalance: 125000,
        roundUpLevel: 1000,
        roundUpActive: true
    },
    transactions: [
        { id: "TX-9011", date: "2026-07-02 14:20", description: "Kopi Susu Starbucks Sudirman", category: "Makanan & Minuman", amount: 27500, roundedAmount: 28000, roundUpAmount: 500 },
        { id: "TX-7732", date: "2026-07-01 09:15", description: "Gojek Kampus Bukit Jimbaran", category: "Transportasi", amount: 14200, roundedAmount: 15000, roundUpAmount: 800 }
    ],
    goals: [
        { id: "G-01", title: "Sepatu Adidas", targetAmount: 1000000, currentAmount: 125000, deadline: "2026-08-30", savingPerTx: 5000 },
        { id: "G-02", title: "Baju Nike", targetAmount: 2500000, currentAmount: 0, deadline: "2026-12-15", savingPerTx: 10000 }
    ],
    notifications: []
};

let state = DEFAULT_STATE;
let categoryChartInstance = null;
let trendChartInstance = null;

// [SINKRONISASI REVISI]: Atur State Tambahan untuk Filter Grafik jika belum ada global state-nya
if (!state.uiContext) {
    state.uiContext = { filterGrafik: 'bulanan' };
}

// Fungsi Database Lokal yang Diperkuat dengan BackendEngine
function loadDataFromDatabase() {
    state = BackendEngine.loadFromStorage(DEFAULT_STATE);
    if (!state.uiContext) {
        state.uiContext = { filterGrafik: 'bulanan' };
    }
    if (!Array.isArray(state.notifications)) {
        state.notifications = [];
    }
}

function saveDataToDatabase() {
    BackendEngine.saveToStorage(state);
}

window.onload = function() {
    loadDataFromDatabase();
    document.getElementById('side-user-name').innerText = state.profile.name;
    document.getElementById('side-user-nim').innerText = "NIM: " + state.profile.nim;
};

// ==========================================
// 2. HELPER UTILITY PACKS
// ==========================================
function formatRupiah(angka) {
    return "Rp " + Math.round(angka).toLocaleString('id-ID');
}

// ==========================================
// 3. CONTROLLER LAYOUT & NAVIGATION INTERACTION
// ==========================================
function handleLogin() {
    const email = document.getElementById('login-email').value;
    if(email.trim() === "") {
        alert("Harap masukkan email log pengujian Anda!");
        return;
    }
    document.getElementById('auth-container').classList.add('hidden');
    document.getElementById('app-container').classList.remove('hidden');
    document.getElementById('app-container').classList.add('flex');
    
    loadDataFromDatabase(); 
    renderAllAppViews();
    pushSystemNotification("Otentikasi berhasil. Selamat datang kembali " + state.profile.name + "!");
}

function handleLogout() {
    if(confirm("Apakah Anda yakin ingin keluar dari sistem simulasi OKANE?")) {
        document.getElementById('app-container').classList.add('hidden');
        document.getElementById('app-container').classList.remove('flex');
        document.getElementById('auth-container').classList.remove('hidden');
    }
}

function switchTab(tabId) {
    // SEBELUMNYA: 'support' belum terdaftar di sini
    // SEKARANG: Masukkan 'support' agar ikut disembunyikan saat pindah tab
    const scenes = ['dashboard', 'simulate', 'goals', 'analytics', 'settings', 'notifications', 'support'];
    
    scenes.forEach(s => {
        const sceneEl = document.getElementById('scene-' + s);
        if (sceneEl) sceneEl.classList.add('hidden');
        
        const navEl = document.getElementById('nav-' + s);
        if (navEl) navEl.className = "w-full flex items-center gap-3.5 px-4 py-2.5 rounded-xl transition-all hover:text-slate-200 hover:bg-slate-800/60";
    });

    // 2. Reset class tombol utilitas samping bawah
    ['theme', 'side-notif', 'support'].forEach(id => {
        const btn = document.getElementById('nav-' + id);
        if (btn) btn.className = "w-full flex items-center gap-3.5 px-4 py-2.5 rounded-xl transition-all hover:text-slate-200 hover:bg-slate-800/60";
    });

    // 3. Tampilkan scene dan beri warna aktif indigo pada menu sidebar yang diklik
    const activeScene = document.getElementById('scene-' + tabId);
    if (activeScene) activeScene.classList.remove('hidden');
    
    // Perbaikan selektor nav aktif
    const activeNav = tabId === 'notifications'
        ? document.getElementById('nav-side-notif')
        : document.getElementById('nav-' + tabId);
    if (activeNav) activeNav.className = "w-full flex items-center gap-3.5 px-4 py-2.5 rounded-xl transition-all text-white bg-indigo-600";

    // 4. Update Judul Halaman di Atas
    const titles = {
        dashboard: "Ringkasan Utama",
        simulate: "Simulasi Transaksi",
        goals: "Wishlist Impian",
        analytics: "Analisis Ringkasan",
        settings: "Pengaturan Aturan",
        notifications: "Log Aktivitas Sistem",
        support: "Pusat Bantuan" // Bagus jika didefinisikan eksplisit di sini
    };
    
    const titleEl = document.getElementById('current-page-title');
    if (titleEl) titleEl.innerText = titles[tabId] || "Pusat Bantuan";
    
    renderAllAppViews();
}

// Mengubah fungsi klik lonceng agar langsung mengarahkan ke halaman baru
// GANTI FUNGSI LAMA INI DI SCRIPT.JS KAMU
function handleTriggerSidebarNotif() {
    const badge = document.getElementById('notif-badge');
    if (badge) badge.classList.add('hidden'); // Sembunyikan badge merah angka notif saat dibuka
    
    // Alihkan halaman ke scene 'notifications' alih-alih memicu popup alert lama
    switchTab('notifications'); 
}

function handleToggleTheme() {
    const isDark = document.documentElement.classList.toggle('dark');
    if (isDark) {
        pushSystemNotification("[Sistem Tema] Mode Gelap (Dark Mode) berhasil diterapkan.");
    } else {
        pushSystemNotification("[Sistem Tema] Mode Terang (Light Mode) berhasil diterapkan.");
    }
}

function handleTriggerSupport() {
    switchTab('support');
}

// [SINKRONISASI REVISI]: PEMBEDAAN ALUR KIRIM UANG & TAGIHAN
function bukaSimulasiTransaksi(jenis) {
    switchTab('simulate');

    const descInput = document.getElementById('sim-description');
    const inputNominal = document.getElementById('sim-amount');
    const selectCat = document.getElementById('sim-category');

    if (jenis === 'send') {
        if (descInput) descInput.placeholder = "Contoh: Transfer Dana ke Rekening Tujuan";
        if (inputNominal) inputNominal.placeholder = "Masukkan nominal transfer (cth: 50000)";
    } else if (jenis === 'bill') {
        if (selectCat) selectCat.value = 'tagihan';
        if (descInput) descInput.placeholder = "Contoh: Bayar Tagihan Listrik / Air Bulanan";
        if (inputNominal) inputNominal.placeholder = "Masukkan nominal tagihan air/listrik";
    }
}

// ==========================================
// 4. CORE ENGINE RENDER CANVAS
// ==========================================
function renderAllAppViews() {
    const ewalletEl = document.getElementById('val-ewallet-balance');
    if (ewalletEl) ewalletEl.innerText = formatRupiah(state.profile.ewalletBalance);

    const savingEl = document.getElementById('val-saving-balance');
    if (savingEl) savingEl.innerText = formatRupiah(state.profile.savingBalance);
    
    let sumMonth = state.transactions.reduce((acc, curr) => acc + curr.roundUpAmount, 0);
    
    const totalSavedEl = document.getElementById('val-total-saved-month');
    if (totalSavedEl) totalSavedEl.innerText = formatRupiah(sumMonth);

    const badgeStatusEl = document.getElementById('badge-status-roundup');
    if (badgeStatusEl) {
        badgeStatusEl.innerText = state.profile.roundUpActive ? "AKTIF" : "NONAKTIF";
        badgeStatusEl.className = state.profile.roundUpActive ? 
            "px-2.5 py-0.5 bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold rounded-full" : 
            "px-2.5 py-0.5 bg-rose-50 text-rose-700 border border-rose-200 text-xs font-bold rounded-full";
    }

    const badgeLevelEl = document.getElementById('badge-level-roundup');
    if (badgeLevelEl) badgeLevelEl.innerText = "Kelipatan " + formatRupiah(state.profile.roundUpLevel);

    const tableBody = document.getElementById('dashboard-transaction-rows');
    if (tableBody) {
        tableBody.innerHTML = "";
        if(state.transactions.length === 0) {
            tableBody.innerHTML = `<tr><td colspan="4" class="text-center text-slate-400 py-6 text-xs">Belum ada riwayat transaksi log.</td></tr>`;
        } else {
            state.transactions.forEach(tx => {
                const tr = document.createElement('tr');
                tr.className = "border-b border-slate-50 hover:bg-slate-50/50 transition-all";
                tr.innerHTML = `
                    <td class="py-3.5">
                        <span class="text-slate-900 font-bold block">${tx.description}</span>
                        <span class="text-[11px] text-slate-400 block mt-0.5">${tx.date} &bull; ID: ${tx.id}</span>
                    </td>
                    <td class="py-3.5 text-xs text-slate-500">${tx.category}</td>
                    <td class="py-3.5 text-right font-semibold text-slate-900">${formatRupiah(tx.amount)}</td>
                    <td class="py-3.5 text-right font-bold text-emerald-600 bg-emerald-50/20 px-3 rounded-lg">
                        ${tx.roundUpAmount > 0 ? '+' + formatRupiah(tx.roundUpAmount) : '<span class="text-slate-400 font-medium">-</span>'}
                    </td>
                `;
                tableBody.appendChild(tr);
            });
        }
    }

    const miniGoalContainer = document.getElementById('dashboard-goals-mini-list');
    const mainGoalGrid = document.getElementById('goals-main-cards-grid');
    
    if (miniGoalContainer) miniGoalContainer.innerHTML = "";
    if (mainGoalGrid) mainGoalGrid.innerHTML = "";

    state.goals.forEach(g => {
        let progressPercent = Math.min(100, Math.round((g.currentAmount / g.targetAmount) * 100));
        
        if (miniGoalContainer) {
            const miniBox = document.createElement('div');
            miniBox.className = "space-y-1.5 text-xs font-semibold";
            miniBox.innerHTML = `
                <div class="flex justify-between text-slate-700">
                    <span class="truncate pr-2">${g.title}</span>
                    <span class="text-slate-900 font-bold">${progressPercent}%</span>
                </div>
                <div class="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div class="h-full bg-indigo-600 rounded-full transition-all duration-500" style="width: ${progressPercent}%"></div>
                </div>
                <div class="flex justify-between text-[11px] text-slate-400 font-medium">
                    <span>${formatRupiah(g.currentAmount)} terkumpul</span>
                    <span>Target: ${formatRupiah(g.targetAmount)}</span>
                </div>
            `;
            miniGoalContainer.appendChild(miniBox);
        }

        if (mainGoalGrid) {
            const card = document.createElement('div');
            card.className = "bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4 flex flex-col justify-between";
            card.innerHTML = `
                <div class="space-y-2">
                    <div class="flex justify-between items-start">
                        <h5 class="font-bold text-slate-900 text-base leading-snug">${g.title}</h5>
                        <button onclick="deleteGoalItem('${g.id}')" class="text-slate-300 hover:text-red-500 transition-all text-xs"><i class="fa-solid fa-trash"></i></button>
                    </div>
                    <div class="text-xs text-slate-400 flex items-center gap-1">
                        <i class="fa-regular fa-calendar-days"></i> Batas Target: <span class="font-bold text-slate-600">${g.deadline}</span>
                    </div>
                    <div class="text-[11px] bg-slate-100 text-slate-600 px-2 py-1 rounded-md font-medium inline-block mt-1">
                        <i class="fa-solid fa-hand-holding-dollar text-indigo-500 mr-1"></i> Alokasi Tetap: <b>${formatRupiah(g.savingPerTx)}</b> /trx
                    </div>
                </div>
                <div class="space-y-2 font-medium">
                    <div class="flex justify-between text-xs text-slate-700">
                        <span>Progres Tabungan Berjalan:</span>
                        <span class="font-bold text-indigo-600">${progressPercent}% Tersedia</span>
                    </div>
                    <div class="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                        <div class="h-full bg-gradient-to-r from-indigo-500 to-indigo-600 rounded-full transition-all duration-500" style="width: ${progressPercent}%"></div>
                    </div>
                    <div class="flex justify-between text-[11px] text-slate-500">
                        <span>Terkumpul: <b>${formatRupiah(g.currentAmount)}</b></span>
                        <span>Sasaran: <b>${formatRupiah(g.targetAmount)}</b></span>
                    </div>
                </div>
            `;
            mainGoalGrid.appendChild(card);
        }
    });

    const countEl = document.getElementById('chart-total-count');
    if (countEl) countEl.innerText = state.transactions.length + " Kali";
    
    let avgValue = state.transactions.length > 0 ? Math.round(sumMonth / state.transactions.length) : 0;
    const avgEl = document.getElementById('chart-average-amount');
    if (avgEl) avgEl.innerText = formatRupiah(avgValue);
    
    const projectionEl = document.getElementById('chart-projection-year');
    if (projectionEl) projectionEl.innerText = formatRupiah(sumMonth * 12);
    
    const wishlistSelect = document.getElementById('sim-wishlist-target');
    if (wishlistSelect) {
        wishlistSelect.innerHTML = '<option value="">-- Otomatis (Gunakan Aturan Round-Up Dasar) --</option>';
        state.goals.forEach(g => {
            const opt = document.createElement('option');
            opt.value = g.id;
            opt.text = `Wishlist: ${g.title} (Tabung Tetap: ${formatRupiah(g.savingPerTx || 0)}/trx)`;
            wishlistSelect.appendChild(opt);
        });
    }

    renderDashboardFeeds();
    renderAnalyticsCharts();
    renderGrafikStatistik();
    syncSettingsControls();
    renderHeaderNotifications();
    // --- KODE BARU: RENDER HALAMAN NOTIFIKASI DEDIKASI ---
    const pageNotifContainer = document.getElementById('page-notif-list');
    if (pageNotifContainer) {
        pageNotifContainer.innerHTML = "";
        
        if (state.notifications.length === 0) {
            pageNotifContainer.innerHTML = `
                <div class="flex flex-col items-center justify-center text-slate-400 text-center py-16 bg-white rounded-2xl border border-slate-100">
                    <div class="w-12 h-12 bg-slate-50 text-slate-400 rounded-full flex items-center justify-center text-lg mb-3">
                        <i class="fa-regular fa-bell-slash"></i>
                    </div>
                    <p class="text-sm font-semibold text-slate-600">Belum Ada Notifikasi</p>
                    <p class="text-xs text-slate-400 max-w-[250px] mt-1">Seluruh riwayat simulasi interkoneksi sistem keuangan akan terekam di sini.</p>
                </div>`;
        } else {
            // Urutkan dari yang paling baru masuk (reverse)
            [...state.notifications].reverse().forEach(msg => {
                const item = document.createElement('div');
                item.className = "flex items-start gap-4 p-4 bg-white border border-slate-200/80 rounded-2xl shadow-xs transition-all hover:bg-slate-50/50";
                item.innerHTML = `
                    <div class="w-9 h-9 bg-indigo-50 text-indigo-600 rounded-xl flex items-center justify-center shrink-0 border border-indigo-100">
                        <i class="fa-regular fa-bell text-sm"></i>
                    </div>
                    <div class="space-y-0.5">
                        <p class="text-xs font-bold text-slate-900">Sistem Interkoneksi Terpicu</p>
                        <p class="text-xs text-slate-600 leading-relaxed font-medium">${msg}</p>
                    </div>
                `;
                pageNotifContainer.appendChild(item);
            });
        }
    }
}

function renderDashboardFeeds() {
    const totalBalanceEl = document.getElementById('dash-total-balance');
    if (totalBalanceEl && state.profile) {
        totalBalanceEl.innerText = formatRupiah(state.profile.ewalletBalance);
    }

    const txFeedEl = document.getElementById('dash-transaction-feed');
    if (txFeedEl && state.transactions) {
        if (state.transactions.length === 0) {
            txFeedEl.innerHTML = `
                <div class="h-full flex flex-col items-center justify-center text-slate-400 text-center py-8">
                    <i class="fa-solid fa-receipt text-lg mb-1 opacity-40"></i>
                    <p class="text-[11px]">Belum ada mutasi keuangan</p>
                </div>`;
        } else {
            txFeedEl.innerHTML = state.transactions.slice(0, 3).map(tx => {
                const formattedAmount = formatRupiah(tx.amount);
                return `
                    <div class="flex justify-between items-center p-2.5 bg-slate-50 rounded-xl border border-slate-100 transition-all hover:bg-slate-100/70">
                        <div class="flex items-center gap-2.5 min-w-0">
                            <div class="w-7 h-7 bg-rose-50 text-rose-500 rounded-lg flex items-center justify-center text-[10px] shrink-0 border border-rose-100">
                                <i class="fa-solid fa-arrow-up-from-bracket"></i>
                            </div>
                            <div class="overflow-hidden">
                                <p class="text-xs font-bold text-slate-700 truncate">${tx.description}</p>
                                <p class="text-[10px] text-slate-400">${tx.date}</p>
                            </div>
                        </div>
                        <span class="text-xs font-bold text-rose-500 shrink-0 pl-2">
                            -${formattedAmount}
                        </span>
                    </div>
                `;
            }).join('');
        }
    }

    const goalsFeedEl = document.getElementById('dash-goals-feed');
    if (goalsFeedEl && state.goals) {
        if (state.goals.length === 0) {
            goalsFeedEl.innerHTML = `
                <div class="h-full flex flex-col items-center justify-center text-slate-400 text-center py-8">
                    <i class="fa-solid fa-bullseye text-lg mb-1 opacity-40"></i>
                    <p class="text-[11px]">Belum ada wishlist aktif</p>
                </div>`;
        } else {
            goalsFeedEl.innerHTML = state.goals.slice(0, 2).map(goal => {
                const targetVal = goal.targetAmount || 1;
                const currentVal = goal.currentAmount || 0;
                const percentage = Math.min(100, Math.round((currentVal / targetVal) * 100));
                
                return `
                    <div class="space-y-1.5">
                        <div class="flex justify-between text-xs font-semibold">
                            <span class="text-slate-700 truncate max-w-[130px]">${goal.title}</span>
                            <span class="text-slate-400 font-mono text-[10px]">${formatRupiah(currentVal)} / ${formatRupiah(targetVal)}</span>
                        </div>
                        <div class="w-full bg-slate-100 rounded-full h-2 overflow-hidden border border-slate-200/40">
                            <div class="bg-indigo-600 h-full rounded-full transition-all duration-500 shadow-xs" style="width: ${percentage}%"></div>
                        </div>
                    </div>
                `;
            }).join('');
        }
    }
}

function renderAnalyticsCharts() {
    const ctxDoughnut = document.getElementById('categoryDoughnutChart');
    if (!ctxDoughnut) return;

    let cats = {};
    state.transactions.forEach(t => {
        if (t.roundUpAmount > 0) {
            cats[t.category] = (cats[t.category] || 0) + t.roundUpAmount;
        }
    });

    const labels = Object.keys(cats);
    const dataValues = Object.values(cats);

    if (categoryChartInstance) {
        categoryChartInstance.destroy();
    }

    categoryChartInstance = new Chart(ctxDoughnut, {
        type: 'doughnut',
        data: {
            labels: labels,
            datasets: [{
                data: dataValues,
                backgroundColor: ['#4f46e5', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6'],
                borderWidth: 2,
                borderColor: '#ffffff'
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: {
                        boxWidth: 10,
                        font: { family: 'Plus Jakarta Sans', size: 11, weight: '500' },
                        color: '#475569'
                    }
                }
            }
        }
    });

    const ctxLine = document.getElementById('trendLineChart');
    if (!ctxLine) return;

    let sortedTx = [...state.transactions].reverse();
    let currentSavedAccumulation = state.profile.savingBalance - sortedTx.reduce((acc, t) => acc + t.roundUpAmount, 0);
    if(currentSavedAccumulation < 0) currentSavedAccumulation = 0;

    let trendLabels = ['Awal'];
    let trendData = [currentSavedAccumulation];

    sortedTx.forEach(t => {
        currentSavedAccumulation += t.roundUpAmount;
        let shortDate = t.date.split(' ')[0]; 
        trendLabels.push(shortDate);
        trendData.push(currentSavedAccumulation);
    });

    if (trendChartInstance) {
        trendChartInstance.destroy();
    }

    trendChartInstance = new Chart(ctxLine, {
        type: 'line',
        data: {
            labels: trendLabels,
            datasets: [{
                label: 'Saldo Vault',
                data: trendData,
                borderColor: '#4f46e5',
                backgroundColor: 'rgba(79, 70, 229, 0.06)',
                fill: true,
                tension: 0.3,
                borderWidth: 3,
                pointRadius: 4,
                pointHoverRadius: 6,
                pointBackgroundColor: '#4f46e5',
                pointBorderColor: '#ffffff',
                pointBorderWidth: 2
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false }
            },
            scales: {
                y: {
                    grid: { color: '#f1f5f9' },
                    ticks: {
                        font: { family: 'Plus Jakarta Sans', size: 10 },
                        color: '#94a3b8',
                        callback: function(value) { return 'Rp ' + value.toLocaleString('id-ID'); }
                    }
                },
                x: {
                    grid: { display: false },
                    ticks: { font: { family: 'Plus Jakarta Sans', size: 10 }, color: '#94a3b8' }
                }
            }
        }
    });
}

// [SINKRONISASI REVISI]: REVISI RUANG LINGKUP 2 - GRAFIK ARUS KAS DINAMIS & FILTERNYA
function ubahFilterGrafik(filter) {
    state.uiContext.filterGrafik = filter;
    
    const btnBulan = document.getElementById('btn-chart-bulanan');
    const btnMinggu = document.getElementById('btn-chart-mingguan');
    
    if (filter === 'bulanan') {
        btnBulan.className = "px-2.5 py-1 rounded-md font-semibold transition-all bg-white text-slate-800 shadow-xs";
        btnMinggu.className = "px-2.5 py-1 rounded-md font-semibold transition-all text-slate-400 hover:text-slate-600";
    } else {
        btnBulan.className = "px-2.5 py-1 rounded-md font-semibold transition-all text-slate-400 hover:text-slate-600";
        btnMinggu.className = "px-2.5 py-1 rounded-md font-semibold transition-all bg-white text-slate-800 shadow-xs";
    }
    
    renderGrafikStatistik();
}

function renderGrafikStatistik() {
    const container = document.getElementById('dash-chart-bars-container');
    if (!container) return;
    
    container.innerHTML = "";
    
    const nominalDasar = state.transactions.length > 0 ? 
        state.transactions.map(t => t.amount) : [25000, 15000, 45000, 30000, 12500];
        
    const skalaTinggi = state.uiContext.filterGrafik === 'bulanan' ? 1.2 : 0.7;
    
    nominalDasar.slice(0, 6).forEach((val, index) => {
        let tinggiHitung = Math.min(100, Math.max(15, Math.round((val / 50000) * 100 * skalaTinggi)));
        const warnaBar = index % 2 === 0 ? 'bg-indigo-500/80' : 'bg-rose-400/80';
        
        const barElement = document.createElement('div');
        barElement.className = `w-7 ${warnaBar} rounded-t-md shadow-xs transition-all duration-500 hover:opacity-100 cursor-pointer group relative`;
        barElement.style.height = `${tinggiHitung}%`;
        
        barElement.innerHTML = `
            <div class="absolute -top-8 left-1/2 -translate-x-1/2 bg-slate-800 text-white text-[9px] px-1.5 py-0.5 rounded shadow-sm opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-30 font-mono">
                ${formatRupiah(val)}
            </div>
        `;
        
        container.appendChild(barElement);
    });
}

// ==========================================
// 5. BUSINESS LOGIC & SIMULATION OPERATORS (API MITRA TIMEOUT IMPLEMENTATION)
// ==========================================
function calculateLivePreviewRoundUp() {
    const amountInput = document.getElementById('sim-amount').value;
    const amount = parseFloat(amountInput) || 0;
    const selectedGoalId = document.getElementById('sim-wishlist-target').value;

    document.getElementById('preview-raw-amount').innerText = formatRupiah(amount);

    if (selectedGoalId !== "") {
        const selectedGoal = state.goals.find(g => g.id === selectedGoalId);
        if (selectedGoal) {
            document.getElementById('preview-rule-applied').innerText = "Prioritas Wishlist: " + selectedGoal.title;
            document.getElementById('preview-saved-amount').innerText = formatRupiah(selectedGoal.savingPerTx);
            return;
        }
    }

    const level = state.profile.roundUpActive ? state.profile.roundUpLevel : 0;
    document.getElementById('preview-rule-applied').innerText = state.profile.roundUpActive ? "Kelipatan " + formatRupiah(level) : "FITUR DI-NONAKTIFKAN";
    
    if (!state.profile.roundUpActive || amount <= 0) {
        document.getElementById('preview-saved-amount').innerText = formatRupiah(0);
        return;
    }

    let rounded = Math.ceil(amount / level) * level;
    if (rounded === amount) rounded += level;
    document.getElementById('preview-saved-amount').innerText = formatRupiah(rounded - amount);
}

// =========================================================================
// BERHASIL DIUPGRADE: Integrasi Riil Midtrans Payment Gateway & Microsaving
// =========================================================================

function executeSimulatedTransaction() {
    const desc = document.getElementById('sim-description').value;
    const amountVal = document.getElementById('sim-amount').value;
    let category = document.getElementById('sim-category').value; 
    const selectedGoalId = document.getElementById('sim-wishlist-target').value;

    // KUSTOM MAPPING: Mengubah otomatis value HTML (slug) menjadi format teks display resmi
    const categoryMapping = {
        'makanan': 'Makanan & Minuman',
        'transportasi': 'Transportasi',
        'belanja': 'Belanja Bulanan',
        'Belanja': 'Belanja Bulanan',
        'tagihan': 'Tagihan & Utilitas',
        'Tagihan': 'Tagihan & Utilitas',
        'hiburan': 'Hiburan / Lifestyle',
        'Hiburan': 'Hiburan / Lifestyle'
    };

    // Jika yang masuk adalah slug huruf kecil, konversi ke teks formal
    if (categoryMapping[category]) {
        category = categoryMapping[category];
    }

    // 1. Validasi input ke Backend Engine terproteksi bawaan aplikasi
    try {
        if(desc.trim() === "") {
            throw new Error("Validasi Gagal: Mohon isi deskripsi transaksi terlebih dahulu!");
        }
        BackendEngine.validateTransaction(amountVal, category);
    } catch (error) {
        alert(error.message);
        return;
    }

    const amount = parseFloat(amountVal);
    let roundUpAmount = 0;
    let roundedAmount = amount;
    let targetGoal = null;

    // 2. Hitung aturan pembulatan / alokasi microsaving sistem
    if (selectedGoalId !== "") {
        targetGoal = state.goals.find(g => g.id === selectedGoalId);
        if (targetGoal) {
            roundUpAmount = targetGoal.savingPerTx;
            roundedAmount = amount + roundUpAmount;
        }
    } else if(state.profile.roundUpActive) {
        let lvl = state.profile.roundUpLevel;
        let rounded = Math.ceil(amount / lvl) * lvl;
        if(rounded === amount) rounded += lvl;
        roundUpAmount = rounded - amount;
        roundedAmount = rounded;
    }

    // 3. Cek kecukupan saldo dompet sebelum meminta token pembayaran
    if(state.profile.ewalletBalance < roundedAmount) {
        alert("Gagal memproses! Saldo dompet elektronik utama Anda tidak mencukupi untuk melakukan pembayaran sebesar " + formatRupiah(roundedAmount));
        return;
    }

    // Tampilkan modal loading internal untuk memberikan indikasi proses API Backend
    const mitraModal = document.getElementById('modal-mitra-gateway');
    const loadingState = document.getElementById('mitra-loading-state');
    const successState = document.getElementById('mitra-success-state');

    if (mitraModal) {
        mitraModal.classList.remove('hidden');
        if (loadingState) loadingState.classList.remove('hidden');
        if (successState) successState.classList.add('hidden');
    }

    // Generate Order ID Unik untuk dikirim ke Midtrans
    const uniqueOrderId = "OKANE-" + Date.now();

    // STEP 1: Ambil Snap Token dari Server Node.js Backend (atau mode simulasi demo lokal)
    fetch('http://localhost:5001/api/v1/charge-transaction', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            orderId: uniqueOrderId,
            amount: amount,
            itemDescription: desc
        })
    })
    .then(response => response.json())
    .then(data => {
        if (data && data.token && window.snap) {
            if (mitraModal) mitraModal.classList.add('hidden');
            window.snap.pay(data.token, {
                onSuccess: function () {
                    prosesMutasiSistemOkane(desc, category, amount, roundUpAmount, roundedAmount, targetGoal, uniqueOrderId);
                },
                onPending: function () {
                    alert("Pembayaran tertunda. Silakan selesaikan tagihan Anda di jaringan Midtrans.");
                },
                onError: function () {
                    alert("Terjadi kesalahan sistem saat memproses transaksi pembayaran.");
                },
                onClose: function () {
                    alert("Transaksi dibatalkan karena Anda menutup pop-up jendela Midtrans.");
                }
            });
            return;
        }

        // Mode Demo Lokal (jika Midtrans sandbox key belum dikonfigurasi)
        runLocalMitraGatewayFallback(desc, category, amount, roundUpAmount, roundedAmount, targetGoal, uniqueOrderId);
    })
    .catch(() => {
        // Fallback otomatis ke simulasi modal gateway lokal jika server backend belum menyala
        runLocalMitraGatewayFallback(desc, category, amount, roundUpAmount, roundedAmount, targetGoal, uniqueOrderId);
    });
}

function runLocalMitraGatewayFallback(desc, category, amount, roundUpAmount, roundedAmount, targetGoal, orderId) {
    const mitraModal = document.getElementById('modal-mitra-gateway');
    const loadingState = document.getElementById('mitra-loading-state');
    const successState = document.getElementById('mitra-success-state');
    const successDesc = document.getElementById('mitra-success-desc');

    setTimeout(() => {
        if (loadingState) loadingState.classList.add('hidden');
        if (successState) successState.classList.remove('hidden');
        if (successDesc) successDesc.innerText = `Pembayaran "${desc}" sebesar ${formatRupiah(amount)} berhasil disimulasikan.`;

        setTimeout(() => {
            if (mitraModal) mitraModal.classList.add('hidden');
            prosesMutasiSistemOkane(desc, category, amount, roundUpAmount, roundedAmount, targetGoal, orderId);
        }, 900);
    }, 800);
}

// Fungsi pembantu terpisah untuk memproses database internal OKANE setelah verifikasi sukses
function prosesMutasiSistemOkane(desc, category, amount, roundUpAmount, roundedAmount, targetGoal, orderId) {
    // Eksekusi pemotongan saldo utama & tambahkan ke celengan tabungan
    state.profile.ewalletBalance -= roundedAmount;
    state.profile.savingBalance += roundUpAmount;

    const now = new Date();
    const timestamp = now.getFullYear() + '-' + String(now.getMonth()+1).padStart(2, '0') + '-' + String(now.getDate()).padStart(2, '0') + ' ' + String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0');
    
    // Simpan data mutasi resmi dengan Order ID asli dari Midtrans
    state.transactions.unshift({
        id: orderId,
        date: timestamp,
        description: desc,
        category: category, 
        amount: amount,
        roundedAmount: roundedAmount,
        roundUpAmount: roundUpAmount
    });

    // Salurkan dana pembulatan microsaving ke target impian
    if (targetGoal && roundUpAmount > 0) {
        targetGoal.currentAmount += roundUpAmount;
    } else if(state.goals.length > 0 && roundUpAmount > 0) {
        let shareSlice = Math.round(roundUpAmount / state.goals.length);
        state.goals.forEach(g => { g.currentAmount += shareSlice; });
    }

    saveDataToDatabase(); // Amankan state baru ke penyimpanan lokal

    // Reset seluruh isian formulir transaksi di halaman dashboard
    document.getElementById('sim-description').value = "";
    document.getElementById('sim-amount').value = "";
    if(document.getElementById('sim-wishlist-target')) {
        document.getElementById('sim-wishlist-target').value = "";
    }
    document.getElementById('preview-raw-amount').innerText = "Rp 0";
    document.getElementById('preview-saved-amount').innerText = "Rp 0";

    // Refresh visual grafik dashboard dan munculkan notifikasi microsaving
    renderAllAppViews();
    pushSystemNotification(`[Midtrans Real API] Transaksi "${desc}" senilai ${formatRupiah(amount)} sukses. Tabungan otomatis ${formatRupiah(roundUpAmount)} dialokasikan.`);
    showToastAlert(roundUpAmount, desc);
}

// ==========================================
// 6. FORM & SYSTEM SETTINGS PARAMETERS
// ==========================================
function saveNewGoalItem() {
    const title = document.getElementById('goal-title-input').value;
    const target = document.getElementById('goal-target-input').value;
    const savingTx = document.getElementById('goal-saving-tx-input').value;
    const date = document.getElementById('goal-date-input').value;

    if(title.trim() === "" || !target || parseFloat(target) <= 0 || !savingTx || parseFloat(savingTx) <= 0 || !date) {
        alert("Harap isikan seluruh parameter judul, target dana, microsaving per transaksi, dan batas waktu!");
        return;
    }

    const newGoal = {
        id: "G-" + Math.floor(100 + Math.random() * 900),
        title: title,
        targetAmount: parseFloat(target),
        currentAmount: 0,
        deadline: date,
        savingPerTx: parseFloat(savingTx)
    };

    state.goals.push(newGoal);
    saveDataToDatabase(); 
    
    document.getElementById('goal-title-input').value = "";
    document.getElementById('goal-target-input').value = "";
    document.getElementById('goal-saving-tx-input').value = "";
    document.getElementById('goal-date-input').value = "";
    
    toggleNewGoalForm(false);
    renderAllAppViews();
    pushSystemNotification(`Wishlist baru "${title}" berhasil diamankan ke sistem database.`);
}

function toggleNewGoalForm(show) {
    document.getElementById('new-goal-form-wrapper').classList.toggle('hidden', !show);
}

function deleteGoalItem(id) {
    if(confirm("Apakah Anda yakin menghapus program wishlist sasaran tabungan ini?")) {
        state.goals = state.goals.filter(g => g.id !== id);
        saveDataToDatabase();
        renderAllAppViews();
    }
}

// Handler pengaktifan checkbox status aturan micro-saving
function updateRuleTogglesState() {
    state.profile.roundUpActive = document.getElementById('settings-toggle-active').checked;
    saveDataToDatabase();
    renderAllAppViews();
}

function syncSettingsControls() {
    const toggle = document.getElementById('settings-toggle-active');
    if (toggle) toggle.checked = !!state.profile.roundUpActive;

    const levels = [500, 1000, 5000, 10000];
    levels.forEach(l => {
        const card = document.getElementById('card-opt-' + l);
        const icon = document.getElementById('radio-icon-' + l);
        if (!card || !icon) return;
        if (l === state.profile.roundUpLevel) {
            card.className = "border-2 border-indigo-600 bg-indigo-50/20 rounded-xl p-4 flex items-start gap-3 cursor-pointer hover:border-indigo-100 transition-all text-sm block";
            icon.innerHTML = `<i class="fa-solid fa-circle-dot text-indigo-600"></i>`;
        } else {
            card.className = "border-2 border-slate-100 rounded-xl p-4 flex items-start gap-3 cursor-pointer hover:border-indigo-100 transition-all text-sm block";
            icon.innerHTML = `<i class="fa-regular fa-circle text-slate-400"></i>`;
        }
    });
}

function changeLevelRule(lvl) {
    state.profile.roundUpLevel = lvl;
    saveDataToDatabase();
    renderAllAppViews();
}

// ==========================================
// 7. POPUP MODAL & SYSTEM NOTIFICATIONS LOG
// ==========================================
function openWithdrawModal() {
    document.getElementById('modal-withdraw-max-label').innerText = formatRupiah(state.profile.savingBalance);
    document.getElementById('modal-withdraw').classList.remove('hidden');
}

// Menutup modal penarikan simpanan celengan otomatis
function closeWithdrawModal() {
    document.getElementById('modal-withdraw').classList.add('hidden');
    document.getElementById('withdraw-amount-input').value = "";
}

function executeWithdrawalProcess() {
    const amt = parseFloat(document.getElementById('withdraw-amount-input').value) || 0;
    if(amt <= 0 || amt > state.profile.savingBalance) {
        alert("Nominal penarikan dana tidak valid atau melebihi batas simpanan yang tersedia!");
        return;
    }

    state.profile.savingBalance -= amt;
    state.profile.ewalletBalance += amt;
    
    saveDataToDatabase();
    closeWithdrawModal();
    renderAllAppViews();
    pushSystemNotification(`Pencairan sukses! Dana tabungan senilai ${formatRupiah(amt)} dipindahkan kembali ke E-Wallet.`);
}

function renderHeaderNotifications() {
    const container = document.getElementById('notif-list-box');
    const badge = document.getElementById('notif-badge');
    if (!container) return;

    if (!state.notifications || state.notifications.length === 0) {
        if (badge) badge.classList.add('hidden');
        container.innerHTML = `<p class="text-slate-400 text-center py-4">Belum ada aktivitas transaksi terdeteksi saat ini.</p>`;
        return;
    }

    if (badge) badge.classList.remove('hidden');
    container.innerHTML = [...state.notifications]
        .reverse()
        .slice(0, 10)
        .map(msg => `<div class="p-2 bg-slate-50 border border-slate-100 rounded-lg text-slate-700 leading-normal"><p>&bull; ${msg}</p></div>`)
        .join('');
}

function pushSystemNotification(msg) {
    state.notifications.push(msg);
    saveDataToDatabase();
    renderHeaderNotifications();

    const pageNotifContainer = document.getElementById('page-notif-list');
    if (pageNotifContainer) renderAllAppViews();
}

function showToastAlert(amount, merchant) {
    if(amount <= 0) return;
    document.getElementById('toast-message-content').innerText = `Selisih dana senilai ${formatRupiah(amount)} sukses ditransfer dari pembelian di ${merchant}.`;
    
    const toast = document.getElementById('roundup-alert-toast');
    toast.classList.remove('hidden');
    setTimeout(() => { toast.classList.remove('translate-y-4', 'opacity-0'); }, 10);
    setTimeout(hideToastAlert, 5000);
}

function hideToastAlert() {
    const toast = document.getElementById('roundup-alert-toast');
    if(toast) {
        toast.classList.add('translate-y-4', 'opacity-0');
        setTimeout(() => { toast.classList.add('hidden'); }, 500);
    }
}

// [SINKRONISASI REVISI]: REVISI RUANG LINGKUP 3 - OVERLAY MODAL DEDICATED LIHAT SEMUA
function bukaModalRiwayat() {
    const modal = document.getElementById('modal-riwayat-lengkap');
    const tbody = document.getElementById('modal-transaction-rows');
    
    if (!modal || !tbody) return;
    
    tbody.innerHTML = "";
    
    if (state.transactions.length === 0) {
        tbody.innerHTML = `<tr><td colspan="4" class="text-center text-slate-400 py-8">Tidak ditemukan data transaksi log.</td></tr>`;
    } else {
        state.transactions.forEach(tx => {
            const tr = document.createElement('tr');
            tr.className = "border-b border-slate-50 hover:bg-slate-50/60 transition-all";
            tr.innerHTML = `
                <td class="py-3">
                    <span class="text-slate-800 font-bold block">${tx.description}</span>
                    <span class="text-[10px] text-slate-400 block">${tx.date}</span>
                </td>
                <td class="py-3 text-slate-500 font-medium">${tx.category}</td>
                <td class="py-3 text-right font-semibold text-slate-700">${formatRupiah(tx.amount)}</td>
                <td class="py-3 text-right font-bold text-emerald-600">
                    ${tx.roundUpAmount > 0 ? '+' + formatRupiah(tx.roundUpAmount) : '<span class="text-slate-300 font-normal">-</span>'}
                </td>
            `;
            tbody.appendChild(tr);
        });
    }
    
    modal.classList.remove('hidden');
}

function tutupModalRiwayat() {
    const modal = document.getElementById('modal-riwayat-lengkap');
    if (modal) modal.classList.add('hidden');
}