# Audit Kode Saat Ini — Claude Mini Monitor

Tanggal audit: 1 Januari 2027
Ruang lingkup: branch `main`, file `src/panel.js`, `src/stream-reader.js`, `src/monitor.js`, dan `bookmarklet.txt`.

## Kesimpulan

**Status: BELUM SIAP DINYATAKAN BERHASIL.** Panel lama memang dapat dibuat, tetapi beberapa persyaratan di `HARUS_ADA/README.md` belum diimplementasikan atau belum terbukti lewat pengujian. Jangan memakai kata "berhasil" hanya karena panel muncul.

## Temuan berdasarkan kode yang ada

| Fitur | Keadaan kode sekarang | Status |
|---|---|---|
| Kuota asli 5 jam | Ada pembaca endpoint `/usage` dan metadata stream | BELUM TERBUKTI di akun Free |
| Kuota asli 7 hari | Ada parser untuk key `7d` / weekly | BELUM TERBUKTI di akun Free |
| Waktu reset | Disimpan dari timestamp sumber | BELUM diuji untuk semua format |
| Estimasi pesan yang sudah tampil | DOM discan tiap 1,5 detik; ukuran teks dibagi 4 | ADA, tetapi perkiraan kasar dan selector DOM rapuh |
| Teks yang sedang diketik | Composer tidak dibaca sebagai draft terpisah | BELUM ADA |
| Riwayat penggunaan | Data estimasi ditulis ke localStorage | PENYIMPANAN ADA, layar riwayat belum ada |
| Grafik penggunaan | Tidak ditemukan komponen grafik pada panel | BELUM ADA |
| Notifikasi 50/80/90 | Saat ini hanya ambang Medium dan Danger | BELUM LENGKAP |
| Auto Stop | Kode sekarang menjalankan Auto Prompt satu kali saat Danger | TIDAK SAMA DENGAN AUTO STOP |
| Diagnostik | Bukti T0–T3 dan log ada | ADA, tetapi makna T3 untuk stream persisten belum benar |
| Pengaturan panel | Buka/tutup, ukuran, posisi, mode ringkas, ambang, prompt | SEBAGIAN ADA |
| Pulihkan fitur lama | Ada beberapa fitur panel lama | BELUM ADA inventaris fitur dan regression test lengkap |

## Bug/risiko teknis yang harus dibereskan

### 1. Bookmarklet mulai terlalu terlambat untuk menjamin kuota asli

Bookmarklet dijalankan setelah halaman Claude aktif. Kode saat ini mencoba membungkus `window.fetch`, `Response.prototype.body`, dan XHR sebagai fallback. Namun, jika koneksi `StreamTimeline` sudah dibuat dan body-nya sudah dibaca sebelum bookmarklet dipasang, monitor tidak dapat membaca ulang stream yang sedang berjalan.

Karena kuota Free dapat ikut pada balasan stream, pemasangan terlambat dapat membuat T0 (PerformAction) terlihat tetapi tidak ada chunk/frame timeline yang dapat dibaca. Inilah penjelasan teknis yang paling sesuai dengan bukti T0/T1 yang sebelumnya dikirim pengguna; tetap perlu tes baru untuk memastikan pada build terbaru.

**Konsekuensi:** mode bookmarklet boleh menjadi best-effort, tetapi tidak boleh dijanjikan setara dengan pemasangan `document_start`. Untuk pembacaan yang dapat diuji konsisten, dibutuhkan bridge page-world yang terpasang sebelum skrip Claude berjalan. Jika tetap bookmarklet saja, status data harus menyatakan keterbatasan ini secara terbuka.

### 2. T3 tidak boleh berarti koneksi timeline ditutup

`StreamTimeline` dapat berupa stream persisten. Selesainya satu balasan tidak harus menutup koneksi. Kode sekarang mencatat T3 timeline saat reader mendapat EOF. Ini bukan indikator akhir balasan yang andal.

V2 harus membaca event status Conversation dari frame timeline dan mengenali perubahan status berjalan menjadi selesai/idle untuk percakapan yang sama. EOF hanya berarti transport stream berakhir atau terputus.

### 3. Estimator tidak memantau draft composer

`scanEstimatedUsage()` hanya mencari node pesan yang sudah menjadi bagian transcript. Ia tidak mempunyai jalur terpisah untuk teks di editor chat saat pengguna masih mengetik. V2 harus menampilkan:
- Draft saat ini: perkiraan sementara, tidak masuk riwayat.
- Pesan terkirim: estimasi ditambahkan sekali ke riwayat.
- Respons Claude: estimasi diperbarui selama teks muncul, tanpa menghitung ulang karakter lama.

### 4. Estimator sekarang bukan penghitung token resmi

Kode menggunakan `Math.ceil(chars / 4)`. Ini hanya aturan perkiraan karakter-ke-token, bukan tokenizer Claude dan bukan angka penggunaan kuota resmi. UI wajib menyebutnya "perkiraan token", menampilkan jumlah karakter/pesan pendukung, dan tidak menggunakannya untuk menyatakan sisa kuota Claude.

### 5. Auto Prompt bukan Auto Stop

Kode sekarang memasukkan prompt ke editor dan menekan tombol Kirim setelah ambang Danger. Itu bukan penghentian. V2 harus memisahkan:
- Alert: hanya memberi peringatan.
- Auto Stop: menghentikan antrean/pengiriman otomatis yang dibuat monitor.
- Stop generation saat ini: hanya boleh diaktifkan bila tombol Stop Claude benar-benar terdeteksi dan tindakan tersebut dijelaskan serta dikonfirmasi oleh pengaturan pengguna.
- Prompt lanjutan otomatis: fitur terpisah dan nonaktif secara default.

Jangan pernah mengatakan monitor menghentikan proses yang sedang berjalan jika ia hanya mencegah prompt berikutnya.

## Implementasi V2 yang mulai dibuat

Modul baru sudah diletakkan di `src/v2/` agar tidak mengubah bundle lama:
- `usage-normalizer.js`: data resmi REST dan message_limit.
- `stream-parser.js`: SSE, Connect framing, protobuf quota dan conversation status.
- `estimator.js`: draft sementara dan estimasi pesan terkirim/respons.
- `history-store.js`: riwayat lokal agregat.
- `thresholds.js`: ambang 50/80/90 dan Auto Stop untuk antrean monitor saja.

Tes otomatis ada di `tests/v2/` dan dijalankan oleh GitHub Actions. Modul ini belum disambungkan ke UI, bridge, atau bookmarklet lama. Jangan gunakan sebagai build harian sampai integrasi dan regresi selesai.

## Referensi open-source yang diperiksa

1. `kr7shnasomani/claude-token-counter`
   - `src/injected/bridge.js`: page-world bridge, fetch, SSE `message_limit`, Connect/StreamTimeline, status percakapan, dan handshake.
   - `manifest.json`: bridge dipasang di `document_start`.
   - `test/usage-parsing.test.js`, `test/wrong-data.test.js`, `test/dom-streaming.test.js`: pola pengujian data kosong, data salah akun/kedaluwarsa, dan stream DOM.
   - URL: https://github.com/kr7shnasomani/claude-token-counter

2. `claude-monitor/claude-monitor-browser-extension`
   - `extension/background.js`: penyimpanan snapshot, sampling riwayat, refresh, notifikasi, dan status.
   - `extension/page/stream.js`: pembaca stream di page world.
   - URL: https://github.com/claude-monitor/claude-monitor-browser-extension

Referensi digunakan untuk pola arsitektur dan pengujian, bukan untuk menganggap struktur internal Claude sebagai API publik yang dijamin stabil.
