# Claude Mini Monitor

## V2 terbaru — bookmarklet GitHub ringkas

Gunakan [bookmarklet-v2-short.txt](bookmarklet-v2-short.txt) atau [bookmarklet-v2.txt](bookmarklet-v2.txt). Kedua file berisi launcher pendek; kode utama tetap berada di folder `src/v2/` dan dimuat berurutan dari GitHub CDN.

Fitur V2: mini dock 5 jam / 7 hari / estimasi teks, panel Kuota-Riwayat-Pengaturan-Bukti, ekspor JSON/CSV, ambang notifikasi, refresh API resmi, batas mingguan per model dan kredit tambahan bila field tersebut disediakan API, serta proyeksi laju yang diberi label perkiraan. Panel hanya menyimpan metadata/angka dan waktu, bukan isi prompt atau balasan.

**Batas sumber data:** angka kuota resmi Free hanya dapat muncul ketika Claude mengirim metadata `message_limit` atau frame StreamTimeline. Jika endpoint `/usage` kosong dan Claude tidak mengirim event kuota pada respons yang tertangkap, panel tetap menampilkan `—`. Bookmarklet dipasang setelah halaman dimuat, jadi tidak dapat memasang hook sebelum request persisten yang sudah berjalan. Refresh tab Claude sebelum memakai versi V2 baru, lalu kirim pesan baru sebagai tes. Lulus CI tidak sama dengan bukti sudah berjalan di akun Free atau Chrome Android fisik.

**Fitur yang belum aktif:** Auto Stop untuk membatalkan generation Claude yang sudah berjalan belum tersedia. Monitor tidak menyatakan bisa menghentikan proses generation milik Claude.


Bookmarklet untuk menampilkan pemakaian Claude di halaman claude.ai tanpa memasang aplikasi atau browser lain.

## Program baru: Mobile V3 untuk Chrome Android

Versi Mobile V3 dibuat di folder terpisah dan tidak menimpa bookmarklet legacy atau V2. Untuk Chrome Android, gunakan [bookmarklet-mobile-v3.txt](bookmarklet-mobile-v3.txt), yang hanya memuat launcher kecil dari GitHub. Source dan daftar fitur ada di [mobile-v3/README.md](mobile-v3/README.md), [FEATURE_MAP.md](mobile-v3/FEATURE_MAP.md), dan [TEST_PLAN.md](mobile-v3/TEST_PLAN.md).

Mobile V3 menyimpan persentase kuota server per organisasi sehingga pembacaan terakhir tetap terlihat ketika berpindah ke chat baru. Untuk akun Free, pembacaan dapat menunggu metadata message_limit dari balasan; bila Claude tidak mengirim window 7 hari, kartu mingguan tetap — dan tidak dibuat angka palsu. Bookmarklet adalah pemasangan terlambat, bukan document_start, sehingga tangkapan StreamTimeline yang sudah berjalan sebelum bookmarklet dipasang tidak dijamin.

## Fitur

- Panel mengambang: persentase kuota resmi 5 jam dan mingguan, dengan countdown reset.
- **5 jam** dan **Mingguan (7 hari)** hanya menampilkan data resmi dari endpoint penggunaan Claude (untuk paket berbayar) atau metadata kuota yang menyertai balasan Claude (untuk Free). Estimasi tidak pernah menggantikan angka kuota resmi.
- Angka ketiga **Total estimasi chat (7 hari)** menjumlahkan teks pesan pengguna dan balasan Claude yang terpantau. Prompt berikutnya ditambahkan ke total sebelumnya; ini perkiraan kasar sekitar 1 token per 4 karakter, bukan angka resmi dari Claude.
- Panel mengambang dapat digeser dengan jari dan ukurannya dapat diperkecil/diperbesar melalui tombol − dan +.
- Tombol □ memaksimalkan panel, tombol ▣ mengembalikan ukuran, dan tombol minus meminimalkan panel tanpa menghapusnya.
- Mode ringkas menampilkan tiga angka 5 jam, mingguan, dan perkiraan; tombol ↗ kembali ke dashboard lengkap.
- Posisi, ukuran, mode ringkas, dan status minimize disimpan di browser.
- Pengaturan yang sedang terbuka, ambang Medium/Danger, prompt Danger, cache kuota, dan status peringatan disimpan secara lokal.
- Saat halaman kembali dari back-forward cache, panel dirender ulang.
- Peringatan Medium dan Danger dapat diatur dari panel (default 50% dan 80%).
- Toast/notifikasi ambang Medium/Danger hanya memakai persentase kuota resmi yang terbaca; estimasi token tidak memicu ambang persentase.
- Auto Prompt opsional: saat Danger tercapai, pengaturan Auto Prompt dimatikan lebih dulu, kemudian satu prompt yang disimpan dikirim otomatis.
- Pengiriman otomatis tidak menimpa draft yang sedang ada di kolom chat.
- **Bukti Mode** mencatat T0 (permintaan), T1 (aktivitas stream pertama), T2 (metadata kuota resmi diterima), dan T3 (akhir normal completion stream jika dapat diamati).
- Log lokal hanya berisi waktu, jenis transport, label peristiwa, serta jumlah chunk/frame/byte; tidak menyimpan teks prompt atau balasan.

## Keluar dari Chrome dan pemulihan panel

- Posisi, status minimize, status buka/tutup Pengaturan, pengaturan, dan pembacaan kuota terakhir disimpan ke localStorage situs claude.ai.
- Saat tab disembunyikan atau akan ditutup, monitor menyimpan ulang posisi dan status panel.
- Jika Chrome hanya dipindah ke latar belakang dan tab masih dipertahankan, panel biasanya tetap ada saat kamu kembali. Android/Chrome dapat membekukan atau membuang tab untuk menghemat memori.
- Jika Chrome benar-benar ditutup, tab dibuang, atau halaman Claude dimuat ulang, JavaScript bookmarklet tidak dapat tetap berjalan. Bookmarklet juga tidak bisa dijalankan otomatis sendiri setelah Chrome dibuka kembali. Buka claude.ai lalu jalankan bookmark **Claude Monitor** lagi; posisi, pengaturan, dan data terakhir akan dipulihkan.
- Cache kuota ditampilkan sebagai data tersimpan, bukan data live. Jika masa reset sudah lewat, panel menandainya sebagai data lama dan menunggu respons Claude berikutnya.
- Menghapus data situs/browser atau localStorage dapat menghapus pengaturan dan cache yang tersimpan.

## Batas penting

- Pada akun Free, persentase resmi dibaca dari metadata limit yang disertakan Claude dalam stream. Endpoint /usage dapat mengembalikan kolom kosong.
- Pada completion SSE, sistem membandingkan chunk yang membawa T2 dengan jumlah chunk sampai T3. Hanya jika ada chunk lanjutan setelah chunk T2, log menyatakan metadata kuota tiba sebelum chunk terakhir; jika T2 ada di chunk terakhir, hasilnya belum terbukti.
- Pada StreamTimeline yang tetap terhubung untuk sinkronisasi, T3 per balasan tidak selalu tersedia. Penutupan atau penggantian koneksi tidak dianggap sebagai akhir balasan.
- StreamTimeline dapat membawa metadata kuota dalam frame biasa maupun gzip. Frame gzip dibuka dengan batas ukuran hasil dekompresi 8 MB; monitor hanya memeriksa field protobuf kuota, bukan menampilkan atau menyimpan teks percakapan.
- Bookmarklet baru aktif setelah halaman dimuat. Jika StreamTimeline sudah dibaca Claude sebelum bookmarklet dijalankan, bookmarklet tidak dapat menyisip ke aliran yang sudah terkunci. Data dapat baru muncul setelah Claude membuka ulang stream atau memakai jalur completion yang baru.
- T1 hanya membuktikan chunk/frame transport teramati. Bukan jumlah token, bukan ukuran pasti render/video, dan bukan bukti bahwa Claude masih menghasilkan teks yang terlihat.
- Jika Claude tidak mengirim metadata kuota saat proses render, video, atau 3D, monitor hanya dapat menunjukkan aktivitas stream yang teramati dan menunggu data resmi. Token internal yang tidak dikirim tidak dapat dihitung.
- Prompt otomatis yang dikirim saat Danger tetap memakai kuota Claude. Jika kuota sudah habis, Claude dapat menolak pesan tersebut.
- Jika kolom chat berisi draft, kolom tidak ditemukan, atau tombol Kirim belum aktif, prompt otomatis dilewati/tidak dikirim. Draft pengguna tidak akan ditimpa.
- Ini bookmarklet, bukan ekstensi. Ia tidak berjalan di latar belakang saat Chrome benar-benar ditutup atau tab dibuang.
- Toast di panel adalah notifikasi halaman, bukan notifikasi sistem Android.
- Pembacaan menggunakan format internal Claude yang tidak terdokumentasi dan dapat berubah sewaktu-waktu.


## Instalasi untuk akun Free (wajib mulai sejak halaman dimuat)

Bookmarklet biasa baru berjalan setelah halaman Claude terbuka. Pada akun Free, angka kuota 5 jam dan 7 hari dibawa oleh metadata di stream balasan, sehingga bookmarklet bisa terlambat memasang pembaca stream. Untuk menangkap stream sejak awal, gunakan userscript berikut:

- [Pasang Claude Mini Monitor — Early Start](https://raw.githubusercontent.com/richgamerpro1-web/claude-mini-monitor/main/claude-mini-monitor.user.js)
- Di Android, Chrome standar tidak mendukung ekstensi/userscript. Gunakan Firefox untuk Android dan pasang [Tampermonkey](https://addons.mozilla.org/en-US/firefox/addon/tampermonkey/).
- Di pengaturan Tampermonkey Firefox, pilih **Content Script API: UserScripts API** agar mode `document-start` benar-benar digunakan.
- Buka tautan userscript di atas dan pilih Install.
- Tutup tab Claude yang lama, buka tab claude.ai baru. Userscript akan berjalan otomatis sejak awal pemuatan halaman.

Jangan jalankan bookmarklet bersamaan dengan userscript. Keduanya memakai ID panel yang sama. Bookmarklet lama tetap tersedia sebagai opsi untuk desktop Chrome atau akun berbayar yang mengembalikan data pada endpoint `/usage`, tetapi bukan solusi andal untuk akun Free.

Angka 5 jam dan mingguan tetap berasal dari respons resmi Claude. Jika Claude tidak mengirim metadata pada balasan tertentu, monitor tetap menampilkan tanda — dan tidak membuat angka palsu. Total estimasi chat menghitung teks yang terlihat dan terpantau selama 7 hari; itu bukan token resmi Claude.

## Cara pakai di Chrome Android

1. Buka claude.ai dan login seperti biasa.
2. Buat bookmark baru di Chrome, beri nama **Claude Monitor**.
3. Edit alamat/URL bookmark dan isi dengan isi file [bookmarklet.txt](bookmarklet.txt).
4. Buka claude.ai, refresh tab, lalu jalankan bookmark **Claude Monitor**.
5. Gunakan tombol −/+ untuk ukuran, □ untuk memaksimalkan, dan # untuk tampilan angka saja. Tombol ↗ mengembalikan dashboard lengkap.
6. Untuk menggunakan versi kode terbaru setelah update repo, refresh halaman Claude lalu jalankan bookmarklet lagi.
6. Buka **Pengaturan** di panel. Atur Medium dan Danger, isi prompt Danger, centang **Aktifkan Auto Prompt saat Danger**, lalu tekan **Simpan pengaturan**.
7. Setelah data asli diterima dari respons Claude, peringatan dan Auto Prompt berjalan ketika ambang tercapai.

## Data kuota Free

- Endpoint penggunaan Free tidak menyediakan angka kuota yang dapat dibaca oleh bookmarklet.
- Monitor membaca metadata limit yang ikut dalam stream respons Claude.
- Membuka chat saja belum tentu memberikan angka pertama; sebuah respons Claude harus mengirim metadata kuota.
- Cache terakhir bukan pembacaan live baru. Jangan menganggap data tersimpan masih mutakhir setelah periode reset.
- Buka tombol **Bukti** pada panel untuk melihat T0–T3. Gunakan **Salin log** untuk menyalin catatan pengujian; **Hapus log** hanya menghapus riwayat bukti lokal.

## Privasi dan keamanan

- Tidak membaca atau mengirim cookie, token, atau password. Monitor menghitung panjang teks yang terlihat untuk estimasi, tetapi tidak menyimpan atau mengirim isi percakapan.
- Prompt otomatis hanya berasal dari teks yang kamu simpan sendiri di pengaturan lokal browser.
- Jangan aktifkan Auto Prompt dengan prompt yang tidak kamu maksudkan untuk dikirim otomatis.

## Sumber teknis

Bundle bookmarklet ada di `src/monitor.js`; pembaca kuota stream ada di `src/stream-reader.js`. Pembacaan kuota mengikuti format `message_limit` dan skema protobuf `StreamTimeline` yang dipelajari dari proyek open-source [Claude Monitor](https://github.com/claude-monitor/claude-monitor-browser-extension) dan [Claude Token Counter](https://github.com/kr7shnasomani/claude-token-counter). Decoder protobuf diadaptasi dari Claude Token Counter yang berlisensi MIT; hak cipta tetap milik Claude Counter contributors (2025). Pola pengiriman prompt pada halaman Claude dipelajari dari [Claude Auto-Continue](https://github.com/aditya-rai-1/Claude-Auto-Continue). Proyek ini independen dan tidak berafiliasi dengan Anthropic.


## Sumber kuota resmi 5 jam dan mingguan

- Untuk paket berbayar, monitor meminta data ke endpoint penggunaan first-party Claude: `/api/organizations` dan `/api/organizations/{id}/usage`. Angka yang dipakai berasal dari field kuota pada respons tersebut.
- Untuk paket Free, endpoint `/usage` dapat mengembalikan semua bucket kosong. Sumber resmi yang tersedia untuk Free adalah metadata limit pada stream balasan Claude: event `message_limit` atau frame limit `StreamTimeline`.
- Jika belum ada data resmi yang diterima, panel menampilkan `—%`; angka estimasi tidak akan disamarkan sebagai kuota.
- Bookmarklet baru dapat berjalan setelah halaman dibuka. Bila stream `StreamTimeline` sudah aktif dan sedang dibaca Claude sebelum bookmarklet dipasang, bookmarklet tidak dapat membaca ulang body stream yang sudah terkunci. Ia menunggu stream baru atau reconnect berikutnya. Ini batas teknis bookmarklet; bukan bukti bahwa Claude tidak memiliki kuota.

## Cara kerja total estimasi chat

- Monitor memindai pesan pengguna dan balasan Claude yang terlihat setelah pemantauan dimulai. Karakter baru dari setiap prompt dan balasan ditambahkan ke riwayat lokal; prompt kedua, ketiga, dan seterusnya menambah total, bukan mengganti angka prompt sebelumnya.
- Total yang ditampilkan adalah akumulasi aktivitas yang terpantau dalam 7 hari terakhir, diperkirakan dengan patokan kasar 1 token per 4 karakter.
- Pesan lama yang sudah ada saat monitor pertama kali memindai percakapan dijadikan baseline dan tidak dihitung sebagai aktivitas baru.
- Teks tersembunyi, konteks sistem, file, gambar, proses tool, dan aktivitas di tab/perangkat lain tidak terhitung. Angka ini hanya estimasi teks terlihat, bukan hitungan token atau kuota resmi Claude.
