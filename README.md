# Claude Mini Monitor

Bookmarklet untuk menampilkan pemakaian Claude di halaman claude.ai tanpa memasang aplikasi atau browser lain.

## Status saat ini

- Panel mengambang: 5 jam dan mingguan.
- Bisa digeser, ditutup, dan menampilkan countdown reset.
- Pengambilan angka Free plan mengandalkan metadata limit asli yang dikirim bersama stream respons Claude.
- Pembaca memakai kait `fetch` dan cadangan `Response.body`, karena bookmarklet baru aktif setelah halaman Claude terbuka.
- Angka baru muncul setelah bookmarklet aktif dan Claude mengirim respons yang membawa data limit.
- Ini memakai format internal Claude yang tidak terdokumentasi dan dapat berubah sewaktu-waktu. Cadangan ini tetap bersifat best-effort; bookmarklet tidak bisa memasang script sedini ekstensi browser (`document_start`).

## Cara pakai di Chrome Android

1. Buka claude.ai dan login seperti biasa.
2. Buat bookmark baru di Chrome, beri nama **Claude Monitor**.
3. Edit alamat/URL bookmark dan isi dengan isi file [bookmarklet.txt](bookmarklet.txt).
4. Saat berada di claude.ai, buka bookmark **Claude Monitor**.
5. Kirim pesan baru ke Claude. Lihat status kecil di bagian bawah panel untuk mengetahui apakah permintaan/stream tertangkap dan apakah metadata limit ditemukan.

## Catatan penting

- Tidak perlu aplikasi tambahan, root, atau browser lain.
- Bookmarklet hanya aktif setelah ditekan dan hanya pada tab claude.ai yang sedang dibuka.
- Panel bukan ekstensi Chrome, sehingga tidak berjalan di latar belakang dan tidak bisa memperbarui data saat tab ditutup.
- Loader mengambil bundle JavaScript dari jsDelivr CDN. Jika kebijakan keamanan halaman memblokir pemuatan skrip eksternal, bookmarklet tidak akan berjalan.
- Jika status hanya menunjukkan **Pembaca siap** setelah kamu mengirim pesan, Chrome mungkin tidak memberikan akses ke stream yang sudah dibuat sebelum bookmarklet dipasang. Ini batas teknis bookmarklet yang berjalan terlambat, bukan angka yang boleh ditebak.
- Jangan pernah membagikan cookie, token, password, atau sesi Claude kepada siapa pun.
- Persentase dan reset hanya ditampilkan jika Claude mengirim data tersebut; data yang tidak tersedia tidak akan ditebak atau diisi nol.

## Sumber teknis

Bundle yang dijalankan bookmarklet ada di `src/monitor.js`; pembaca mandirinya ada di `src/stream-reader.js` dan diadaptasi dari proyek open-source [Claude Monitor](https://github.com/claude-monitor/claude-monitor-browser-extension), khususnya `extension/page/stream.js`. Kode sumber tersebut berlisensi MIT; pemberitahuan lisensinya disertakan pada [LICENSE-THIRD-PARTY](LICENSE-THIRD-PARTY).

Proyek ini independen dan tidak berafiliasi dengan Anthropic.
