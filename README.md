# Claude Mini Monitor

Bookmarklet untuk menampilkan pemakaian Claude di halaman claude.ai tanpa memasang aplikasi atau browser lain.

## Status saat ini

- Panel mengambang: 5 jam dan mingguan.
- Bisa digeser, ditutup, dan menampilkan countdown reset.
- Pengambilan angka Free plan mengandalkan metadata limit asli yang dikirim bersama stream respons Claude.
- Pembaca mencoba kait `fetch`, cadangan `Response.body`, serta `XMLHttpRequest`, karena bookmarklet baru aktif setelah halaman Claude terbuka. Pemeriksaan Resource Timing hanya menunjukkan endpoint yang dipanggil, bukan isi respons.
- Untuk akun Free, angka pertama tetap baru tersedia setelah Claude mengirim respons yang membawa data limit; endpoint penggunaan Free tidak menyediakan angka tersebut.\n- Setelah angka pertama berhasil diterima, monitor menyimpan pembacaan terakhir secara lokal di browser. Saat halaman dibuka lagi, angka tersimpan langsung ditampilkan dengan label **Data terakhir** / **Tersimpan** dan countdown reset; ini bukan pembacaan live baru.\n- Cache lokal diperbarui setiap kali metadata limit baru diterima. Jangan anggap angka tersimpan masih mutakhir jika sudah melewati waktu reset.
- Ini memakai format internal Claude yang tidak terdokumentasi dan dapat berubah sewaktu-waktu. Cadangan ini tetap bersifat best-effort; bookmarklet tidak bisa memasang script sedini ekstensi browser (`document_start`).

## Cara pakai di Chrome Android

1. Buka claude.ai dan login seperti biasa.
2. Buat bookmark baru di Chrome, beri nama **Claude Monitor**.
3. Edit alamat/URL bookmark dan isi dengan isi file [bookmarklet.txt](bookmarklet.txt).
4. Saat berada di claude.ai, buka bookmark **Claude Monitor**.
5. Jika panel versi lama masih terbuka, tutup dengan × lalu refresh tab Claude. Jalankan bookmarklet terbaru lagi.\n7. Kirim pesan baru ke Claude untuk pembacaan pertama. Pembacaan berikutnya akan tersimpan dan muncul otomatis saat halaman dibuka lagi. Baca status kecil di bawah panel. `Siap · fetch OK · body OK · XHR OK` berarti hook terpasang, belum berarti limit tertangkap. Status endpoint/stream membantu membedakan jalur yang aktif.

## Catatan penting

- Tidak perlu aplikasi tambahan, root, atau browser lain.
- Bookmarklet hanya aktif setelah ditekan dan hanya pada tab claude.ai yang sedang dibuka.
- Panel bukan ekstensi Chrome, sehingga tidak berjalan di latar belakang dan tidak bisa memperbarui data saat tab ditutup.
- Loader mengambil bundle JavaScript dari jsDelivr CDN. Jika kebijakan keamanan halaman memblokir pemuatan skrip eksternal, bookmarklet tidak akan berjalan.
- Jika status hanya menunjukkan **Siap** dan tidak ada status endpoint setelah pesan dikirim, halaman mungkin memakai jalur jaringan yang tidak terlihat dari bookmarklet. Bookmarklet berjalan terlambat dan tidak setara dengan ekstensi yang memasang script pada `document_start`; jangan menganggap angka kosong sebagai 0%.
- Jangan pernah membagikan cookie, token, password, atau sesi Claude kepada siapa pun.
- Persentase dan reset hanya ditampilkan jika Claude mengirim data tersebut; data yang tidak tersedia tidak akan ditebak atau diisi nol.

## Sumber teknis

Bundle yang dijalankan bookmarklet ada di `src/monitor.js`; pembaca mandirinya ada di `src/stream-reader.js` dan diadaptasi dari proyek open-source [Claude Monitor](https://github.com/claude-monitor/claude-monitor-browser-extension), khususnya `extension/page/stream.js`. Kode sumber tersebut berlisensi MIT; pemberitahuan lisensinya disertakan pada [LICENSE-THIRD-PARTY](LICENSE-THIRD-PARTY).

Proyek ini independen dan tidak berafiliasi dengan Anthropic.
