# Status Pengembangan dan Pengujian

Tanggal pembaruan: 1 Januari 2027

## Implementasi V2

| Modul | File | Kondisi |
|---|---|---|
| Normalisasi kuota | src/v2/usage-normalizer.js | REST dan message_limit; 5h/7d; reset; data parsial/kosong |
| Parser stream | src/v2/stream-parser.js | SSE, Connect framing, protobuf schema-agnostic |
| Bridge jaringan | src/v2/bridge.js | fetch + XHR; completion SSE; StreamTimeline Connect/base64 SSE |
| Estimator | src/v2/estimator.js | Draft terpisah; teks user/assistant; rolling 5h/7d; label estimasi |
| Riwayat | src/v2/history-store.js | Snapshot resmi/estimasi terpisah; retensi lokal |
| Ambang | src/v2/thresholds.js | 50/80/90; hanya kuota resmi memicu notifikasi |
| Dashboard | src/v2/dashboard.js | Summary, grafik, riwayat, pengaturan, bukti; drag/resize/maximize/minimize |
| Loader | src/v2/loader.js | Memuat modul V2 berurutan; dashboard sebelum bridge |
| Bookmarklet | bookmarklet-v2.txt | Eksperimental, terpisah dari bookmarklet legacy |
| CI | .github/workflows/v2-tests.yml | Syntax checks dan tes Node setiap push/PR |

## Hasil pengujian otomatis

PASS · 55/55

Run GitHub Actions:
https://github.com/richgamerpro1-web/claude-mini-monitor/actions/runs/53133001897

- 55 tes lulus.
- 0 tes gagal.
- 0 tes dilewati.
- Node syntax check untuk bridge, dashboard, dan loader berhasil.

Komposisi tes:
- Normalisasi kuota: 11.
- Estimator: 9.
- Parser SSE/Connect/protobuf: 11.
- History store: 8.
- Threshold dan Auto Stop core: 9.
- Bridge: 7, meliputi fetch, completion SSE, timeline Connect, XHR completion, dan XHR base64 timeline.

Makna PASS: modul lulus terhadap fixtures dan simulasi yang dibuat. Ini belum membuktikan data aktual akun Claude Free diterima dari server atau UI bekerja sempurna pada Android Chrome.

## Status fitur yang belum lulus integrasi nyata

| Fitur | Status saat ini |
|---|---|
| Kuota resmi 5 jam di akun Claude Free | BELUM DIUJI PADA AKUN |
| Kuota resmi 7 hari di akun Claude Free | BELUM DIUJI PADA AKUN |
| Cocok dengan Settings > Usage Claude | BELUM DIVERIFIKASI |
| Draft composer di DOM Claude | Implementasi ada; selector perlu tes perangkat |
| Estimasi transcript DOM Claude | Implementasi ada; selector/branch React perlu tes perangkat |
| Grafik/riwayat pada Android | UI ada; belum tes visual langsung |
| Notifikasi Android Chrome | UI dan permission handler ada; belum tes langsung |
| Auto Stop | BELUM AKTIF — antrean prompt milik monitor belum dibuat/diintegrasikan |
| Auto Prompt legacy | BELUM DIMIGRASIKAN |
| Semua fitur lama setara | BELUM — beberapa kontrol panel dan pengaturan lama masih perlu parity test |
| StreamTimeline T3 per balasan | TIDAK DITENTUKAN dari EOF; hanya transport-end |
| Mode document_start | TIDAK TERSEDIA MELALUI BOOKMARKLET |

## Batas pemasangan bookmarklet

Bookmarklet V2 berjalan setelah Claude selesai memuat halaman. Ia dapat menangkap request baru yang melewati hook setelah pemasangan, tetapi tidak bisa membaca ulang stream yang telah dibuat atau dikonsumsi sebelum hook aktif. Karena itu, kuota Free bisa tetap kosong jika sumber metadata tidak melewati hook yang terpasang.

Untuk jaminan pemasangan sebelum skrip Claude, diperlukan mekanisme document_start. Karena versi yang diminta adalah bookmarklet, V2 diberi label best-effort/late attach dan tidak menjanjikan tangkapan penuh.

## Gate sebelum dipakai sebagai monitor utama

1. Tes manual pada Android Chrome setelah menjalankan bookmarklet V2.
2. Kirim satu chat baru setelah panel V2 muncul.
3. Buka tab Bukti; pastikan T0 dan T1 benar-benar muncul.
4. Cocokkan T2 dan nilai 5h/7d dengan Claude Settings > Usage pada saat yang sama.
5. Jangan menganggap T2 lulus kalau hanya usage-api kosong atau event parser tiruan.
6. Pastikan teks draft berubah saat sedang diketik dan tidak masuk riwayat sebelum dikirim.
7. Pastikan pesan baru dan respons hanya dihitung sekali.
8. Uji chart, riwayat, notifikasi, hide/reopen, drag/resize/maximize pada Android.
9. Selesaikan Auto Stop dan parity fitur lama sebelum migrasi penuh.
10. Jangan mengganti bookmarklet.txt legacy sebelum seluruh gate di atas lulus.

## Aturan pelaporan

- PASS: tes benar-benar dilakukan dan hasilnya sesuai.
- FAIL: tes dilakukan dan hasilnya tidak sesuai.
- BLOCKED: API/browser/akun tidak menyediakan syarat.
- NOT RUN: belum dilakukan.
- "Panel muncul" bukan bukti kuota terbaca.
- "T0 terlihat" bukan bukti metadata kuota didapat.
- Estimasi token tidak pernah dipakai untuk mengarang persentase kuota.


## Perbaikan pemasangan 1 Januari 2027

- Ditemukan variabel `ORIGIN` belum didefinisikan di dashboard saat memvalidasi pesan bridge; sudah diperbaiki pada commit `2d995f06e128f473115800156ef3e12c72d76fd0`.
- Loader eksternal yang menyuntikkan beberapa tag script diganti untuk jalur bookmarklet menjadi bundle mandiri di `bookmarklet-v2.txt`. Tujuannya menghindari ketergantungan pada injeksi script eksternal dari CDN.
- Bookmarklet bundle berisi tujuh modul V2 dan diuji parse/syntax melalui V8: PASS.
- GitHub Actions run `53134224304`: SUCCESS untuk commit `6cdc18bb78a735da873241cc8aa458e10fff6155`.
- Uji pada browser Android milik pengguna belum dilakukan ulang. Jangan klaim panel atau kuota sudah berhasil sampai tes perangkat selesai.

## Implementasi baru Mobile V3 — 1 Januari 2027

V3 dibuat sebagai program baru di mobile-v3/, terpisah dari V2 dan legacy. Bookmarklet utamanya: bookmarklet-mobile-v3.txt.

- Pemetaan fitur: [mobile-v3/FEATURE_MAP.md](../mobile-v3/FEATURE_MAP.md)
- Cara instalasi dan batasan sumber kuota: [mobile-v3/README.md](../mobile-v3/README.md)
- Rencana acceptance test Android: [mobile-v3/TEST_PLAN.md](../mobile-v3/TEST_PLAN.md)
- Status CI dan smoke test: [mobile-v3/STATUS.md](../mobile-v3/STATUS.md)

Hasil otomatis terbaru:
- 30 tes core lulus, 0 gagal.
- Syntax check core, monitor, dan launcher lulus.
- Browser smoke headless Chromium viewport 390×844 lulus dengan menjalankan file bookmarklet GitHub yang sebenarnya beserta launcher → core → dashboard.
- Skenario menguji REST Free kosong, SSE message_limit 21%/37%, T0/T1/T2/T3, penyimpanan lintas chat, semua tab, tombol panel, dan memastikan overlay launcher tidak menutupi kontrol.
- Run terbaru: https://github.com/richgamerpro1-web/claude-mini-monitor/actions/runs/53137927750
- Commit yang diuji: 32cd2776d7efc4430b70fcca64323752f64e8ff2

Belum lulus / belum dijalankan pada perangkat:
- Belum diverifikasi pada Android Chrome fisik dan akun Claude Free pengguna.
- Belum dibandingkan langsung dengan Settings > Usage live.
- Weekly 7 hari pada akun Free hanya tampil bila Claude benar-benar mengirim window 7d; selain itu tetap —.
- Auto Stop hanya menghentikan prompt otomatis milik monitor, bukan membatalkan generation Claude yang sudah berjalan.
- Bookmarklet tetap late attach; stream persisten yang sudah dibuka sebelum bookmarklet dijalankan tidak dijamin tertangkap.

Jangan menandai fitur V3 sebagai bebas crash pada Android hanya berdasarkan tes otomatis. Gunakan acceptance gates mobile-v3/TEST_PLAN.md.
