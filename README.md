FIDI-SCIE — ADVANCED COMMAND & CONTROL
AESA Radar Monitoring + Multi-Domain Situational Awareness.
Monitoring-only. Simulated demonstration data. No weapon engagement / fire-control function.

Cara Membuka Radar — PENTING
Jangan buka index.html lama.

File radar yang aktif adalah:

👉 fidi-scie-aesa.html

Link GitHub Pages:
https://Pangkep.fidi-scie.id/fidi-scie-aesa.html
Jika nama repo Anda bukan Pangkep.fidi-scie.id, ganti link di atas menjadi:
https://Pangkep.fidi-scie.id/<nama-repo-anda>/fidi-scie-aesa.html

Struktur repo ini — jangan ubah file lama
repo/
├── index.html            (LAMA - JANGAN DIUBAH / JANGAN DIHAPUS)
├── fidi-scie-aesa.html   (BARU - versi terakhir + proteksi API) ✅ file utama radar
├── README.md             (BARU - file ini)
├── .gitignore            (BARU - cegah key ke-commit)
├── assets/               (lama - biarkan)
├── engine/               (lama - biarkan)
├── CNAME                 (lama - biarkan)
├── README.txt            (lama - biarkan, bukan README utama)
└── file lama lainnya      (biarkan)
GitHub hanya menampilkan README.md sebagai README utama. README.txt yang lama dibiarkan saja, tidak dipakai.

Apa yang ada di fidi-scie-aesa.html
Central PPI 360° — Range 100 NM, sweep, track bergerak
Radar System Status — AESA GaN (10 baris + mini-bar)
Sensor Fusion — freshness / sync / availability
Track & Contact Information — 10 kolom
Realtime Map — SATELLITE / MAP / TERRAIN + pin S1–S4, airport, port
Ground Traffic — 3 koridor Pettarani / Urip Sumoharjo / Trans Sulawesi
3D GIS Terrain, AI Advisory, UAV / UGV Fleet
Alarms + ACK + beep per severity, Event Log, Performance Trends
Degraded / Fault / Recover, PAUSE, 1x / 2x
Mode: SIMULATED vs REALTIME FAKTUAL
SIMULATED (default)	REALTIME FAKTUAL
Base map satelit	Citra asli (Esri / OSM)	Citra asli (Esri / OSM)
Posisi jalan / kota	Koordinat asli	Koordinat asli
Traffic lancar / ramai / padat	Diacak tiap 5 detik (simulasi)	Dari API Google / TomTom
Avg Speed	Rata-rata kendaraan simulasi	Dari API
Posisi kendaraan	Titik acak	Dari API / probe data
Insiden	Teks contoh	Dari API
Jangan klaim data SIMULATED sebagai data live.

Mengaktifkan REALTIME FAKTUAL
Buka fidi-scie-aesa.html
Klik [ENABLE REALTIME MAP]
Modal muncul: “Apakah Anda bersedia membayar / mengaktifkan API?”
NO → tetap SIMULATED
YES → lanjut ke pembayaran & koneksi
Pilih API:
Google Maps Platform (BERBAYAR) — wajib untuk traffic live
APIs: Maps JavaScript API, Roads API, Distance Matrix API, Directions API
Cakupan: Global — ikut lokasi user / area peta, bukan cuma Makassar
OpenStreetMap + Leaflet (GRATIS) — base map saja, tanpa traffic live
TomTom (Opsional) — Traffic Flow API, free tier 2.500 req/hari
Pembayaran & Aktivasi (di Google Cloud Console, BUKAN di app ini):
Buat Project baru
Aktifkan Billing
Aktifkan 4 API di atas
Buat API Key + batasi referrer + hanya 4 API itu
Paste API Key di app → [SIMPAN KEY] → [TEST KONEKSI] → [BUKA MAIN PAGE - REALTIME]
Banner berubah jadi: MODE: REALTIME FAKTUAL - API CONNECTED
Untuk kembali ke simulasi: klik [PUTUSKAN API / KEMBALI KE SIMULASI] atau [HAPUS KEY].

Proteksi API Key — Di mana key disimpan? Apakah aman?
Di app ini (demo / pakai sendiri)
Key hanya disimpan di browser Anda sendiri:
Sesi ini → hilang saat tab / browser ditutup
Perangkat ini → tersimpan di browser ini saja
Key tidak dikirim ke server lain, tidak masuk ke kode, tidak ikut ke git
Tampil tersamarkan: AIza••••...Ab12
Ada tombol [TAMPILKAN / SEMBUNYIKAN KEY], [SALIN KEY], [SIMPAN KEY], [HAPUS KEY]
Ini cukup aman untuk demo pribadi, tapi belum aman untuk app publik yang dibuka banyak orang.

Untuk produksi (app dibagi ke banyak user)
Jangan tempel key di frontend. Arsitektur yang benar:

Browser User → Server / Proxy Anda → Google API
               (key di server, di Environment Variable / Secret Manager)
Browser tidak pernah melihat key asli.

Wajib setelah beli key — batasi di Google Cloud
Google Cloud Console → Credentials → pilih API Key Anda
Application restriction: HTTP referrer → hanya domain Anda, misal https://domain-anda.com/*
API restriction: hanya 4 API di atas
Set Billing Alert, misal di Rp 100.000 / Rp 500.000
Kalau curiga bocor → Regenerate / Delete key → buat baru
JANGAN lakukan ini — Key bisa bocor
❌ Jangan commit key ke git
❌ Jangan paste key di file .html / .js yang di-push
❌ Jangan share screenshot yang menampilkan key utuh
❌ Jangan kirim key lewat chat / WhatsApp / email yang tidak perlu

Cek sebelum upload / push ke git
Cari di file fidi-scie-aesa.html:

AIza
Harusnya tidak ada key asli di dalam file. Kalau ada, hapus dulu.

File .gitignore di repo ini sudah berisi:

.env
*.key
*api-key*
config.js
secrets.json
Biaya API — gambaran umum
Google Maps Platform: Pay-as-you-go per 1000 loads / request + free credit bulanan. Bayar per pemakaian, bukan per kota. 1 key berlaku global.
TomTom: Free tier 2.500 request/hari, selebihnya pay-as-you-go.
OpenStreetMap: Gratis (fair-use), tanpa traffic live.
App ini TIDAK memungut pembayaran. Pembayaran dilakukan di Google Cloud Console / TomTom Developer, bukan di dalam app. App ini tidak meminta nomor kartu / CVV.

Troubleshooting
Map tidak muncul?

Cek koneksi internet (tile Esri / OSM butuh internet)
Coba ganti SATELLITE → MAP → TERRAIN
Buka link tapi tampil versi lama?

Anda membuka index.html lama. Buka yang benar: .../fidi-scie-aesa.html
Clear cache browser / hard refresh (Ctrl + Shift + R)
TEST KONEKSI gagal?

Key kosong → isi dulu
Key < 10 karakter → key tidak valid
Key belum aktif Billing di Google Cloud → aktifkan Billing dulu
API belum diaktifkan → aktifkan 4 API di atas
Key hilang setelah tutup browser?

Itu normal kalau pilih “Simpan hanya di sesi ini”. Pilih “Simpan di perangkat ini” kalau mau tersimpan.
Tagihan membengkak?

Cek Quota di Google Cloud, batasi referrer + API, set Billing Alert, rotasi key jika perlu.
Catatan scope
Monitoring-only. Tidak ada fungsi senjata, fire-control, targeting, atau engagement otonom.
Data SIMULATED harus dilabeli SIMULATED.
Data REALTIME hanya faktual jika API Key valid dan terhubung ke provider resmi.
Jangan gunakan app ini untuk keputusan operasional nyata tanpa validasi dari sistem resmi.
wassalamu'alaikum 
