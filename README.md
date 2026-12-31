# Claude Mini Monitor

Bookmarklet untuk menampilkan pemakaian Claude di halaman claude.ai tanpa memasang aplikasi atau browser lain.

## Fitur

- Panel mengambang: pemakaian 5 jam dan mingguan, dengan countdown reset.
- Peringatan Medium dan Danger yang dapat diatur dari panel (default 50% dan 80%).
- Toast/notifikasi tampil di bagian bawah panel saat ambang tercapai, sekali per periode reset untuk setiap metrik.
- Auto Prompt opsional: saat Danger tercapai, fitur Auto Prompt dimatikan lebih dulu, kemudian satu prompt yang kamu simpan dikirim otomatis.
- Pengiriman otomatis tidak menimpa draft yang sedang ada di kolom chat.
- Cache pembacaan terakhir disimpan lokal di browser.

## Batas penting

- Untuk akun Free, angka kuota dikirim bersama metadata respons Claude. Karena itu pembacaan dan notifikasi baru dapat diperbarui setelah Claude selesai membalas; bookmarklet tidak dapat memotong balasan yang sedang berjalan pada saat angka Danger baru diterima.
- Prompt otomatis yang dikirim saat Danger tetap memakai kuota Claude. Jika kuota sudah habis, Claude dapat menolak pesan tersebut.
- Jika kolom chat berisi draft, kolom tidak ditemukan, atau tombol Kirim belum aktif, prompt otomatis dilewati/tidak dikirim. Draft pengguna tidak akan ditimpa.
- Ini bookmarklet, bukan ekstensi. Ia hanya aktif pada tab claude.ai saat panel dijalankan; tidak bekerja di latar belakang saat tab ditutup atau browser berhenti.
- Toast di panel adalah notifikasi halaman, bukan notifikasi sistem Android.
- Pembacaan menggunakan format internal Claude yang tidak terdokumentasi dan dapat berubah sewaktu-waktu.

## Cara pakai di Chrome Android

1. Buka claude.ai dan login seperti biasa.
2. Buat bookmark baru di Chrome, beri nama **Claude Monitor**.
3. Edit alamat/URL bookmark dan isi dengan isi file [bookmarklet.txt](bookmarklet.txt).
4. Buka claude.ai, tutup panel monitor lama jika masih terbuka, lalu refresh tab.
5. Jalankan bookmark **Claude Monitor**.
6. Buka **Pengaturan** di panel. Atur Medium dan Danger, isi prompt Danger, centang **Aktifkan Auto Prompt saat Danger**, lalu tekan **Simpan pengaturan**.
7. Setelah data asli diterima dari respons Claude, peringatan dan Auto Prompt akan berjalan otomatis ketika ambang tercapai.

## Data kuota Free

- Endpoint penggunaan Free tidak menyediakan angka kuota yang dapat dibaca oleh bookmarklet.
- Monitor membaca metadata limit yang ikut dalam stream respons Claude.
- Membuka chat saja belum tentu memberikan angka pertama; sebuah respons Claude harus selesai terlebih dahulu.
- Cache terakhir bukan pembacaan live baru. Jangan menganggap data tersimpan masih mutakhir setelah periode reset.

## Privasi dan keamanan

- Tidak membaca atau mengirim cookie, token, password, atau isi balasan Claude.
- Prompt otomatis hanya berasal dari teks yang kamu simpan sendiri di pengaturan lokal browser.
- Jangan aktifkan Auto Prompt dengan prompt yang tidak kamu maksudkan untuk dikirim otomatis.

## Sumber teknis

Bundle bookmarklet ada di `src/monitor.js`; pembaca stream ada di `src/stream-reader.js` dan diadaptasi dari proyek open-source [Claude Monitor](https://github.com/claude-monitor/claude-monitor-browser-extension). Pola pengiriman prompt pada halaman Claude dipelajari dari [Claude Auto-Continue](https://github.com/aditya-rai-1/Claude-Auto-Continue). Proyek ini independen dan tidak berafiliasi dengan Anthropic.
