# Arsitektur V2 — Claude Mini Monitor

## Prinsip utama

1. **Sumber resmi dan estimasi adalah dua jalur terpisah.** Jangan pernah mengisi kuota resmi dengan hasil estimator.
2. **Bridge lebih dahulu, UI belakangan.** Pembaca jaringan harus terpasang di page world sebelum skrip Claude membuat atau menyimpan referensi `fetch`.
3. **Gagal membaca harus terlihat.** Setiap data memiliki sumber, waktu, tingkat keyakinan, dan status.
4. **Tidak menyimpan isi percakapan.** Simpan nilai penggunaan, timestamp, metadata minimal, dan estimasi agregat. Isi prompt/respons tidak perlu disimpan.
5. **Jangan merusak request Claude.** Semua pemantauan membaca salinan stream; cabang stream asli tetap untuk aplikasi.

## Pola arsitektur

```text
Claude page
   |
   | fetch / XHR / Response stream
   v
Page-world Bridge (document_start)
   |-- Classic completion SSE -> message_limit
   |-- StreamTimeline Connect -> protobuf event
   |-- StreamTimeline base64 SSE -> framed protobuf
   |-- Conversation status -> generation start/end
   |-- /usage REST -> paid-plan snapshot (jika tersedia)
   |
   | same-origin postMessage, event schema tervalidasi
   v
Monitor Core
   |-- Usage Normalizer (5h / 7d / reset)
   |-- Estimator (composer draft + sent message + assistant output)
   |-- History Store (rolling 5h / 7d)
   |-- Threshold Engine (50 / 80 / 90)
   |-- Auto-stop Controller (monitor-owned automation only)
   |-- Diagnostics (request / activity / official data / reply end)
   v
Dashboard UI
   |-- Summary
   |-- Chart
   |-- History
   |-- Alerts & Auto Stop
   |-- Settings
   |-- Diagnostics / export
```

## Pembagian modul

- `bridge/early-bridge.js`: patch fetch/XHR dan pembacaan stream. Wajib document_start untuk mode andal.
- `core/protocol.js`: schema event internal dan validasi tipe/rentang.
- `core/usage-normalizer.js`: ubah payload REST/SSE/protobuf menjadi objek seragam.
- `core/stream-sse.js`: parser SSE yang tahan chunk terpotong dan baris lintas chunk.
- `core/stream-connect.js`: parser framing Connect, gzip, protobuf, dan status percakapan.
- `core/estimator.js`: draft composer dan pertumbuhan pesan transcript. Jangan hitung ulang karakter lama.
- `core/history-store.js`: simpan agregat lokal; buang data di luar retensi.
- `core/thresholds.js`: ambang 50/80/90, deduplikasi alert per window reset.
- `core/auto-stop.js`: hanya menghentikan antrean otomatis yang dimiliki monitor; tidak mengklaim dapat membatalkan request server yang sudah berjalan.
- `ui/panel.js`: render komponen dan event handler.
- `ui/charts.js`: grafik dari history store, tidak mengarang titik data saat kosong.
- `ui/settings.js`: konfigurasi dan penyimpanan.
- `diagnostics/evidence.js`: timeline per request, termasuk sumber data dan kegagalan.

## Data kontrak internal

### Kuota resmi

```js
{
  source: "usage-api" | "message_limit-sse" | "streamtimeline",
  receivedAt: 0,              // epoch ms saat browser menerima
  session: { percent: 0, resetAt: 0, status: "within_limit" } | null,
  weekly:  { percent: 0, resetAt: 0, status: "within_limit" } | null,
  isOfficial: true
}
```

Aturan:
- `percent` harus angka finite 0–100.
- `resetAt` hanya diisi jika dikirim sumber; tidak boleh direka.
- `null` berarti belum ada data. Bukan 0%.
- Jika hanya satu window yang dikirim, window lain tetap `null`.
- Snapshot cache harus ditandai "tersimpan/stale" sampai ada pembacaan live baru.

### Estimasi

```js
{
  source: "visible-dom-estimate",
  chars: 0,
  estimatedTokens: 0,
  role: "user" | "assistant" | "draft",
  conversationKey: "opaque-hash",
  observedAt: 0,
  isOfficial: false
}
```

Draft tidak dimasukkan dalam history sampai dikirim. Pesan terkirim dan respons dihitung sebagai tambahan karakter saja, tidak menghitung ulang seluruh isi setiap scan.

## Mode pemasangan

### Mode andal

Page-world bridge dimuat pada `document_start`. Pola ini dipakai oleh extension referensi yang diperiksa. UI berjalan terpisah dan berkomunikasi melalui event same-origin dengan schema yang tervalidasi.

### Mode bookmarklet

Bookmarklet tetap dapat memuat panel dan mencoba memasang hook saat halaman sudah berjalan. Namun, ini hanya mode best-effort. Jika koneksi timeline sudah dibuka atau body-nya sudah dibaca oleh Claude sebelum bookmarklet berjalan, hook tidak bisa mengambil frame sebelumnya. UI harus menampilkan "Mode terlambat / stream belum tertangkap", bukan menjanjikan pembacaan 100%.

## Status T3 untuk StreamTimeline

Jangan memakai EOF sebagai satu-satunya tanda akhir balasan. Decoder harus mem-parsing event update Conversation, mengaitkannya dengan conversation ID, dan mendeteksi transisi status aktif ke status selesai/idle. EOF dicatat sebagai `transport-ended`, bukan `reply-ended`.

## Model keamanan

- Semua event postMessage wajib memeriksa `event.source === window`, `event.origin === location.origin`, marker sumber, nama event, dan schema payload.
- Jangan membaca atau menyimpan request body yang memuat prompt.
- Untuk parser quota, decode hanya bagian stream yang diperlukan.
- Jangan mengirim data ke server pihak ketiga.
- Jangan pernah mengirim prompt otomatis tanpa fitur tersebut diaktifkan secara eksplisit.
- Simpan hanya agregat lokal; tombol hapus riwayat harus benar-benar menghapus localStorage key yang terkait.
