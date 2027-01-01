# Pemetaan Fitur Mobile V3

Status unit-test dan status integrasi perangkat sengaja dipisahkan. Ada di kode tidak sama dengan lulus di Android.

| Fitur wajib | Implementasi Mobile V3 | Status kode |
|---|---|---|
| Panel Claude Usage | Panel floating cmu-mobile-v3-panel | Dibuat |
| Bar kuota resmi 5 jam | Endpoint /usage dan event message_limit; persentase server | Dibuat |
| Bar kuota resmi 7 hari | seven_day / 7d bila dikirim server | Dibuat; bergantung metadata yang tersedia |
| Data kuota lintas chat | localStorage per organization ID, tidak per conversation | Dibuat |
| Countdown reset 5h/7d | Countdown dari reset timestamp server | Dibuat |
| Estimasi 5h/7d/total | Visible DOM messages, chars/4 | Dibuat; selalu berlabel estimasi |
| Estimasi draft | Composer input terpisah, tidak masuk history | Dibuat |
| Pemantauan classic SSE | message_limit + completion EOF | Dibuat |
| Pemantauan StreamTimeline | Connect/protobuf dan base64 SSE | Dibuat; schema internal dapat berubah |
| Riwayat | Snapshot kuota dan estimate lokal | Dibuat |
| Grafik | Seri official 5h/7d dan estimate terpisah | Dibuat |
| Threshold Medium/Danger/Critical | Default 50/80/90, dapat diubah | Dibuat |
| Notifikasi | Browser notification opt-in | Dibuat |
| Auto Prompt saat Danger | Satu kali, nonaktif default, composer harus kosong | Dibuat; selector perlu uji perangkat |
| Auto Stop | Mencegah prompt otomatis monitor saat threshold tercapai | Parsial: tidak dapat membatalkan generation server yang sedang berjalan |
| T0/T1/T2/T3 | Request, stream, official usage, completed status | Dibuat; StreamTimeline T3 hanya dari status enum terpetakan |
| Log/copy/clear evidence | Panel Bukti | Dibuat |
| Export JSON | Snapshot, history, estimates | Dibuat |
| Hapus riwayat | Hapus history dan estimates tanpa mengubah current quota | Dibuat |
| Minimize/reopen | Tombol minimize dan FAB reopen | Dibuat |
| Compact mode | Tombol mode ringkas | Dibuat |
| Resize manual | Native CSS resize + saved dimensions | Dibuat |
| Maximize/restore | Tombol maximize | Dibuat |
| Drag | Pointer drag pada header | Dibuat |
| Simpan posisi/ukuran | localStorage | Dibuat |
| Notifikasi bila data kosong | Diagnostik REST kosong/error dan nilai em dash | Dibuat |
| Bookmarklet GitHub | bookmarklet-mobile-v3.txt memuat core + monitor dari CDN/raw GitHub | Dibuat |

## Belum boleh dinyatakan lulus

- Validasi angka V3 terhadap Settings > Usage pada akun Free yang sebenarnya.
- Keberhasilan menangkap message_limit pada build Claude yang sedang dipakai pengguna.
- StreamTimeline yang sudah terbuka sebelum bookmarklet dijalankan; bookmarklet adalah late attach.
- Semua selector composer, tombol kirim, dan transcript di Chrome Android.
- Notifikasi Android, ukuran panel, drag, compact, maximize dan reopen di beberapa ukuran layar.
- Auto Prompt benar-benar bekerja pada composer aktif dan tidak mengganggu draft.
- Auto Stop hanya memblokir automasi monitor; tidak mengendalikan generation Claude yang sudah dikirim.