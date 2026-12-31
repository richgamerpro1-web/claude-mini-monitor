# Claude Mini Monitor

Bookmarklet untuk menampilkan pemakaian Claude di halaman claude.ai tanpa memasang aplikasi atau browser lain.

## Status saat ini

- Panel mengambang: 5 jam dan mingguan.
- Bisa digeser, ditutup, dan menampilkan countdown reset.
- Pengambilan angka Free plan mengandalkan data limit yang dikirim bersama respons chat Claude.
- Angka baru muncul setelah bookmarklet aktif dan Claude mengirim respons yang membawa data limit.
- Ini memakai format internal Claude yang tidak terdokumentasi dan dapat berubah sewaktu-waktu.

## Cara pakai di Chrome Android

1. Buka claude.ai dan login seperti biasa.
2. Buat bookmark baru di Chrome, beri nama **Claude Monitor**.
3. Edit alamat/URL bookmark dan isi dengan isi file [bookmarklet.txt](bookmarklet.txt).
4. Saat berada di claude.ai, buka bookmark **Claude Monitor**.
5. Kirim pesan baru ke Claude. Panel akan menunggu data dari respons tersebut.

## Catatan penting

- Tidak perlu aplikasi tambahan, root, atau browser lain.
- Bookmarklet hanya aktif setelah ditekan dan hanya pada tab claude.ai yang sedang dibuka.
- Panel bukan ekstensi Chrome, sehingga tidak berjalan di latar belakang dan tidak bisa memperbarui data saat tab ditutup.
- Loader mengambil dua file JavaScript dari jsDelivr CDN. Jika kebijakan keamanan halaman memblokir pemuatan skrip eksternal, bookmarklet tidak akan berjalan.
- Jangan pernah membagikan cookie, token, password, atau sesi Claude kepada siapa pun.
- Persentase dan reset hanya ditampilkan jika Claude mengirim data tersebut; data yang tidak tersedia tidak akan ditebak atau diisi nol.

## Sumber teknis

Pembaca stream pada `src/stream-reader.js` diadaptasi dari proyek open-source [Claude Monitor](https://github.com/claude-monitor/claude-monitor-browser-extension), khususnya `extension/page/stream.js`. Kode sumber tersebut berlisensi MIT; pemberitahuan lisensinya disertakan pada [LICENSE-THIRD-PARTY](LICENSE-THIRD-PARTY).

Proyek ini independen dan tidak berafiliasi dengan Anthropic.
