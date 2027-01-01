# Rencana Pengujian Wajib — Claude Mini Monitor V2

Status awal tes integrasi akun/browser: **BELUM DIJALANKAN**. Tes unit V2 sudah dijalankan; statusnya tercatat di `STATUS_PENGUJIAN.md`.

## A. Tes unit pembacaan kuota

| ID | Kasus | Hasil wajib |
|---|---|---|
| U01 | REST berisi 5h dan 7d valid | Kedua nilai dan reset tampil sesuai payload |
| U02 | REST Free mengembalikan null | Tetap "Belum tersedia", bukan 0% |
| U03 | SSE message_limit berisi 5h/7d utilization 0–1 | Diubah menjadi persen satu kali |
| U04 | Hanya 5h tersedia | 5h tampil; 7d tetap — |
| U05 | Hanya 7d tersedia | 7d tampil; 5h tetap — |
| U06 | Utilization 0 | Tampilkan 0%, bukan data kosong |
| U07 | Status exceeded_limit | Tampilkan batas tercapai sesuai aturan server |
| U08 | Reset timestamp hilang/invalid | Persentase valid tetap dapat tampil; reset "—" |
| U09 | Reset sudah lewat | Data lama tidak ditampilkan sebagai live |
| U10 | Utilization NaN, string acak, negatif, atau >rentang | Ditolak atau diklem hanya sesuai aturan yang eksplisit |
| U11 | Dua sumber mengirim nilai berbeda | Sumber dan prioritas terbaru jelas; tidak tertimpa data lebih lama |
| U12 | Akun/organisasi berganti | Snapshot organisasi lama tidak boleh tampil sebagai data akun baru |

## B. Tes parser stream

| ID | Kasus | Hasil wajib |
|---|---|---|
| S01 | SSE message_limit utuh | Parser menemukan payload resmi |
| S02 | SSE terpotong di tengah JSON pada batas chunk | Digabung dan dibaca setelah baris lengkap |
| S03 | Banyak event non-limit sebelum message_limit | Dilewati tanpa salah parsing |
| S04 | Stream berakhir tanpa message_limit | Diagnostik mencatat "stream berakhir tanpa metadata" |
| S05 | Connect frame terpecah ke beberapa chunk | Buffer menyatukan frame dengan benar |
| S06 | Connect frame gzip valid | Hanya payload quota/status yang diperlukan didekode |
| S07 | Timeline event dalam base64 SSE | Base64/framing/protobuf diparse |
| S08 | Protobuf malformed / panjang frame tak masuk akal | Ditolak, tidak crash, tidak membuat angka |
| S09 | Dua window dalam satu payload | Dua window dibaca tanpa tertukar |
| S10 | Event duplikat saat koneksi reconnect | Tidak menggandakan history/alert |
| S11 | Frame pesan berasal dari conversation lain | Tidak mengakhiri balasan conversation aktif |
| S12 | StreamTimeline mengirim payload kuota tanpa status conversation yang tervalidasi | Kuota diparse; T3 tidak dibuat dari tebakan status |
| S13 | Koneksi persisten tidak ditutup setelah balasan | Balasan tetap dinyatakan selesai dari status, bukan menunggu EOF |
| S14 | EOF/abort StreamTimeline | Dicatat sebagai transport ended/aborted, bukan reply-ended |

## C. Tes pemasangan/hook

| ID | Kasus | Hasil wajib |
|---|---|---|
| H01 | Bridge aktif sebelum skrip Claude | fetch hook menangkap permintaan stream baru |
| H02 | Bookmarklet aktif setelah stream dimulai | UI memberi label late attach; tidak mengklaim menangkap stream lama |
| H03 | Claude menyimpan referensi fetch lebih awal | Hanya fallback yang benar-benar terbukti ditandai aktif |
| H04 | Response.body dibaca Claude | Cabang stream untuk Claude tetap berfungsi tanpa kehilangan chunk |
| H05 | XHR completion SSE dan timeline base64 SSE | Parser yang tepat dipakai tanpa menggandakan event |
| H06 | Fetch non-Claude | Dilewati |
| H07 | Hook gagal memasang | Diagnostik menampilkan alasan; panel tetap tampil |
| H08 | Reload dan navigasi SPA | Tidak ada listener ganda / panel ganda |

## D. Tes estimator

| ID | Kasus | Hasil wajib |
|---|---|---|
| E01 | Draft diketik | Draft estimate berubah langsung; belum masuk history |
| E02 | Draft dihapus | Draft kembali nol; history tidak bertambah |
| E03 | Pesan pengguna dikirim | Satu event user masuk history satu kali |
| E04 | Respons Claude bertambah bertahap | Hanya delta karakter baru yang dihitung |
| E05 | Pesan DOM dirender ulang | Tidak menggandakan hitungan |
| E06 | Pesan lama/riwayat lama dimuat | Tidak dianggap penggunaan baru |
| E07 | Conversation pindah | Identitas/history tidak tercampur |
| E08 | Cabang/branch pesan berubah | Hanya pesan branch yang aktif dihitung jika struktur data tersedia |
| E09 | Token count | Selalu diberi label estimasi; metode dan batas akurasi dijelaskan |
| E10 | Rolling 5 jam dan 7 hari | Event di luar jendela dihapus dari total |
| E11 | Storage gagal/penuh | UI tetap hidup dan memberi status penyimpanan gagal |

## E. Tes history dan grafik

| ID | Kasus | Hasil wajib |
|---|---|---|
| R01 | Data resmi diterima | Snapshot resmi disimpan dengan source dan timestamp |
| R02 | Tidak ada data | Grafik kosong/placeholder, bukan garis 0% |
| R03 | Riwayat 5h/7d | Titik hanya berasal dari sampel yang benar-benar diterima |
| R04 | Riwayat estimasi | Seri terpisah dari kuota resmi |
| R05 | Retensi habis | Sampel di luar periode dibuang |
| R06 | Export | CSV/JSON valid dengan kolom source dan timestamp |
| R07 | Clear history | Semua key history terkait dihapus; nilai quota live tidak dimanipulasi |

## F. Tes notifikasi dan Auto Stop

| ID | Kasus | Hasil wajib |
|---|---|---|
| A01 | Threshold 50% | Alert Medium muncul satu kali per window |
| A02 | Threshold 80% | Alert Danger muncul satu kali per window |
| A03 | Threshold 90% | Alert Critical muncul satu kali per window |
| A04 | Threshold berubah | Nilai baru diterapkan dan disimpan |
| A05 | Nilai berasal dari estimator | Tidak memicu alert kuota resmi |
| A06 | Data sama dikirim berulang | Alert tidak spam |
| A07 | Reset window baru | Alert boleh muncul lagi untuk window baru |
| A08 | Auto Stop nonaktif | Tidak ada tindakan otomatis |
| A09 | Auto Stop aktif saat threshold tercapai | Antrean prompt otomatis milik monitor dihentikan |
| A10 | Claude sedang menghasilkan jawaban | Monitor tidak mengaku sudah menghentikan server-side generation kecuali tombol Stop resmi benar-benar ditekan dan terverifikasi |
| A11 | Kolom composer berisi draft pengguna | Auto Prompt tidak menimpa draft |
| A12 | Error saat mengaktifkan stop | Status "gagal" dan alasan tampil, bukan "berhasil" |

## G. Tes UI dan regresi fitur lama

| ID | Kasus | Hasil wajib |
|---|---|---|
| P01 | Panel dibuka | Semua kartu dan menu tersedia |
| P02 | Panel diminimalkan/dibuka lagi | State konsisten |
| P03 | Mode ringkas/lengkap | Tidak menghilangkan data atau listener |
| P04 | Drag/resize/maximize | Posisi dan ukuran tetap dalam layar |
| P05 | Pengaturan dibuka setelah reload | Preferensi tersimpan |
| P06 | Tombol salin bukti | Isi clipboard benar |
| P07 | Hapus bukti | Log dan tampilan ikut kosong |
| P08 | Menu riwayat/grafik | Semua tombol benar-benar berfungsi |
| P09 | Layar kecil Android | Panel tidak menutupi composer permanen dan bisa digeser |
| P10 | Tema gelap/terang | Kontras dan teks tetap terbaca |

## H. Tes integrasi pengguna

Pengujian ini wajib dilakukan pada akun Claude yang benar-benar digunakan karena assistant tidak memiliki akses ke sesi login Claude pengguna.

1. Tutup semua tab Claude, buka tab baru, aktifkan build test yang memasang bridge sedini mungkin, lalu kirim satu pesan uji.
2. Catat apakah request/stream terdeteksi, berapa frame diterima, apakah metadata kuota resmi diterima, dan status conversation berubah ke selesai.
3. Bandingkan persentase yang dibaca dengan halaman Settings > Usage Claude pada waktu yang sama.
4. Ulangi untuk satu pesan pendek dan satu respons panjang.
5. Ulangi setelah reload, navigasi ke chat lain, dan setelah reset window jika memungkinkan.
6. Uji mode bookmarklet secara terpisah. Hasil bookmarklet tidak boleh dianggap lulus untuk mode document_start.

Data yang diminta untuk laporan uji: browser, versi build/hash, jenis pemasangan, jenis akun/plan (tanpa data identitas), route stream, T0/T1/T2/T3, source, timestamp, hasil perbandingan dengan halaman Usage.

## Definisi lulus rilis

- Semua tes unit dan parser lulus.
- Tidak ada tes yang gagal atau diabaikan tanpa alasan tertulis.
- Integrasi pada akun pengguna cocok dengan halaman Usage Claude untuk 5h dan 7d.
- Jika data Free tidak dikirim oleh Claude pada pengujian, rilis wajib menyatakan "belum dapat diverifikasi pada sesi ini"; angka tidak boleh direkayasa.
- Semua fitur UI punya handler nyata dan tes interaksi.
- Tidak ada fitur lama yang hilang tanpa persetujuan.
