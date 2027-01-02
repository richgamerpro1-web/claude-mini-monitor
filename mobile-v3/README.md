# Claude Mini Monitor Mobile V3

Program baru untuk Chrome Android melalui bookmarklet yang memuat dua modul V3 dari repository GitHub. V3 tidak mengimpor `src/v2` atau bundle legacy. File lama dipertahankan.

## Mulai

Bookmarklet yang dipakai:
`bookmarklet-mobile-v3.txt`

Folder source:
`mobile-v3/`

Setelah membuat bookmark dari satu baris di file bookmarklet, buka `claude.ai` dan tap bookmark tersebut. Bila tab masih memiliki panel V2/legacy dari injeksi sebelumnya, refresh tab terlebih dahulu supaya patch fetch dan timer lama hilang. Setelah refresh, jalankan bookmarklet V3 lagi.

## Sumber kuota resmi

1. `GET /api/organizations/{orgId}/usage` dipakai jika mengirim `five_hour` dan/atau `seven_day`.
2. Event `message_limit` dibaca dari classic completion SSE.
3. Pada layout StreamTimeline, frame Connect/protobuf atau base64 SSE dibaca untuk event `message_limit` dan status percakapan.
4. Snapshot disimpan di localStorage berdasarkan ID organisasi, bukan berdasarkan ID chat. Angka terakhir tetap terlihat saat pindah ke chat baru.
5. Utilization 0.21 dari message_limit menjadi 21%; persentase tidak ditambah dari perkiraan prompt.
6. Window yang reset atau data yang tidak valid dikosongkan. Data tidak tersedia ditampilkan sebagai —.

**Keterbatasan akun Free:** endpoint REST `/usage` dapat mengembalikan window kosong. Jika itu terjadi, V3 menunggu event resmi `message_limit` setelah balasan. Event itu mungkin hanya menyediakan window 5 jam. Bila 7 hari tidak dikirim Claude, kartu 7 hari tetap —. Jangan mengisi angka mingguan dari asumsi.

## Estimasi

- Menghitung teks pesan user dan assistant yang berhasil terlihat setelah balasan selesai.
- Menyajikan estimasi rolling 5 jam, 7 hari, dan total tersimpan.
- Memisahkan draft composer; draft tidak ditambahkan ke riwayat pesan.
- Rasio karakter/4 hanyalah perkiraan sederhana. Ini bukan tokenizer Claude dan bukan angka token resmi.
- Estimasi teks tidak dipakai untuk menambah atau mengarang persentase kuota 5 jam/7 hari. Persentase pada bar hanya berasal dari Claude.
- Render video, pemakaian tool, dan konteks tersembunyi dapat memakai token yang tidak tersedia di DOM. Tanpa angka pemakaian resmi dari Claude, browser tidak dapat memberi estimasi biaya video yang presisi; aktivitas/status render saja bukan token.

## Fitur UI

- Ringkasan: bar kuota resmi 5 jam dan 7 hari, countdown reset, sumber dan usia data, refresh, tautan Settings Usage.
- Grafik: snapshot server dan estimasi terpisah.
- Riwayat: snapshot resmi dan data estimasi.
- Pengaturan: ambang Medium/Danger/Critical (default 50/80/90), notifikasi, Auto Prompt, Auto Stop.
- Bukti: T0 request, T1 stream, T2 kuota resmi, T3 completion/status selesai; log copy/clear.
- Panel: minimize, compact, maximize/restore, resize manual, ukuran dan posisi disimpan, drag, close dan tombol buka kembali.
- Export JSON dan hapus riwayat lokal.
- Semua penyimpanan bersifat lokal di origin claude.ai.

## Auto Prompt dan Auto Stop

- Nonaktif secara default.
- Auto Prompt hanya mencoba mengirim sekali setelah ambang Danger/Critical resmi dan bila composer kosong. Bila composer berisi draft, pengiriman dilewati.
- Auto Stop hanya membatalkan/memblokir prompt otomatis yang dikendalikan monitor. Ini tidak membatalkan balasan yang sudah berjalan di server Claude.
- Selector composer/tombol kirim dapat berubah. Karena itu fitur otomatis tetap perlu uji Android langsung sebelum diandalkan.

## Keterbatasan bookmarklet

Bookmarklet baru dapat memasang hook setelah halaman sudah berjalan. Ia tidak setara dengan extension `document_start`. Jika Claude sudah membuat koneksi StreamTimeline persisten sebelum bookmarklet dipasang, hook mungkin tidak melihat stream yang sudah terbuka. Reload tab menghapus semua injeksi bookmarklet, jadi pengguna perlu menjalankan bookmarklet lagi setelah reload.

Untuk penangkapan paling andal pada layout tersebut, diperlukan extension yang dapat menjalankan bridge pada `document_start`. Itu berbeda dari target bookmarklet Chrome Android.

## Pengujian

Jalankan:

```sh
node --check mobile-v3/core.js
node --check mobile-v3/monitor.js
node --test mobile-v3/tests/*.test.js
npm install --no-save --package-lock=false playwright
npx playwright install --with-deps chromium
node mobile-v3/tests/browser-smoke.mjs
```

GitHub Actions workflow: `.github/workflows/mobile-v3.yml`.

Tes unit memverifikasi normalisasi, payload protobuf, Connect frame, penyimpanan rolling, threshold, dan estimasi. Browser smoke test menjalankan panel pada viewport 390×844, memalsukan endpoint Free yang kosong dan event SSE resmi, lalu mengecek penyimpanan lintas chat, tab, dan kontrol panel. Keduanya tetap bukan bukti integrasi live pada akun Claude pengguna atau Chrome Android fisik. Uji perangkat nyata tetap wajib.

## Referensi penelitian

- `kr7shnasomani/claude-token-counter`: bridge page-world, SSE message_limit, StreamTimeline protobuf, organisasi dan tree chat.
- `aggarwalpuneet1011/Claude-Token-Tracker`: pembacaan endpoint usage dan pembaruan berkala.
- Dokumentasi resmi Claude Help Center: limit sesi dan faktor yang memengaruhi penggunaan.

Lihat `THIRD_PARTY_NOTICES.md` untuk atribusi dan lisensi.
