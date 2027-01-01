# Audit Kode — Legacy dan Claude Mini Monitor V2

Tanggal audit: 1 Januari 2027
Repo: `richgamerpro1-web/claude-mini-monitor`

## Kesimpulan

**V2 sudah memiliki modul inti, bridge fetch/XHR, dashboard terpisah, dan 55 tes otomatis yang lulus. Namun V2 BELUM SIAP menjadi build produksi dan BELUM terbukti membaca kuota akun Claude Free pengguna.**

Folder ini harus dipakai sebagai daftar kerja, bukan klaim bahwa semua fitur selesai.

## A. Temuan pada versi lama

Ruang lingkup: `src/panel.js`, `src/stream-reader.js`, `src/monitor.js`, `bookmarklet.txt`.

| Fitur legacy | Kondisi versi lama |
|---|---|
| Kuota 5 jam dan 7 hari | Parser tersedia; pengguna melaporkan data kosong di akun Free |
| Draft composer | Tidak dibaca terpisah |
| Estimasi chat | Scan DOM dan `Math.ceil(chars / 4)`; hanya estimasi kasar |
| Riwayat | Penyimpanan localStorage, tetapi tidak ada layar riwayat penuh |
| Grafik | Belum ada |
| Ambang notifikasi | Dua tingkat: Medium dan Danger |
| Auto Prompt | Dapat mengirim satu prompt ketika Danger; bukan Auto Stop |
| Panel | Drag, minimize, compact, resize, maximize/restore, posisi/ukuran tersimpan |
| Bukti | T0/T1/T2/T3 dan log teknis |
| T3 StreamTimeline | EOF transport sebelumnya dianggap terlalu dekat dengan akhir balasan; tidak aman untuk stream persisten |

Inventaris fitur yang perlu dipertahankan ada di [INVENTAR_FITUR_LAMA.md](./INVENTAR_FITUR_LAMA.md).

## B. Implementasi V2 saat ini

| Area | Implementasi | Status bukti |
|---|---|---|
| Kuota REST | Normalizer 5h/7d, reset, data kosong/parsial | Lulus tes payload; Free account belum diverifikasi |
| Classic completion SSE | Parser `message_limit` | Lulus tes parser/bridge tiruan |
| StreamTimeline Connect | Decoder protobuf yang mencari label 5h/7d dan tipe nilai, tidak mengunci nomor field | Lulus tes fixture; format internal Claude tetap dapat berubah |
| StreamTimeline base64 SSE | Decode frame Connect dari tiap event data | Lulus tes bridge tiruan |
| fetch hook | Membaca clone response untuk endpoint relevan | Lulus tes tiruan |
| XHR hook | Mendukung completion SSE dan timeline event stream | Lulus tes tiruan |
| Estimator | Draft dan teks transcript dipisah; update panjang pesan tidak menggandakan seluruh isi | Core lulus tes; selector DOM Claude belum diuji pada perangkat pengguna |
| Riwayat | Snapshot resmi dan estimasi disimpan terpisah secara lokal | Core lulus tes |
| Grafik | Seri 5h, 7d, dan estimasi dipisah | UI dibuat; belum diuji visual di Android |
| Notifikasi | Ambang resmi 50/80/90; UI meminta izin browser | Core lulus tes; notifikasi Android/Chrome belum diuji langsung |
| Auto Stop | Controller core untuk antrean milik monitor | Belum ada antrean prompt V2 yang diintegrasikan ke UI; fitur belum aktif |
| Diagnostik | T0, T1, T2; T3 completion klasik; transport-end terpisah | Bridge tiruan lulus; integrasi akun belum diverifikasi |
| Panel | Drag, resize, maximize, minimize, compact, hide/reopen, state posisi/ukuran | UI dibuat; belum ada tes DOM/browser otomatis |
| Fitur legacy Auto Prompt | Belum dipindahkan ke V2 | Belum |
| Semua fitur lama setara | Beberapa fungsi seperti pengaturan Auto Prompt dan kontrol panel lama masih belum parity | Belum |

## C. Keterbatasan pemasangan bookmarklet

Bookmarklet dijalankan setelah halaman Claude sudah aktif. V2 meng-hook `fetch` dan `XMLHttpRequest` ketika bookmarklet dijalankan, sehingga dapat memantau permintaan baru yang melewati hook tersebut.

Namun:
- Bookmarklet tidak bisa menjadi `document_start`.
- Request/stream yang dibuat sebelum bookmarklet dipasang tidak bisa diputar ulang oleh monitor.
- Jika Claude memakai referensi fetch yang sudah disimpan sebelum pemasangan, hook mungkin tidak melihat request tersebut.
- Karena itu mode V2 melalui bookmarklet adalah **best-effort/late attach**, bukan jaminan tangkap semua stream.

Untuk tangkapan sejak halaman pertama dimuat dibutuhkan mekanisme pemasangan lebih awal seperti extension/userscript document_start. User saat ini mengutamakan bookmarklet, jadi versi bookmarklet harus menampilkan batasan ini secara terbuka.

## D. Aturan T3 yang benar

- T0: request PerformAction terdeteksi.
- T1: byte/chunk stream pertama teramati.
- T2: payload kuota resmi berhasil dinormalisasi.
- T3: hanya dicatat ketika classic completion stream benar-benar berakhir.
- StreamTimeline Connect trailer/EOF hanya dicatat sebagai `transport-end`; itu bukan bukti balasan selesai.
- Jangan membuat status conversation busy/idle dari nomor protobuf yang belum diverifikasi.

## E. Tes otomatis terbaru

Run GitHub Actions:
https://github.com/richgamerpro1-web/claude-mini-monitor/actions/runs/53132821820

Hasil:
- Node syntax checks untuk `src/v2/bridge.js`, `src/v2/dashboard.js`, dan `src/v2/loader.js` berhasil.
- **55 tes lulus, 0 gagal, 0 dilewati.**
- Termasuk normalisasi kuota, parser SSE/Connect/protobuf, estimator, history, thresholds, bridge fetch, completion XHR, dan XHR base64 StreamTimeline.

Tes-tes ini memakai fixtures/simulasi. Ini **tidak membuktikan** browser Android pengguna menerima metadata kuota aktual dari server Claude.

## F. Referensi open-source

1. `kr7shnasomani/claude-token-counter`
   - Pola page-world bridge `document_start`, SSE `message_limit`, Connect/StreamTimeline, dan tes parser/DOM.
   - https://github.com/kr7shnasomani/claude-token-counter

2. `claude-monitor/claude-monitor-browser-extension`
   - Pola pemantauan stream page-world, riwayat lokal, dan notifikasi.
   - Catatan penting dari kode StreamTimeline: protobuf dicari berdasarkan label window dan tipe wire, bukan mengandalkan nomor field tetap.
   - https://github.com/claude-monitor/claude-monitor-browser-extension

Referensi digunakan sebagai pola desain dan pengujian. Transport internal Claude bukan API publik yang dijamin stabil.
