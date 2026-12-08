# Pasang bank soal dan rekap nilai (Google Sheet + Apps Script)

Waktu pemasangan sekitar 10 menit, dan hanya perlu dilakukan sekali.

## 1. Buat Sheet dan tempel skrip

1. Buka https://sheets.new, beri nama misalnya **Belajar TWK - Bank Soal dan Rekap**.
2. Pilih **Ekstensi > Apps Script**.
3. Hapus isi file `Code.gs` bawaan, lalu tempel seluruh isi `Code.gs` dari folder ini. Simpan.
4. Pilih fungsi `setup` di bilah atas, klik **Jalankan**, dan setujui izin yang diminta Google. Layar peringatan "aplikasi belum diverifikasi" muncul karena skrip ini milik Anda sendiri: pilih **Lanjutan > Buka (tidak aman)**.
5. Kembali ke Sheet. Sekarang ada enam tab: `Soal`, `Kartu`, `Rekap`, `Butir`, `Hasil`, `Jawaban`. Tab `Soal` dan `Kartu` sudah berisi 40 soal dan 32 kartu awal.

## 2. Terbitkan sebagai aplikasi web

1. Di Apps Script, klik **Terapkan > Deployment baru**.
2. Jenis: **Aplikasi web**. Jalankan sebagai: **Saya**. Yang memiliki akses: **Siapa saja**.
3. Klik **Terapkan**, lalu salin alamat yang berakhiran `/exec`.
4. Buka `belajar/config.js` di repo GitHub, tempel alamat itu ke `api`, lalu commit.

```js
window.TWK_CONFIG = {
  api: "https://script.google.com/macros/s/XXXXXXXX/exec"
};
```

Bila nanti Anda mengubah isi `Code.gs`, buat **Deployment baru** atau pilih **Kelola deployment > Edit > Versi baru** agar perubahan berlaku. Alamat `/exec` tetap sama pada opsi kedua.

## 3. Mengelola soal

Edit langsung tab `Soal` dan `Kartu`. Peserta melihat perubahan dalam sekitar 5 menit, atau segera setelah Anda mengedit sel (cache dibuang otomatis).

Kolom tab `Soal`:

| Kolom | Isi |
|---|---|
| id | Kode unik soal, misalnya `int-10`. Kosongkan untuk soal baru, sistem memakai nomor baris. Jangan ganti id soal lama karena riwayat jawaban mengacu ke id. |
| materi | Pilih dari daftar. |
| soal | Teks soal. Baris baru dalam sel tampil sebagai baris baru. |
| jawaban benar | Satu jawaban benar. Urutan pilihan diacak otomatis di aplikasi. |
| pengecoh 1 sampai 4 | Minimal 2, maksimal 4. Sisakan kosong bila kurang. |
| pembahasan | Penjelasan yang tampil setelah menjawab. |
| aktif | Hilangkan centang untuk menyembunyikan soal tanpa menghapusnya. |

Menu **Belajar TWK > Periksa soal** menghitung soal aktif per materi dan menunjukkan baris yang dilewati karena salah isi. Simulasi memakai 6 soal per materi, jadi usahakan tiap materi punya minimal 6 soal.

## 4. Membaca rekap

- `Rekap`: satu baris per peserta, berisi jumlah simulasi, skor terakhir, tertinggi, rata-rata, perubahan sejak simulasi pertama, status terhadap ambang 65, jumlah latihan, dan akurasi per materi. Sel merah berarti di bawah ambang atau akurasi materi di bawah 60%. Skor simulasi dinormalkan ke skala 150.
- `Butir`: soal diurutkan dari yang paling sering salah. Soal dengan persen benar sangat rendah layak dibahas di kelas, dan sekaligus dicek ulang kuncinya.
- `Hasil` dan `Jawaban`: data mentah. Jangan diedit. Rekap dihitung ulang tiap 10 menit, atau lewat menu **Belajar TWK > Perbarui rekap sekarang**.

## Hal yang perlu diketahui

- Alamat `/exec` dan isi `config.js` bersifat publik. Siapa pun yang tahu alamat itu dapat mengirim data palsu ke tab `Hasil`. Skrip membatasi panjang isian, menolak data yang tidak sesuai bentuk, dan menetralkan sel berawalan `=`, tetapi tidak ada kata sandi. Untuk kelas biasa ini cukup. Untuk tryout bernilai tinggi, bagikan alamat aplikasi hanya ke peserta.
- Kunci jawaban ikut terkirim ke peramban peserta, karena penilaian dilakukan di sisi peserta. Aplikasi ini cocok untuk latihan, bukan ujian yang diawasi.
- Nama peserta tersimpan di peramban masing-masing dan di Sheet Anda. Peserta yang berganti perangkat dihitung sebagai peserta baru dengan nama yang sama, jadi baris rekapnya terpisah.
- Kuota Google untuk akun biasa cukup untuk puluhan peserta yang mengirim hasil bersamaan. Pengiriman memakai antrean dengan kunci, dan hasil yang gagal dikirim akan diulang otomatis.
