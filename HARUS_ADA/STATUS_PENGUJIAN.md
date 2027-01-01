# Status Pengembangan dan Pengujian

Tanggal pembaruan: 1 Januari 2027

## Implementasi V2

| Modul | File | Keterangan |
|---|---|---|
| Normalisasi kuota resmi | `src/v2/usage-normalizer.js` | REST + message_limit, 5h/7d, reset, nilai kosong/parsial |
| Parser stream | `src/v2/stream-parser.js` | SSE, Connect frame, protobuf StreamTimeline, status conversation |
| Estimator | `src/v2/estimator.js` | Draft sementara dipisah dari pesan yang terkirim; estimasi karakter/4 |
| Riwayat lokal | `src/v2/history-store.js` | Snapshot resmi terpisah dari estimasi, retensi 7 hari |
| Ambang/Auto Stop | `src/v2/thresholds.js` | 50/80/90, hanya data resmi memicu; Auto Stop hanya antrean monitor |
| CI | `.github/workflows/v2-tests.yml` | Menjalankan `npm test` setiap push/PR |

## Hasil tes yang diketahui

- Normalisasi kuota: 11 tes lulus di GitHub Actions.
- Estimator: 9 tes lulus di GitHub Actions.
- Parser SSE/Connect/Timeline: beberapa tes awal mengungkap fixture SSE yang malformed; fixture sudah diperbaiki. Run gabungan terbaru masih perlu dipastikan.
- History: tes awal menunjukkan seluruh pengujian history berhasil, tetapi run gabungan ikut gagal akibat tes parser.
- Threshold: tes awal menemukan duplikasi ambang dengan persentase sama; implementasi sudah diperbaiki untuk menghapus ambang duplikat.
- Status final seluruh suite: **MENUNGGU HASIL CI TERBARU**.

Lihat [GitHub Actions](https://github.com/richgamerpro1-web/claude-mini-monitor/actions) untuk run yang paling baru. Jangan menganggap satu suite lulus sebagai bukti semua fitur dashboard lulus.

## Belum diimplementasikan / belum terverifikasi

| Area | Status |
|---|---|
| UI dashboard V2 yang menggabungkan semua modul | BELUM |
| Membaca teks composer langsung pada halaman Claude | BELUM DIINTEGRASIKAN |
| Grafik dan layar riwayat | BELUM |
| Notifikasi browser/Android | BELUM |
| Adapter Auto Stop pada antrean otomatis milik monitor | BELUM |
| Integrasi event stream ke modul parser V2 | BELUM |
| Pemasangan bridge sejak document_start | BELUM |
| Integrasi build bookmarklet baru | BELUM |
| Regression test semua fitur lama | BELUM |
| Uji integrasi sesi Claude Free pengguna | WAJIB DILAKUKAN PENGGUNA |

## Gate sebelum uji akun

1. Semua unit tests hijau pada satu commit terbaru.
2. Parser kuota, SSE, Connect dan status conversation punya fixture yang teruji.
3. Hubungkan modul V2 dengan bridge early-injection yang benar.
4. Hubungkan estimator ke composer dan transcript DOM dengan observer yang teruji.
5. Integrasikan history, grafik, notifikasi, dan pengaturan ke UI.
6. Jalankan tes regresi untuk fitur panel lama.
7. Baru buat build pemasangan khusus untuk uji akun.
8. Cocokkan hasil 5h dan 7d dengan halaman Claude Settings > Usage pada waktu yang sama.

## Aturan pelaporan

- PASS: tes otomatis/manual benar-benar dilakukan dan hasilnya sesuai.
- FAIL: tes dilakukan dan hasilnya tidak sesuai.
- BLOCKED: lingkungan/API/akun tidak memberi syarat yang diperlukan.
- NOT RUN: belum pernah diuji.
- "Panel muncul" tidak berarti pembaca kuota lulus.
- "T0 terlihat" tidak berarti stream atau metadata kuota berhasil dibaca.
- Unit test mock tidak membuktikan akun Claude Free mengirim metadata pada sesi nyata.
