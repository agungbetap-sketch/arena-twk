/**
 * Belajar TWK 2026 - backend Google Apps Script
 *
 * Skrip ini harus dibuat dari dalam Google Sheet (Ekstensi > Apps Script).
 * Fungsinya:
 *   GET  ?action=bank   mengirim soal dan kartu dari tab "Soal" dan "Kartu".
 *   POST (JSON)         mencatat hasil peserta ke tab "Hasil" dan "Jawaban".
 *   Tab "Rekap" (per peserta) dan "Butir" (per soal) dihitung ulang tiap 10 menit,
 *   atau saat guru memilih menu Belajar TWK > Perbarui rekap sekarang.
 *
 * Langkah pasang ada di README.md pada folder yang sama.
 */

var AMBANG = 65;      // ambang batas TWK untuk formasi umum
var SIM_N = 30;       // jumlah soal simulasi penuh
var SIM_MAKS = 150;   // skor maksimal TWK

var MATERI = [
  ['kons', 'Empat Konsensus Kebangsaan'],
  ['nas', 'Nasionalisme'],
  ['int', 'Integritas'],
  ['bela', 'Bela Negara'],
  ['bind', 'Bahasa Indonesia']
];

var SH = { soal: 'Soal', kartu: 'Kartu', hasil: 'Hasil', jawaban: 'Jawaban', rekap: 'Rekap', butir: 'Butir' };

var H_SOAL = ['id', 'materi', 'soal', 'jawaban benar', 'pengecoh 1', 'pengecoh 2', 'pengecoh 3', 'pengecoh 4 (boleh kosong)', 'pembahasan', 'aktif'];
var H_KARTU = ['materi', 'depan (pertanyaan)', 'belakang (jawaban)', 'aktif'];
var H_HASIL = ['rid', 'waktu', 'peserta_id', 'nama', 'kelas', 'mode', 'materi', 'benar', 'total', 'skor', 'durasi_detik', 'status'];
var H_JAWAB = ['rid', 'waktu', 'peserta_id', 'nama', 'soal_id', 'benar', 'materi'];

/* ------------------------------------------------------------------ */
/* Isi awal: 40 soal dan 32 kartu. Dipakai sekali oleh setup().        */
/* ------------------------------------------------------------------ */
var SEED = {
 "soal": [
  {
   "id": "kons-01",
   "m": "kons",
   "q": "Ketentuan bahwa Indonesia adalah negara hukum terdapat dalam ....",
   "c": "Pasal 1 ayat 3 UUD 1945",
   "w": [
    "Pasal 1 ayat 1 UUD 1945",
    "Pasal 1 ayat 2 UUD 1945",
    "Pasal 27 ayat 1 UUD 1945",
    "Pasal 29 ayat 1 UUD 1945"
   ],
   "e": "Pasal 1 ayat 3 berbunyi: Negara Indonesia adalah negara hukum. Ayat 1 mengatur negara kesatuan berbentuk republik dan ayat 2 mengatur kedaulatan rakyat."
  },
  {
   "id": "kons-02",
   "m": "kons",
   "q": "Lembaga negara yang lahir dari amandemen ketiga UUD 1945 dan berwenang menguji undang-undang terhadap UUD adalah ....",
   "c": "Mahkamah Konstitusi",
   "w": [
    "Mahkamah Agung",
    "Komisi Yudisial",
    "Dewan Perwakilan Daerah",
    "Badan Pemeriksa Keuangan"
   ],
   "e": "Mahkamah Konstitusi dibentuk lewat amandemen ketiga (2001). Pengujian peraturan di bawah undang-undang menjadi wewenang Mahkamah Agung."
  },
  {
   "id": "kons-03",
   "m": "kons",
   "q": "Warga sebuah desa menyelesaikan perbedaan pendapat tentang pembangunan balai desa lewat rembuk bersama sampai mufakat. Sikap ini paling mencerminkan ....",
   "c": "Sila keempat, kerakyatan yang dipimpin oleh hikmat kebijaksanaan dalam permusyawaratan/perwakilan",
   "w": [
    "Sila pertama, Ketuhanan Yang Maha Esa",
    "Sila kedua, kemanusiaan yang adil dan beradab",
    "Sila ketiga, Persatuan Indonesia",
    "Sila kelima, keadilan sosial bagi seluruh rakyat Indonesia"
   ],
   "e": "Musyawarah untuk mufakat adalah inti sila keempat."
  },
  {
   "id": "kons-04",
   "m": "kons",
   "q": "Rumusan dasar negara hasil kerja Panitia Sembilan pada 22 Juni 1945 dikenal sebagai ....",
   "c": "Piagam Jakarta",
   "w": [
    "Dekrit Presiden 5 Juli 1959",
    "Naskah Proklamasi",
    "Deklarasi Djuanda",
    "Pidato Lahirnya Pancasila"
   ],
   "e": "Panitia Sembilan menyusun Piagam Jakarta. Pidato Lahirnya Pancasila disampaikan Soekarno pada 1 Juni 1945."
  },
  {
   "id": "kons-05",
   "m": "kons",
   "q": "Menurut Pasal 37 ayat (5) UUD 1945, hal yang tidak dapat dilakukan perubahan adalah ....",
   "c": "Bentuk Negara Kesatuan Republik Indonesia",
   "w": [
    "Masa jabatan presiden dan wakil presiden",
    "Ketentuan tentang hak asasi manusia",
    "Anggaran pendidikan minimal 20 persen",
    "Pembentukan Mahkamah Konstitusi"
   ],
   "e": "Pasal 37 ayat 5 menyatakan khusus bentuk NKRI tidak dapat dilakukan perubahan."
  },
  {
   "id": "kons-06",
   "m": "kons",
   "q": "Dalam hierarki peraturan perundang-undangan menurut UU 12/2011, peraturan yang berada tepat di bawah undang-undang atau Perppu adalah ....",
   "c": "Peraturan Pemerintah",
   "w": [
    "Peraturan Presiden",
    "Peraturan Daerah Provinsi",
    "Ketetapan MPR",
    "Peraturan Menteri"
   ],
   "e": "Urutan Pasal 7: UUD 1945, TAP MPR, UU atau Perppu, Peraturan Pemerintah, Peraturan Presiden, Perda provinsi, Perda kabupaten atau kota."
  },
  {
   "id": "kons-07",
   "m": "kons",
   "q": "Semboyan Bhinneka Tunggal Ika diambil dari ....",
   "c": "Kakawin Sutasoma karya Mpu Tantular",
   "w": [
    "Negarakertagama karya Mpu Prapanca",
    "Arjunawiwaha karya Mpu Kanwa",
    "Bharatayuddha karya Mpu Sedah dan Mpu Panuluh",
    "Pararaton yang penulisnya tidak diketahui"
   ],
   "e": "Bhinneka Tunggal Ika berasal dari Kakawin Sutasoma masa Majapahit dan menjadi semboyan pada lambang negara (Pasal 36A UUD 1945)."
  },
  {
   "id": "kons-08",
   "m": "kons",
   "q": "Warga satu RT yang berbeda agama sepakat bekerja bakti hari Minggu, padahal tanggal itu bertepatan dengan hari ibadah sebagian warga. Tindakan yang paling sesuai dengan semangat Bhinneka Tunggal Ika adalah ....",
   "c": "Membicarakan ulang jadwal lewat musyawarah agar semua warga dapat ikut",
   "w": [
    "Tetap menjalankan jadwal karena sudah disepakati mayoritas",
    "Membiarkan kelompok itu tidak ikut tanpa dibicarakan",
    "Meminta kelompok itu mengalah demi persatuan",
    "Membatalkan kerja bakti untuk seterusnya"
   ],
   "e": "Perbedaan dihargai lewat musyawarah. Jawaban lain mengabaikan atau memaksa salah satu pihak."
  },
  {
   "id": "nas-01",
   "m": "nas",
   "q": "Tiga Serangkai (Douwes Dekker, Cipto Mangunkusumo, Suwardi Suryaningrat) mendirikan organisasi politik pertama yang secara terbuka menuntut Indonesia merdeka, yaitu ....",
   "c": "Indische Partij",
   "w": [
    "Budi Utomo",
    "Sarekat Islam",
    "Muhammadiyah",
    "Partai Nasional Indonesia"
   ],
   "e": "Indische Partij (1912) adalah partai politik pertama yang menuntut kemerdekaan secara terbuka. Budi Utomo (1908) bergerak di bidang sosial dan budaya."
  },
  {
   "id": "nas-02",
   "m": "nas",
   "q": "Di grup pesan kantor beredar tulisan yang menyudutkan suku tertentu. Sebagai ASN, tindakan yang paling tepat adalah ....",
   "c": "Mengingatkan dengan santun tentang etika bermedia dan melapor kepada atasan bila berlanjut",
   "w": [
    "Ikut berkomentar agar tidak dianggap pasif",
    "Mengabaikan karena bukan urusan pekerjaan",
    "Keluar dari grup tanpa berkata apa pun",
    "Membalas dengan menyudutkan suku si pengirim"
   ],
   "e": "Mengingatkan dengan santun menjaga persatuan lewat cara yang sesuai jalur. Opsi lain memperburuk perpecahan atau membiarkan ujaran kebencian."
  },
  {
   "id": "nas-03",
   "m": "nas",
   "q": "Lagu Indonesia Raya pertama kali diperdengarkan pada ....",
   "c": "Kongres Pemuda II, Oktober 1928",
   "w": [
    "Proklamasi Kemerdekaan, 17 Agustus 1945",
    "Sidang pertama BPUPKI, Mei 1945",
    "Konferensi Asia-Afrika, April 1955",
    "Pendirian Budi Utomo, Mei 1908"
   ],
   "e": "W.R. Supratman memperdengarkan Indonesia Raya pada Kongres Pemuda II yang melahirkan Sumpah Pemuda."
  },
  {
   "id": "nas-04",
   "m": "nas",
   "q": "Peristiwa 10 November 1945 yang kemudian diperingati sebagai Hari Pahlawan terjadi di ....",
   "c": "Surabaya",
   "w": [
    "Semarang",
    "Bandung",
    "Ambarawa",
    "Medan"
   ],
   "e": "Pertempuran 10 November 1945 terjadi di Surabaya. Bandung Lautan Api terjadi 24 Maret 1946."
  },
  {
   "id": "nas-05",
   "m": "nas",
   "q": "Urutan perundingan Indonesia dan Belanda yang benar menurut waktu terjadinya adalah ....",
   "c": "Linggarjati, Renville, Roem-Royen, Konferensi Meja Bundar",
   "w": [
    "Renville, Linggarjati, Roem-Royen, Konferensi Meja Bundar",
    "Linggarjati, Roem-Royen, Renville, Konferensi Meja Bundar",
    "Linggarjati, Renville, Konferensi Meja Bundar, Roem-Royen",
    "Roem-Royen, Linggarjati, Renville, Konferensi Meja Bundar"
   ],
   "e": "Linggarjati 1946, Renville 1948, Roem-Royen 1949, lalu KMB 1949 yang berujung pengakuan kedaulatan 27 Desember 1949."
  },
  {
   "id": "nas-06",
   "m": "nas",
   "q": "Wawasan Nusantara adalah cara pandang bangsa Indonesia terhadap diri dan lingkungannya sebagai ....",
   "c": "satu kesatuan politik, ekonomi, sosial budaya, dan pertahanan keamanan",
   "w": [
    "gugusan pulau yang masing-masing berdaulat",
    "wilayah daratan yang dikelilingi laut bebas",
    "kumpulan suku dengan hukum adat masing-masing",
    "kawasan ekonomi khusus lintas negara"
   ],
   "e": "Wawasan Nusantara memandang Indonesia sebagai satu kesatuan utuh di semua bidang kehidupan."
  },
  {
   "id": "nas-07",
   "m": "nas",
   "q": "Deklarasi Djuanda 13 Desember 1957 menyatakan bahwa ....",
   "c": "laut di antara pulau-pulau Indonesia adalah bagian dari wilayah Indonesia",
   "w": [
    "Indonesia menjadi anggota Perserikatan Bangsa-Bangsa",
    "Indonesia keluar dari Uni Indonesia-Belanda",
    "lebar laut teritorial Indonesia hanya tiga mil",
    "Pulau Irian Barat resmi menjadi bagian Indonesia"
   ],
   "e": "Deklarasi Djuanda menjadi dasar konsep negara kepulauan yang kemudian diakui UNCLOS 1982."
  },
  {
   "id": "nas-08",
   "m": "nas",
   "q": "Konferensi Asia-Afrika 1955 di Bandung penting bagi Indonesia karena ....",
   "c": "menghasilkan Dasasila Bandung yang menjadi landasan solidaritas negara Asia dan Afrika",
   "w": [
    "menandai pengakuan kedaulatan Indonesia oleh Belanda",
    "menetapkan Pancasila sebagai dasar negara",
    "membentuk Republik Indonesia Serikat",
    "mengakhiri konfrontasi dengan Malaysia"
   ],
   "e": "KAA 1955 melahirkan Dasasila Bandung dan memperkuat peran Indonesia di antara negara-negara baru merdeka."
  },
  {
   "id": "int-01",
   "m": "int",
   "q": "Seorang pemohon memberikan amplop sebagai ucapan terima kasih setelah layanan selesai. Tindakan yang paling sesuai dengan nilai integritas adalah ....",
   "c": "Menolak dengan sopan sambil menjelaskan aturan, dan melaporkannya bila telanjur diterima",
   "w": [
    "Menerima karena diberikan setelah layanan selesai",
    "Menerima lalu menyumbangkannya ke tempat ibadah",
    "Menerima lalu membaginya dengan rekan",
    "Menyimpannya tanpa digunakan dan tidak memberi tahu siapa pun"
   ],
   "e": "Pemberian yang berkaitan dengan jabatan harus ditolak. Bila telanjur diterima, wajib dilaporkan paling lambat 30 hari kerja."
  },
  {
   "id": "int-02",
   "m": "int",
   "q": "Berikut yang bukan nilai dasar BerAKHLAK adalah ....",
   "c": "Inovatif",
   "w": [
    "Akuntabel",
    "Harmonis",
    "Loyal",
    "Adaptif"
   ],
   "e": "Tujuh nilai BerAKHLAK: Berorientasi Pelayanan, Akuntabel, Kompeten, Harmonis, Loyal, Adaptif, Kolaboratif."
  },
  {
   "id": "int-03",
   "m": "int",
   "q": "Penerima gratifikasi yang berhubungan dengan jabatannya wajib melaporkannya kepada KPK paling lambat ....",
   "c": "30 hari kerja sejak diterima",
   "w": [
    "7 hari kerja sejak diterima",
    "14 hari kerja sejak diterima",
    "60 hari kerja sejak diterima",
    "90 hari kerja sejak diterima"
   ],
   "e": "Batas pelaporan gratifikasi adalah 30 hari kerja sejak penerimaan."
  },
  {
   "id": "int-04",
   "m": "int",
   "q": "Undang-undang yang kini menjadi dasar hukum aparatur sipil negara dan menggantikan UU 5/2014 adalah ....",
   "c": "UU 20 Tahun 2023",
   "w": [
    "UU 25 Tahun 2009",
    "UU 31 Tahun 1999",
    "UU 23 Tahun 2014",
    "UU 30 Tahun 2002"
   ],
   "e": "UU 20/2023 tentang ASN. UU 25/2009 tentang pelayanan publik, UU 31/1999 tentang tindak pidana korupsi, UU 23/2014 tentang pemerintahan daerah."
  },
  {
   "id": "int-05",
   "m": "int",
   "q": "Kebijakan manajemen ASN yang didasarkan pada kualifikasi, kompetensi, dan kinerja secara adil dan wajar tanpa diskriminasi disebut ....",
   "c": "sistem merit",
   "w": [
    "sistem patronase",
    "spoil system",
    "nepotisme",
    "sistem senioritas"
   ],
   "e": "Itu definisi sistem merit."
  },
  {
   "id": "int-06",
   "m": "int",
   "q": "Jumlah nilai antikorupsi yang dirumuskan KPK adalah ....",
   "c": "Sembilan",
   "w": [
    "Lima",
    "Tujuh",
    "Sepuluh",
    "Dua belas"
   ],
   "e": "Sembilan nilai: jujur, peduli, mandiri, disiplin, tanggung jawab, kerja keras, sederhana, berani, adil. BerAKHLAK berjumlah tujuh."
  },
  {
   "id": "int-07",
   "m": "int",
   "q": "Atasan meminta Anda mengubah angka pada laporan pertanggungjawaban agar sesuai anggaran, padahal kegiatan sebenarnya berbiaya lebih kecil. Tindakan yang paling tepat adalah ....",
   "c": "Menolak dengan sopan, menjelaskan risikonya, dan melapor lewat saluran pelaporan pelanggaran bila permintaan diulang",
   "w": [
    "Mengikuti perintah karena atasan yang bertanggung jawab",
    "Mengubah angka tetapi menyimpan data asli sebagai cadangan",
    "Berpura-pura sakit supaya tidak mengerjakannya",
    "Mengikuti perintah dan meminta bagian dari selisihnya"
   ],
   "e": "Integritas berarti menolak manipulasi dokumen dan memakai jalur resmi untuk melapor."
  },
  {
   "id": "int-08",
   "m": "int",
   "q": "Pada masa kampanye pemilihan umum, tindakan ASN yang sesuai dengan asas netralitas adalah ....",
   "c": "Tetap melayani semua warga tanpa membedakan pilihan politik dan tidak terlibat kampanye",
   "w": [
    "Mengunggah dukungan kepada calon di akun pribadi",
    "Meminjamkan kendaraan dinas untuk kegiatan kampanye",
    "Hadir sebagai peserta di kampanye pada hari kerja",
    "Mengutamakan pelayanan bagi warga pendukung calon tertentu"
   ],
   "e": "Netralitas berarti tidak memihak dalam pelayanan dan tidak terlibat politik praktis."
  },
  {
   "id": "bela-01",
   "m": "bela",
   "q": "Hari Bela Negara diperingati setiap tanggal ....",
   "c": "19 Desember",
   "w": [
    "1 Maret",
    "10 November",
    "28 Oktober",
    "17 Agustus"
   ],
   "e": "Hari Bela Negara 19 Desember mengacu pada PDRI 1948 (Keppres 28/2006)."
  },
  {
   "id": "bela-02",
   "m": "bela",
   "q": "Seorang ASN mengetahui pembuangan limbah ilegal ke sungai dekat kantornya. Tindakan yang mencerminkan bela negara sesuai perannya adalah ....",
   "c": "Melapor kepada pihak berwenang disertai informasi yang dapat dipertanggungjawabkan",
   "w": [
    "Mengabaikannya karena bukan tugas pokoknya",
    "Mengunggahnya ke media sosial tanpa verifikasi",
    "Mendatangi pelaku dan menghentikan kegiatannya secara paksa",
    "Menunggu orang lain melapor lebih dulu"
   ],
   "e": "Melapor dengan informasi yang benar adalah bela negara sesuai peran. Bertindak sendiri melampaui peran, membiarkan berarti abai."
  },
  {
   "id": "bela-03",
   "m": "bela",
   "q": "Hak dan kewajiban setiap warga negara untuk ikut serta dalam upaya pembelaan negara diatur dalam ....",
   "c": "Pasal 27 ayat 3 UUD 1945",
   "w": [
    "Pasal 27 ayat 1 UUD 1945",
    "Pasal 28 UUD 1945",
    "Pasal 31 ayat 1 UUD 1945",
    "Pasal 33 ayat 1 UUD 1945"
   ],
   "e": "Frasa upaya pembelaan negara ada pada Pasal 27 ayat 3."
  },
  {
   "id": "bela-04",
   "m": "bela",
   "q": "Dalam sistem pertahanan negara, komponen utama adalah ....",
   "c": "Tentara Nasional Indonesia",
   "w": [
    "Kepolisian Negara Republik Indonesia",
    "Komponen cadangan",
    "Komponen pendukung",
    "Organisasi kemasyarakatan"
   ],
   "e": "Komponen utama adalah TNI. Komponen cadangan dan pendukung berasal dari sumber daya nasional."
  },
  {
   "id": "bela-05",
   "m": "bela",
   "q": "Berikut yang bukan termasuk lima nilai dasar bela negara adalah ....",
   "c": "Menguasai teknologi persenjataan modern",
   "w": [
    "Cinta tanah air",
    "Sadar berbangsa dan bernegara",
    "Yakin Pancasila sebagai ideologi negara",
    "Rela berkorban untuk bangsa dan negara"
   ],
   "e": "Nilai kelimanya adalah kemampuan awal bela negara, yaitu fisik dan psikis, bukan penguasaan senjata modern."
  },
  {
   "id": "bela-06",
   "m": "bela",
   "q": "Aspek alamiah dalam Astagatra (Trigatra) adalah geografi, kependudukan, dan ....",
   "c": "kekayaan alam",
   "w": [
    "ideologi",
    "ekonomi",
    "politik",
    "sosial budaya"
   ],
   "e": "Trigatra: geografi, kekayaan alam, kependudukan. Lima lainnya adalah Pancagatra."
  },
  {
   "id": "bela-07",
   "m": "bela",
   "q": "Penyebaran hoaks yang memecah belah masyarakat tergolong ancaman ....",
   "c": "nonmiliter di bidang sosial dan informasi",
   "w": [
    "militer berupa agresi",
    "alam berupa bencana",
    "bersenjata dari kelompok separatis",
    "perang konvensional antarnegara"
   ],
   "e": "Ancaman nonmiliter mencakup bidang ideologi, politik, ekonomi, sosial budaya, serta teknologi dan informasi."
  },
  {
   "id": "bela-08",
   "m": "bela",
   "q": "Anda menemukan tas tanpa pemilik di ruang tunggu layanan kantor. Tindakan yang paling tepat adalah ....",
   "c": "Menjauhkan pengunjung dari area itu dan segera melapor kepada petugas keamanan",
   "w": [
    "Membukanya untuk mencari identitas pemilik",
    "Memindahkannya ke ruang lain agar tidak mengganggu",
    "Membiarkannya karena mungkin milik pengunjung",
    "Mengumumkannya lewat media sosial kantor"
   ],
   "e": "Keselamatan lingkungan didahulukan. Tindakan sesuai peran adalah mengamankan area dan melapor."
  },
  {
   "id": "bind-01",
   "m": "bind",
   "q": "Penulisan kata yang sesuai dengan kaidah baku adalah ....",
   "c": "praktik",
   "w": [
    "praktek",
    "apotik",
    "nasehat",
    "resiko"
   ],
   "e": "Bentuk baku: praktik, apotek, nasihat, risiko."
  },
  {
   "id": "bind-02",
   "m": "bind",
   "q": "Kedudukan bahasa Indonesia sebagai bahasa negara ditetapkan dalam ....",
   "c": "Pasal 36 UUD 1945",
   "w": [
    "Pasal 35 UUD 1945",
    "Pasal 36A UUD 1945",
    "Pasal 36B UUD 1945",
    "Pasal 37 UUD 1945"
   ],
   "e": "Pasal 36: Bahasa negara ialah Bahasa Indonesia. Pasal 35 bendera, 36A lambang negara, 36B lagu kebangsaan."
  },
  {
   "id": "bind-03",
   "m": "bind",
   "q": "Penulisan kata depan di yang benar terdapat pada kalimat ....",
   "c": "Buku itu ditaruh di atas meja.",
   "w": [
    "Kami berangkat dipagi hari.",
    "Ia tinggal disini sejak kecil.",
    "Pintu kelas itu di buka oleh petugas.",
    "Surat itu di kirim ke Bandung."
   ],
   "e": "Di sebagai kata depan ditulis terpisah (di atas). Awalan di- ditulis serangkai (dibuka, dikirim). Di pagi hari dan di sini ditulis terpisah."
  },
  {
   "id": "bind-04",
   "m": "bind",
   "q": "Penggunaan huruf kapital yang tepat terdapat pada kalimat ....",
   "c": "Kami berlibur ke Pulau Lombok pada bulan Agustus.",
   "w": [
    "Dia lulusan Universitas gadjah mada.",
    "Rumah kami berada di sebelah Timur sekolah.",
    "Ayah bertanya, \"Kapan Kamu pulang?\"",
    "Adik membeli buku di toko Buku Sentosa kemarin."
   ],
   "e": "Nama geografi dan nama bulan diawali huruf kapital. Arah mata angin dan kata ganti kamu tidak dikapitalkan di tengah kalimat."
  },
  {
   "id": "bind-05",
   "m": "bind",
   "q": "Kalimat yang efektif adalah ....",
   "c": "Rapat dimulai pukul 09.00 di ruang utama.",
   "w": [
    "Para hadirin sekalian dimohon berdiri.",
    "Dia naik ke atas panggung.",
    "Demi untuk kemajuan bangsa, kita bekerja keras.",
    "Harga-harga barang-barang itu naik."
   ],
   "e": "Opsi lain mengandung pleonasme atau pengulangan: para hadirin sekalian, naik ke atas, demi untuk, harga-harga barang-barang."
  },
  {
   "id": "bind-06",
   "m": "bind",
   "q": "Bacalah teks berikut.\n\nKebiasaan membaca tidak tumbuh karena imbauan, melainkan karena kemudahan. Di desa yang perpustakaannya buka sampai sore, anak-anak mampir membaca sepulang sekolah. Di desa yang bukunya hanya ada di kota kecamatan, kebiasaan itu nyaris tidak terbentuk.\n\nIde pokok paragraf tersebut adalah ....",
   "c": "Kemudahan mengakses buku menumbuhkan kebiasaan membaca.",
   "w": [
    "Imbauan pemerintah efektif menumbuhkan minat baca.",
    "Anak desa lebih rajin membaca daripada anak kota.",
    "Perpustakaan harus dibuka sampai malam.",
    "Buku bacaan di kota kecamatan terlalu mahal."
   ],
   "e": "Dua contoh desa dipakai untuk mendukung satu gagasan: kemudahan akses menumbuhkan kebiasaan. Opsi lain menambahkan hal yang tidak ada di teks."
  },
  {
   "id": "bind-07",
   "m": "bind",
   "q": "Penggunaan bahasa Indonesia pada surat dinas dan dokumen resmi pemerintah merupakan wujud fungsi bahasa Indonesia sebagai ....",
   "c": "bahasa resmi kenegaraan",
   "w": [
    "lambang kebanggaan nasional",
    "alat pemersatu suku bangsa",
    "identitas budaya daerah",
    "bahasa persatuan pemuda"
   ],
   "e": "Pemakaian dalam urusan pemerintahan termasuk fungsi bahasa negara, yaitu bahasa resmi kenegaraan."
  },
  {
   "id": "bind-08",
   "m": "bind",
   "q": "Daftar kata yang seluruhnya baku adalah ....",
   "c": "izin, jadwal, kuitansi, atlet",
   "w": [
    "ijin, jadual, kwitansi, atlit",
    "izin, jadual, kuitansi, atlet",
    "ijin, jadwal, kwitansi, atlet",
    "izin, jadwal, kwitansi, atlit"
   ],
   "e": "Bentuk baku: izin, jadwal, kuitansi, atlet. Setiap pengecoh memuat setidaknya satu bentuk tidak baku."
  }
 ],
 "kartu": [
  {
   "m": "kons",
   "f": "Sidang pertama BPUPKI dan tiga pembicara dasar negara",
   "b": "29 Mei sampai 1 Juni 1945. Yamin (29 Mei), Soepomo (31 Mei), Soekarno (1 Juni)."
  },
  {
   "m": "kons",
   "f": "Piagam Jakarta",
   "b": "Hasil Panitia Sembilan, 22 Juni 1945. Rumusan final ditetapkan PPKI 18 Agustus 1945."
  },
  {
   "m": "kons",
   "f": "Pasal 1 UUD 1945, tiga ayat",
   "b": "Ayat 1 negara kesatuan berbentuk republik. Ayat 2 kedaulatan di tangan rakyat. Ayat 3 negara hukum."
  },
  {
   "m": "kons",
   "f": "Amandemen UUD 1945: tahun dan isi pokok",
   "b": "1999 masa jabatan presiden. 2000 HAM dan pemerintahan daerah. 2001 MK, pilpres langsung, DPD. 2002 DPA dihapus, anggaran pendidikan 20 persen."
  },
  {
   "m": "kons",
   "f": "Pasal 37 ayat 5",
   "b": "Bentuk NKRI tidak dapat dilakukan perubahan."
  },
  {
   "m": "kons",
   "f": "Hierarki peraturan (UU 12/2011 Pasal 7)",
   "b": "UUD 1945, TAP MPR, UU atau Perppu, PP, Perpres, Perda provinsi, Perda kabupaten atau kota."
  },
  {
   "m": "kons",
   "f": "Asal Bhinneka Tunggal Ika",
   "b": "Kakawin Sutasoma, Mpu Tantular, Majapahit. Semboyan lambang negara (Pasal 36A)."
  },
  {
   "m": "nas",
   "f": "Budi Utomo",
   "b": "20 Mei 1908. Hari Kebangkitan Nasional."
  },
  {
   "m": "nas",
   "f": "Tiga Serangkai dan organisasinya",
   "b": "Douwes Dekker, Cipto Mangunkusumo, Suwardi Suryaningrat. Indische Partij, 1912."
  },
  {
   "m": "nas",
   "f": "Sumpah Pemuda",
   "b": "27 sampai 28 Oktober 1928, Kongres Pemuda II. Indonesia Raya pertama kali diperdengarkan."
  },
  {
   "m": "nas",
   "f": "Urutan perundingan Indonesia dan Belanda",
   "b": "Linggarjati 1946, Renville 1948, Roem-Royen 1949, KMB 1949."
  },
  {
   "m": "nas",
   "f": "Serangan Umum 1 Maret",
   "b": "1949, Yogyakarta. Membuktikan kepada dunia bahwa Republik Indonesia masih ada."
  },
  {
   "m": "nas",
   "f": "Pengakuan kedaulatan",
   "b": "27 Desember 1949 lewat KMB. Kembali ke negara kesatuan 17 Agustus 1950."
  },
  {
   "m": "nas",
   "f": "Deklarasi Djuanda",
   "b": "13 Desember 1957. Laut antarpulau adalah wilayah Indonesia. Diakui UNCLOS 1982."
  },
  {
   "m": "nas",
   "f": "Identitas nasional dan undang-undangnya",
   "b": "Bahasa, bendera, lambang negara, lagu kebangsaan. UU 24/2009."
  },
  {
   "m": "int",
   "f": "Batas waktu pelaporan gratifikasi ke KPK",
   "b": "30 hari kerja sejak diterima."
  },
  {
   "m": "int",
   "f": "Tujuh nilai BerAKHLAK",
   "b": "Berorientasi Pelayanan, Akuntabel, Kompeten, Harmonis, Loyal, Adaptif, Kolaboratif."
  },
  {
   "m": "int",
   "f": "Sembilan nilai antikorupsi KPK",
   "b": "Jujur, peduli, mandiri, disiplin, tanggung jawab, kerja keras, sederhana, berani, adil."
  },
  {
   "m": "int",
   "f": "Tujuh kelompok tindak pidana korupsi",
   "b": "Kerugian keuangan negara, suap, penggelapan dalam jabatan, pemerasan, perbuatan curang, benturan kepentingan dalam pengadaan, gratifikasi."
  },
  {
   "m": "int",
   "f": "Undang-undang ASN yang berlaku",
   "b": "UU 20/2023, menggantikan UU 5/2014. ASN terdiri dari PNS dan PPPK."
  },
  {
   "m": "int",
   "f": "Sistem merit",
   "b": "Manajemen ASN berdasar kualifikasi, kompetensi, dan kinerja secara adil tanpa diskriminasi."
  },
  {
   "m": "bela",
   "f": "Dasar hukum bela negara",
   "b": "Pasal 27 ayat 3 UUD 1945. Pertahanan semesta Pasal 30. UU 3/2002 dan UU 23/2019."
  },
  {
   "m": "bela",
   "f": "Lima nilai dasar bela negara",
   "b": "Cinta tanah air, sadar berbangsa dan bernegara, yakin Pancasila, rela berkorban, kemampuan awal bela negara."
  },
  {
   "m": "bela",
   "f": "Empat bentuk bela negara (UU 3/2002 Pasal 9)",
   "b": "Pendidikan kewarganegaraan, pelatihan dasar kemiliteran, pengabdian sebagai TNI, pengabdian sesuai profesi."
  },
  {
   "m": "bela",
   "f": "Trigatra dan Pancagatra",
   "b": "Trigatra: geografi, kekayaan alam, kependudukan. Pancagatra: ideologi, politik, ekonomi, sosial budaya, hankam."
  },
  {
   "m": "bela",
   "f": "Komponen pertahanan negara",
   "b": "Utama: TNI. Lalu komponen cadangan dan komponen pendukung."
  },
  {
   "m": "bela",
   "f": "Hari Bela Negara",
   "b": "19 Desember, mengacu pada PDRI 1948 (Keppres 28/2006)."
  },
  {
   "m": "bind",
   "f": "Bahasa negara dan bahasa nasional",
   "b": "Bahasa negara: Pasal 36 UUD 1945. Bahasa nasional: sejak Sumpah Pemuda 1928."
  },
  {
   "m": "bind",
   "f": "Bentuk baku yang sering keliru",
   "b": "analisis, apotek, atlet, izin, jadwal, kuitansi, napas, nasihat, praktik, risiko, silakan."
  },
  {
   "m": "bind",
   "f": "Penulisan di",
   "b": "Kata depan terpisah (di rumah). Awalan serangkai (dibaca)."
  },
  {
   "m": "bind",
   "f": "Contoh pleonasme",
   "b": "Naik ke atas, para hadirin sekalian, demi untuk, maju ke depan."
  },
  {
   "m": "bind",
   "f": "Cara menguji kesimpulan teks",
   "b": "Harus didukung data teks. Tolak fakta tambahan dan generalisasi berlebihan."
  }
 ]
};

/* ------------------------------------------------------------------ */
/* Titik masuk web app                                                 */
/* ------------------------------------------------------------------ */
function doGet(e) {
  var aksi = e && e.parameter && e.parameter.action;
  if (aksi === 'bank') return json_(ambilBank_());
  return json_({ ok: true, nama: 'Belajar TWK 2026 API', petunjuk: 'Tambahkan ?action=bank untuk melihat bank soal.' });
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  var dikunci = false;
  try {
    lock.waitLock(25000);
    dikunci = true;
    var d = JSON.parse(e.postData.contents);
    var salah = validasi_(d);
    if (salah) return json_({ ok: false, error: salah });

    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var hasil = ss.getSheetByName(SH.hasil);
    var jaw = ss.getSheetByName(SH.jawaban);
    if (!hasil || !jaw) return json_({ ok: false, error: 'Tab Hasil atau Jawaban belum ada. Jalankan setup().' });

    var last = hasil.getLastRow();
    if (last > 1) {
      var ids = hasil.getRange(2, 1, last - 1, 1).getValues();
      for (var i = 0; i < ids.length; i++) {
        if (String(ids[i][0]) === d.rid) return json_({ ok: true, dup: true });
      }
    }

    var sekarang = new Date();
    var skor = d.benar * 5;
    var status;
    if (d.mode === 'simulasi') {
      status = d.n === SIM_N ? (skor >= AMBANG ? 'Di atas ambang' : 'Di bawah ambang') : 'Simulasi tidak penuh';
    } else {
      status = 'Latihan';
    }
    var nama = aman_(d.nama, 60), kelas = aman_(d.kelas, 40), pid = aman_(d.pid, 40);

    hasil.getRange(last + 1, 1, 1, H_HASIL.length).setValues([[
      d.rid, sekarang, pid, nama, kelas, d.mode, aman_(d.mk, 20), d.benar, d.n, skor, d.durasi || 0, status
    ]]);
    var baris = d.jaw.map(function (j) {
      return [d.rid, sekarang, pid, nama, aman_(j[0], 40), j[1] ? 1 : 0, aman_(j[2], 20)];
    });
    jaw.getRange(jaw.getLastRow() + 1, 1, baris.length, H_JAWAB.length).setValues(baris);
    return json_({ ok: true });
  } catch (err) {
    return json_({ ok: false, error: String(err) });
  } finally {
    if (dikunci) { try { lock.releaseLock(); } catch (x) { } }
  }
}

function validasi_(d) {
  if (!d || typeof d !== 'object') return 'Data kosong';
  if (typeof d.rid !== 'string' || d.rid.length < 3 || d.rid.length > 40) return 'rid tidak valid';
  if (typeof d.pid !== 'string' || d.pid.length < 3 || d.pid.length > 40) return 'pid tidak valid';
  if (typeof d.nama !== 'string' || d.nama.trim().length < 2 || d.nama.length > 60) return 'nama tidak valid';
  if (d.kelas != null && (typeof d.kelas !== 'string' || d.kelas.length > 40)) return 'kelas tidak valid';
  if (d.mode !== 'simulasi' && d.mode !== 'latihan') return 'mode tidak valid';
  if (typeof d.n !== 'number' || d.n < 1 || d.n > 60 || d.n % 1 !== 0) return 'jumlah soal tidak valid';
  if (typeof d.benar !== 'number' || d.benar < 0 || d.benar > d.n || d.benar % 1 !== 0) return 'jumlah benar tidak valid';
  if (!Array.isArray(d.jaw) || d.jaw.length < 1 || d.jaw.length > 60) return 'daftar jawaban tidak valid';
  for (var i = 0; i < d.jaw.length; i++) {
    var j = d.jaw[i];
    if (!Array.isArray(j) || typeof j[0] !== 'string' || j[0].length > 40) return 'jawaban tidak valid';
  }
  return '';
}

/* ------------------------------------------------------------------ */
/* Bank soal                                                           */
/* ------------------------------------------------------------------ */
function ambilBank_() {
  var cache = CacheService.getScriptCache();
  var hit = cache.get('bank');
  if (hit) return JSON.parse(hit);
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var out = {
    ok: true,
    soal: bacaSoal_(ss).soal,
    kartu: bacaKartu_(ss),
    dibuat: new Date().getTime()
  };
  var teks = JSON.stringify(out);
  if (teks.length < 90000) cache.put('bank', teks, 300);
  return out;
}

function kunciMateri_(v) {
  var t = String(v == null ? '' : v).trim().toLowerCase();
  if (!t) return '';
  for (var i = 0; i < MATERI.length; i++) {
    if (t === MATERI[i][0] || t === MATERI[i][1].toLowerCase()) return MATERI[i][0];
  }
  return '';
}

function aktif_(v) {
  if (v === false) return false;
  var t = String(v == null ? '' : v).trim().toLowerCase();
  return !(t === 'false' || t === 'tidak' || t === 'nonaktif' || t === '0');
}

function bacaSoal_(ss) {
  var sh = ss.getSheetByName(SH.soal);
  var soal = [], masalah = [];
  if (!sh) return { soal: soal, masalah: ['Tab "Soal" tidak ditemukan.'] };
  var rows = bacaBaris_(sh);
  for (var i = 0; i < rows.length; i++) {
    var r = rows[i], no = i + 2;
    var kosong = true;
    for (var k = 0; k < r.length; k++) { if (String(r[k]).trim() !== '') { kosong = false; break; } }
    if (kosong || !aktif_(r[9])) continue;
    var id = String(r[0]).trim() || ('R' + no);
    var m = kunciMateri_(r[1]);
    var q = String(r[2]).trim(), c = String(r[3]).trim(), e = String(r[8]).trim();
    var w = [];
    for (var x = 4; x <= 7; x++) { var t = String(r[x]).trim(); if (t) w.push(t); }
    if (!m) { masalah.push('Baris ' + no + ': materi "' + r[1] + '" tidak dikenal.'); continue; }
    if (!q) { masalah.push('Baris ' + no + ': kolom soal kosong.'); continue; }
    if (!c) { masalah.push('Baris ' + no + ': jawaban benar kosong.'); continue; }
    if (w.length < 2) { masalah.push('Baris ' + no + ': butuh minimal 2 pengecoh.'); continue; }
    soal.push({ id: id, m: m, q: q, c: c, w: w, e: e });
  }
  return { soal: soal, masalah: masalah };
}

function bacaKartu_(ss) {
  var sh = ss.getSheetByName(SH.kartu);
  var kartu = [];
  if (!sh) return kartu;
  var rows = bacaBaris_(sh);
  for (var i = 0; i < rows.length; i++) {
    var r = rows[i];
    var m = kunciMateri_(r[0]), f = String(r[1]).trim(), b = String(r[2]).trim();
    if (!m || !f || !b || !aktif_(r[3])) continue;
    kartu.push({ m: m, f: f, b: b });
  }
  return kartu;
}

function bacaBaris_(sh) {
  var last = sh.getLastRow(), kol = sh.getLastColumn();
  if (last < 2 || kol < 1) return [];
  return sh.getRange(2, 1, last - 1, kol).getValues();
}

/* ------------------------------------------------------------------ */
/* Rekap                                                               */
/* ------------------------------------------------------------------ */
function perbaruiRekap() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var hasil = bacaBaris_(ss.getSheetByName(SH.hasil));
  var jaw = bacaBaris_(ss.getSheetByName(SH.jawaban));
  tulisRekapPeserta_(ss, hasil, jaw);
  tulisButir_(ss, jaw);
}

function tulisRekapPeserta_(ss, hasil, jaw) {
  var P = {}, urut = [];
  var i, p;
  for (i = 0; i < hasil.length; i++) {
    var r = hasil[i], pid = String(r[2]);
    if (!pid) continue;
    p = P[pid];
    if (!p) { p = P[pid] = { nama: '', kelas: '', sims: [], lat: 0, last: null, mat: {} }; urut.push(pid); }
    p.nama = String(r[3]); p.kelas = String(r[4]);
    if (r[5] === 'simulasi') {
      var n = Number(r[8]) || 0, b = Number(r[7]) || 0;
      p.sims.push(n > 0 ? Math.round(b / n * SIM_MAKS) : 0);
    } else {
      p.lat++;
    }
    p.last = r[1];
  }
  for (i = 0; i < jaw.length; i++) {
    var q = P[String(jaw[i][2])];
    if (!q) continue;
    var mk = String(jaw[i][6]);
    var a = q.mat[mk] || (q.mat[mk] = [0, 0]);
    a[1]++; if (Number(jaw[i][5]) === 1) a[0]++;
  }

  var kepala = ['Nama', 'Kelas', 'Simulasi', 'Skor terakhir (maks 150)', 'Skor tertinggi', 'Rata-rata skor', 'Perubahan sejak simulasi pertama', 'Status terakhir', 'Latihan', 'Terakhir aktif'];
  MATERI.forEach(function (m) { kepala.push('Akurasi % ' + m[1]); });

  var daftar = urut.map(function (id) { return P[id]; });
  daftar.sort(function (x, y) {
    return (x.kelas || '').localeCompare(y.kelas || '') || (x.nama || '').localeCompare(y.nama || '');
  });

  var data = [], warna = [];
  daftar.forEach(function (d) {
    var s = d.sims, terakhir = s.length ? s[s.length - 1] : '';
    var tertinggi = s.length ? Math.max.apply(null, s) : '';
    var rata = s.length ? Math.round(s.reduce(function (a, c) { return a + c; }, 0) / s.length) : '';
    var ubah = s.length > 1 ? terakhir - s[0] : '';
    var status = s.length ? (terakhir >= AMBANG ? 'Di atas ambang' : 'Di bawah ambang') : 'Belum simulasi';
    var baris = [d.nama, d.kelas, s.length, terakhir, tertinggi, rata, ubah, status, d.lat, d.last];
    var warnaBaris = new Array(kepala.length);
    for (var z = 0; z < warnaBaris.length; z++) warnaBaris[z] = null;
    if (s.length && terakhir < AMBANG) warnaBaris[3] = '#fbe7e5';
    MATERI.forEach(function (m, idx) {
      var a = d.mat[m[0]];
      var persen = a && a[1] ? Math.round(a[0] / a[1] * 100) : '';
      baris.push(persen);
      if (persen !== '' && persen < 60) warnaBaris[10 + idx] = '#fbe7e5';
    });
    data.push(baris); warna.push(warnaBaris);
  });

  var sh = ss.getSheetByName(SH.rekap) || ss.insertSheet(SH.rekap);
  sh.clear();
  sh.getRange(1, 1, 1, kepala.length).setValues([kepala]).setFontWeight('bold').setBackground('#e4e9f1').setWrap(true);
  if (data.length) {
    sh.getRange(2, 1, data.length, kepala.length).setValues(data);
    sh.getRange(2, 1, data.length, kepala.length).setBackgrounds(warna.map(function (w) { return w.map(function (c) { return c || '#ffffff'; }); }));
    sh.getRange(2, 10, data.length, 1).setNumberFormat('dd/MM/yyyy HH:mm');
  }
  sh.setFrozenRows(1);
  sh.getRange(1, 1).setNote('Diperbarui ' + new Date().toLocaleString() + '. Skor simulasi dinormalkan ke skala 150. Merah: di bawah ambang 65 atau akurasi materi di bawah 60%.');
}

function tulisButir_(ss, jaw) {
  var B = {};
  jaw.forEach(function (r) {
    var id = String(r[4]);
    if (!id) return;
    var x = B[id] || (B[id] = { id: id, m: String(r[6]), n: 0, b: 0 });
    x.n++; if (Number(r[5]) === 1) x.b++;
  });
  var teks = {};
  var soalSheet = ss.getSheetByName(SH.soal);
  if (soalSheet) {
    bacaBaris_(soalSheet).forEach(function (r, i) {
      var id = String(r[0]).trim() || ('R' + (i + 2));
      teks[id] = String(r[2]).replace(/\s+/g, ' ').slice(0, 140);
    });
  }
  var namaMateri = {};
  MATERI.forEach(function (m) { namaMateri[m[0]] = m[1]; });
  var list = Object.keys(B).map(function (k) { return B[k]; });
  list.sort(function (a, b) { return (a.b / a.n) - (b.b / b.n) || b.n - a.n; });
  var data = list.map(function (x) {
    return [x.id, namaMateri[x.m] || x.m, teks[x.id] || '(soal sudah tidak ada di tab Soal)', x.n, x.b, Math.round(x.b / x.n * 100)];
  });
  var kepala = ['ID', 'Materi', 'Soal (cuplikan)', 'Dijawab', 'Benar', '% benar'];
  var sh = ss.getSheetByName(SH.butir) || ss.insertSheet(SH.butir);
  sh.clear();
  sh.getRange(1, 1, 1, kepala.length).setValues([kepala]).setFontWeight('bold').setBackground('#e4e9f1');
  if (data.length) sh.getRange(2, 1, data.length, kepala.length).setValues(data);
  sh.setFrozenRows(1);
  sh.getRange(1, 1).setNote('Diurutkan dari soal yang paling sering salah. Soal dengan % benar rendah layak dibahas di kelas atau dicek kuncinya.');
}

/* ------------------------------------------------------------------ */
/* Pemasangan dan menu                                                 */
/* ------------------------------------------------------------------ */
function setup() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var namaMateri = MATERI.map(function (m) { return m[1]; });

  var soalRows = SEED.soal.map(function (s) {
    var w = s.w.slice(0, 4); while (w.length < 4) w.push('');
    return [s.id, ambilNama_(s.m), s.q, s.c, w[0], w[1], w[2], w[3], s.e, true];
  });
  var kartuRows = SEED.kartu.map(function (k) { return [ambilNama_(k.m), k.f, k.b, true]; });

  var shSoal = siapkanTab_(ss, SH.soal, H_SOAL, soalRows);
  var shKartu = siapkanTab_(ss, SH.kartu, H_KARTU, kartuRows);
  siapkanTab_(ss, SH.hasil, H_HASIL, []);
  siapkanTab_(ss, SH.jawaban, H_JAWAB, []);

  var dvMateri = SpreadsheetApp.newDataValidation().requireValueInList(namaMateri, true).setAllowInvalid(false).build();
  var dvCek = SpreadsheetApp.newDataValidation().requireCheckbox().build();
  shSoal.getRange(2, 2, 998, 1).setDataValidation(dvMateri);
  shSoal.getRange(2, 10, 998, 1).setDataValidation(dvCek);
  shKartu.getRange(2, 1, 998, 1).setDataValidation(dvMateri);
  shKartu.getRange(2, 4, 998, 1).setDataValidation(dvCek);
  shSoal.setColumnWidth(3, 420); shSoal.setColumnWidth(9, 420);
  [4, 5, 6, 7, 8].forEach(function (c) { shSoal.setColumnWidth(c, 220); });
  shSoal.getRange(2, 1, 998, 9).setWrap(true).setVerticalAlignment('top');
  shKartu.setColumnWidth(1, 200); shKartu.setColumnWidth(2, 380); shKartu.setColumnWidth(3, 380);
  shKartu.getRange(2, 1, 998, 3).setWrap(true).setVerticalAlignment('top');

  perbaruiRekap();

  var urut = [SH.soal, SH.kartu, SH.rekap, SH.butir, SH.hasil, SH.jawaban];
  urut.forEach(function (n, i) {
    var s = ss.getSheetByName(n);
    if (s) { ss.setActiveSheet(s); ss.moveActiveSheet(i + 1); }
  });
  ['Sheet1', 'Sheet 1', 'Lembar1', 'Lembar 1'].forEach(function (n) {
    var s = ss.getSheetByName(n);
    if (s && s.getLastRow() === 0 && ss.getSheets().length > 1) ss.deleteSheet(s);
  });

  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === 'perbaruiRekap') ScriptApp.deleteTrigger(t);
  });
  ScriptApp.newTrigger('perbaruiRekap').timeBased().everyMinutes(10).create();

  tampilkan_('Sheet siap. Soal dan kartu awal sudah diisi, dan rekap akan diperbarui tiap 10 menit.\n\nLangkah berikutnya: Terapkan > Deployment baru > Aplikasi web (jalankan sebagai: Saya, akses: Siapa saja), lalu salin alamat berakhiran /exec ke file config.js aplikasi.');
}

function ambilNama_(kunci) {
  for (var i = 0; i < MATERI.length; i++) if (MATERI[i][0] === kunci) return MATERI[i][1];
  return kunci;
}

function siapkanTab_(ss, nama, kepala, baris) {
  var sh = ss.getSheetByName(nama);
  if (!sh) sh = ss.insertSheet(nama);
  if (sh.getLastRow() === 0) {
    sh.getRange(1, 1, 1, kepala.length).setValues([kepala]).setFontWeight('bold').setBackground('#e4e9f1');
    sh.setFrozenRows(1);
    if (baris.length) sh.getRange(2, 1, baris.length, kepala.length).setValues(baris);
  }
  return sh;
}

function periksaSoal() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var r = bacaSoal_(ss);
  var kartu = bacaKartu_(ss);
  var per = {};
  r.soal.forEach(function (s) { per[s.m] = (per[s.m] || 0) + 1; });
  var ringkas = MATERI.map(function (m) { return m[1] + ': ' + (per[m[0]] || 0) + ' soal'; }).join('\n');
  var pesan = r.soal.length + ' soal aktif dan ' + kartu.length + ' kartu aktif.\n\n' + ringkas;
  var kurang = MATERI.filter(function (m) { return (per[m[0]] || 0) < 6; });
  if (kurang.length) pesan += '\n\nCatatan: simulasi memakai 6 soal per materi. Materi dengan kurang dari 6 soal akan diisi dari materi lain.';
  pesan += r.masalah.length ? '\n\nBaris yang dilewati:\n' + r.masalah.slice(0, 15).join('\n') : '\n\nSemua baris terbaca dengan benar.';
  CacheService.getScriptCache().remove('bank');
  tampilkan_(pesan);
}

function perbaruiRekapMenu() {
  perbaruiRekap();
  tampilkan_('Rekap dan analisis butir soal sudah diperbarui.');
}

function onOpen() {
  try {
    SpreadsheetApp.getUi().createMenu('Belajar TWK')
      .addItem('Siapkan sheet (setup)', 'setup')
      .addItem('Periksa soal', 'periksaSoal')
      .addItem('Perbarui rekap sekarang', 'perbaruiRekapMenu')
      .addToUi();
  } catch (e) { }
}

function onEdit(e) {
  try { CacheService.getScriptCache().remove('bank'); } catch (x) { }
}

/* ------------------------------------------------------------------ */
/* Pembantu                                                            */
/* ------------------------------------------------------------------ */
function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

// Memotong teks dan mencegah rumus: sel yang diawali = + - @ dibuat menjadi teks biasa.
function aman_(v, maks) {
  var t = String(v == null ? '' : v).replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, maks);
  if (/^[=+\-@]/.test(t)) t = "'" + t;
  return t;
}

function tampilkan_(pesan) {
  try { SpreadsheetApp.getUi().alert(pesan); } catch (e) { Logger.log(pesan); }
}
