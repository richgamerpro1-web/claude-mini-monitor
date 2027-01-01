# Status Pengembangan dan Pengujian

## Status awal

| Area | Implementasi lama | V2 |
|---|---|---|
| Kuota resmi 5 jam | Ada parser; hasil akun Free belum terverifikasi | Belum dibuat |
| Kuota resmi 7 hari | Ada parser; hasil akun Free belum terverifikasi | Belum dibuat |
| Reset timer | Ada | Belum diuji |
| Draft composer live | Belum ada | Belum dibuat |
| Estimasi pesan terkirim | Ada, DOM + karakter/4 | Belum diuji |
| Riwayat terlihat | Belum ada layar | Belum dibuat |
| Grafik | Belum ada | Belum dibuat |
| Ambang 50/80/90 | Baru dua ambang | Belum dibuat |
| Auto Stop | Belum ada; yang ada Auto Prompt | Belum dibuat |
| T3 status timeline | Belum benar untuk stream persisten | Belum dibuat |
| Bookmarklet | Best-effort, terlambat | Batasan harus ditampilkan |
| Uji unit terotomasi | Tidak ditemukan di repo utama | Belum dibuat |

## Gate sebelum uji akun

1. Buat parser menjadi modul yang dapat diuji terpisah.
2. Tambahkan fixture anonim untuk SSE, Connect, gzip, dan status conversation.
3. Jalankan tes unit tanpa akun Claude.
4. Pastikan semua kontrol panel memiliki aksi.
5. Baru lakukan uji integrasi akun Claude.
6. Cocokkan angka resmi dengan halaman Settings > Usage.

## Aturan pelaporan

- PASS: tes otomatis/manual dilakukan dan hasilnya sesuai.
- FAIL: tes dilakukan dan hasilnya tidak sesuai.
- BLOCKED: lingkungan/API/akun tidak memberikan syarat yang diperlukan.
- NOT RUN: belum pernah diuji.
- "Panel muncul" tidak berarti pembaca kuota lulus.
- "T0 terlihat" tidak berarti stream atau metadata kuota berhasil dibaca.
