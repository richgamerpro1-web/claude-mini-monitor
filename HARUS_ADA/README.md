# HARUS ADA — Claude Mini Monitor V2

Folder ini berisi spesifikasi wajib sebelum implementasi dashboard V2.

## Fitur wajib

1. **Kuota asli 5 jam**
   - Tampilkan persentase kuota dari metadata resmi Claude yang benar-benar diterima.
   - Tampilkan waktu reset jika tersedia dari sumber resmi.
   - Jika metadata tidak tersedia, tampilkan "Belum tersedia"; jangan membuat angka.

2. **Kuota asli mingguan (7 hari)**
   - Tampilkan persentase resmi dan waktu reset jika tersedia.
   - Jangan mengganti data resmi dengan estimasi.

3. **Estimasi token percakapan**
   - Hitung perkiraan token dari pesan pengguna dan respons Claude yang terlihat.
   - Tampilkan sebagai estimasi, terpisah dari kuota asli.
   - Perbarui saat pesan baru dan respons baru muncul.

4. **Pemantauan stream langsung**
   - Deteksi permintaan, aktivitas stream, metadata kuota, dan akhir stream.
   - Jangan mengklaim stream selesai jika akhir stream belum terdeteksi.

5. **Riwayat penggunaan**
   - Catat waktu, jenis data, nilai, dan sumbernya.
   - Bedakan data asli dengan estimasi.

6. **Grafik penggunaan**
   - Grafik 5 jam, mingguan, dan estimasi token.
   - Jangan menggambar nilai resmi ketika datanya belum tersedia.

7. **Notifikasi kuota**
   - Ambang batas dapat diatur, termasuk 50%, 80%, dan 90%.
   - Beri label apakah pemicu berasal dari data resmi atau estimasi.

8. **Auto Stop**
   - Hentikan pengiriman prompt otomatis yang dikendalikan monitor saat ambang batas tercapai.
   - Jangan mengklaim dapat menghentikan proses Claude yang sedang berjalan jika tidak ada mekanisme yang terbukti.
   - Fitur harus nonaktif secara default dan dapat diatur pengguna.

9. **Diagnostik lengkap**
   - Tampilkan T0 permintaan, T1 aktivitas stream, T2 metadata kuota resmi, dan T3 akhir stream.
   - Tampilkan alasan kegagalan pembacaan dan log teknis yang aman.

10. **Pengaturan dashboard**
    - Buka/tutup panel.
    - Pilih tampilan ringkas atau lengkap.
    - Atur notifikasi, riwayat, dan ambang batas.

11. **Pemulihan fitur lama**
    - Audit fitur dari versi lama sebelum dipindahkan.
    - Jangan menghapus fitur lama tanpa persetujuan.
    - Pastikan tombol dan menu benar-benar berfungsi.

## Ketentuan teknis

- Bookmarklet menjadi metode pemasangan utama untuk Chrome Android.
- Bookmarklet memuat kode dari GitHub.
- Kode harus kompatibel dengan halaman Claude dan tidak merusak UI Claude.
- Jangan mengandalkan endpoint yang belum terbukti mendukung akun Free.
- Jangan mengarang persentase, token, reset, atau status kuota.
- Pisahkan modul pembaca kuota, pembaca stream, estimator, UI, riwayat, notifikasi, dan diagnostik.
- Lakukan pemeriksaan sintaks dan pengujian setiap modul sebelum menyatakan fitur selesai.

## Kriteria selesai

- Panel menampilkan seluruh menu yang dirancang.
- Pesan baru yang dikirim dapat terdeteksi untuk estimasi.
- Data resmi 5 jam dan mingguan hanya tampil jika benar-benar diterima.
- Diagnostik menjelaskan dengan jelas jika metadata resmi tidak tersedia.
- Fitur lama yang disetujui tetap tersedia.
- Tidak ada tombol yang hanya menjadi hiasan atau refresh palsu.


## Dokumen kerja

- [Audit kode lama dan gap fitur](./AUDIT_KODE_SEKARANG.md)
- [Inventaris fitur lama yang wajib dipertahankan](./INVENTAR_FITUR_LAMA.md)
- [Arsitektur V2 dan batas sumber data](./ARSITEKTUR_V2.md)
- [Daftar tes wajib dan kriteria rilis](./TEST_PLAN.md)
- [Status implementasi dan hasil pengujian](./STATUS_PENGUJIAN.md)

## Implementasi V2 yang sudah dipisahkan

- `src/v2/usage-normalizer.js`: normalisasi payload kuota REST dan message_limit.
- `src/v2/stream-parser.js`: parser SSE, Connect framing, dan bentuk event StreamTimeline protobuf.
- `src/v2/estimator.js`: estimasi teks terlihat dan draft composer secara terpisah.
- `src/v2/history-store.js`: penyimpanan riwayat agregat lokal, tanpa isi prompt/respons.
- `src/v2/thresholds.js`: ambang resmi 50/80/90 dan controller Auto Stop (belum terhubung ke antrean UI).
- `src/v2/bridge.js`: hook fetch/XHR, classic completion SSE, dan StreamTimeline Connect/base64 SSE.
- `src/v2/dashboard.js`: panel ringkasan, grafik, riwayat, pengaturan, notifikasi browser, dan diagnostik.
- `src/v2/loader.js` + `bookmarklet-v2.txt`: pemasang eksperimen V2 yang terpisah dari bookmarklet lama.
- `tests/v2/`: tes normalizer, parser, estimator, history, threshold, dan bridge.

V2 sudah memiliki UI dan bridge terpisah, tetapi belum menjadi build produksi: Auto Stop dan migrasi lengkap fitur lama masih tertunda. Bookmarklet hanya hook setelah halaman berjalan, sehingga tidak setara dengan `document_start`. Repo lama dan `bookmarklet.txt` lama tidak ditimpa.
