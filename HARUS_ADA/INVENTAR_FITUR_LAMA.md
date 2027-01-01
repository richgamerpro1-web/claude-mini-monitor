# Inventaris Fitur Lama yang Wajib Dipertahankan

Audit sumber: `src/panel.js` dan `src/stream-reader.js`.

## Fitur panel lama yang teridentifikasi

| Fitur lama | Cara kerja pada versi lama | Status V2 |
|---|---|---|
| Panel Claude Usage | Panel mengambang di sisi layar | Dashboard baru terpisah sudah dibuat; belum menggantikan panel lama |
| Minimize / expand | Header tetap terlihat saat isi disembunyikan | Ada pada dashboard V2 |
| Compact mode | Menampilkan angka 5 jam, mingguan, estimasi dan bar mini | Ada versi ringkas; kesetaraan tampilan penuh belum diuji |
| Resize | Tombol perkecil/perbesar dan resize manual | Belum dipindahkan sepenuhnya ke V2 |
| Maximize / restore | Panel diperlebar, lalu dikembalikan | Belum dipindahkan ke V2 |
| Drag | Panel dipindah dengan pointer/touch | Ada di V2; penyimpanan posisi belum lengkap |
| Posisi & ukuran tersimpan | State posisi, ukuran, minimize, mode dan maximize disimpan lokal | Sebagian; posisi/ukuran V2 belum selesai |
| Kuota resmi 5 jam | Persentase dan countdown reset dari data resmi | Parser V2 ada; belum terbukti di akun Free |
| Kuota resmi 7 hari | Persentase dan countdown reset dari data resmi | Parser V2 ada; belum terbukti di akun Free |
| Estimasi percakapan 7 hari | Akumulasi teks pesan yang terlihat, dilabeli estimasi | Core V2 ada; adapter DOM dibuat tetapi belum diuji di Claude |
| Pengaturan threshold | Medium dan Danger dapat diatur | V2 punya ambang 50/80/90; tes core lulus |
| Auto Prompt saat Danger | Jika diaktifkan, versi lama dapat memasukkan prompt ke composer kosong dan menekan Kirim sekali | Belum dimigrasikan ke V2; fitur lama tetap ada di bundle lama |
| Simpan pengaturan | Pengaturan threshold/prompt tersimpan di localStorage | V2 menyimpan threshold; migrasi prompt belum ada |
| Bukti T0–T3 | Menampilkan permintaan, aktivitas, metadata quota dan akhir transport | V2 menampilkan bukti; definisi T3 diperbaiki berdasarkan status conversation, belum uji sesi |
| Log bukti | Log teknis, copy log dan hapus log | V2 ada salin log; hapus bukti belum lengkap |
| Status teknis | Menjelaskan request, stream miss, format miss dan read error | V2 punya event diagnostic; perlu mapping lengkap di UI |

## Aturan migrasi

1. Jangan menghapus atau mengganti `src/panel.js`, `src/stream-reader.js`, `src/monitor.js`, `bookmarklet.txt` atau userscript lama sebelum V2 lulus tes regresi.
2. Fitur yang belum dimigrasikan harus tetap tersedia dari versi lama; jangan menyebut V2 setara penuh.
3. Auto Prompt saat Danger harus tetap terpisah dari Auto Stop. Keduanya tidak boleh berjalan otomatis kecuali pengguna mengaktifkannya.
4. Jika kolom chat berisi draft pengguna, Auto Prompt wajib dilewati.
5. Auto Stop hanya boleh menghentikan antrean otomatis milik monitor yang benar-benar dikontrolnya. Jangan mengklaim dapat membatalkan balasan server Claude yang sedang berjalan tanpa uji tombol Stop resmi.
6. Sebelum rilis, tiap fitur di tabel harus ditandai PASS setelah diuji, bukan hanya setelah implementasi dibuat.
