import type { NamaGambar } from "./gambar";

/* Isi halaman /tutorial. Tulisan mengikuti label tombol di aplikasi; screenshot memakai data contoh. */

export type PeranId = "owner" | "finance" | "admin" | "qc" | "petugas";

export const DAFTAR_PERAN: { id: PeranId; label: string }[] = [
  { id: "owner", label: "Owner" },
  { id: "finance", label: "Finance" },
  { id: "admin", label: "Super Admin" },
  { id: "qc", label: "Kepala Produksi / QC" },
  { id: "petugas", label: "Petugas Lapangan" },
];

const SEMUA: PeranId[] = ["owner", "finance", "admin", "qc", "petugas"];

export type Tugas = {
  judul: string;
  /** Kosong berarti untuk semua jabatan yang melihat menu ini. */
  peran?: PeranId[];
  pengantar?: string;
  langkah?: string[];
  gambar?: NamaGambar;
  keterangan?: string;
  catatan?: string;
};

export type Bab = {
  slug: string;
  judul: string;
  kelompok: "Mulai" | "Penerimaan" | "Produksi" | "Warehouse" | "Niaga" | "Laporan" | "Lainnya" | "Admin" | "Bantuan";
  ringkas: string;
  peran: PeranId[];
  /** Alamat menu di aplikasi. */
  menu?: string;
  tugas: Tugas[];
};

export const ALUR = ["Tally", "Persetujuan", "Pembelian", "Produksi", "Warehouse", "Penjualan", "Keuangan", "Laporan"];

export type LangkahAlur = { peran: PeranId; menu: string; slug: string; kerja: string };

/* Satu putaran dari beli ikan sampai uang masuk, supaya terlihat kapan tugas pindah jabatan. */
export const ALUR_CONTOH: LangkahAlur[] = [
  { peran: "petugas", menu: "Tally", slug: "mutu", kerja: "Ikan datang. Pilih nelayan atau pemasoknya, isi berat timbang, terus tekan Catat penerimaan. Nggak perlu nunggu PO. Sistem bikin lot." },
  { peran: "qc", menu: "Tally", slug: "mutu", kerja: "Tekan Grading, terus isi grade sama beratnya (satu lot bisa beberapa grade). Ikan gugur atau bau ditandai Tahan." },
  { peran: "admin", menu: "Tally", slug: "mutu", kerja: "Tekan Ajukan pembelian, isi harga per kg tiap grade, terus tekan Ajukan untuk disetujui." },
  { peran: "finance", menu: "Persetujuan", slug: "persetujuan", kerja: "Cek rincian per grade, nota, dan harganya, terus tekan Sudah diperiksa." },
  { peran: "owner", menu: "Persetujuan", slug: "persetujuan", kerja: "Tekan Setujui. Kode PO-nya terbit di sini, dan PO udah boleh dibayar." },
  { peran: "finance", menu: "Pembelian", slug: "pembelian", kerja: "Catat pembayaran ke pemasok, terus lampirin bukti transfer." },
  { peran: "petugas", menu: "Jual loin", slug: "produksi", kerja: "Mulai Produksi (dari Jual loin atau langsung dari lot di Ringkasan Penerimaan): pilih proyek, cek berat lot-nya. Isi berat loin per grade, isi komponen, terus tekan Selesaikan produksi." },
  { peran: "qc", menu: "Jual loin", slug: "produksi", kerja: "Cocokin timbangan, jelasin selisihnya, terus tekan Tandai sudah diperiksa (QC)." },
  { peran: "owner", menu: "Jual loin", slug: "produksi", kerja: "Tekan Setujui produksi (Owner)." },
  { peran: "petugas", menu: "Gudang Dingin", slug: "gudang", kerja: "Hasil yg disetujui masuk stok sendiri. Pindahin ke ruangannya di Gudang Dingin." },
  { peran: "admin", menu: "Penjualan", slug: "penjualan", kerja: "Bikin pesanan dari stok yang ada." },
  { peran: "petugas", menu: "Penjualan", slug: "penjualan", kerja: "Timbang pas kirim, terus tekan Kirim pesanan. Stok berkurang." },
  { peran: "finance", menu: "Penjualan", slug: "penjualan", kerja: "Terbitin invoice, terus catat uang masuk pas pembeli bayar." },
  { peran: "finance", menu: "Keuangan", slug: "keuangan", kerja: "Catat biaya proyek, lampirin nota, terus tekan Ajukan ke Owner." },
  { peran: "owner", menu: "Keuangan", slug: "keuangan", kerja: "Setujui biayanya. Biaya masuk buku kas." },
  { peran: "owner", menu: "Laporan dan Rincian Proyek", slug: "siklus", kerja: "Baca laba rugi, terus tutup proyek kalau semuanya udah beres." },
];

export const ISTILAH: [string, string][] = [
  ["PO", "Pesanan beli ikan ke pemasok."],
  ["Lot", "Satu kelompok ikan yang diterima dari satu PO. Satu PO bisa jadi beberapa lot."],
  ["Loin", "Potongan daging tuna hasil produksi. Biasanya yang dicatat berat totalnya per grade, tapi boleh juga ditimbang per potong."],
  ["Proyek", "Satu batch atau satu bongkaran, dari beli ikan sampai uang masuk. Isinya boleh beberapa PO. Laba rugi dihitung per proyek. Kodenya SIK/YY/MM/DD/NNN, misalnya SIK/26/11/20/001."],
  ["Kode", "Semua kode bentuknya XXX/YY/MM/DD/NNN: jenisnya (PRD, LOT, PO, PJ, INV, dll), tanggal catatannya (tahun/bulan/tanggal), terus nomor urut. Nomor urutnya mulai lagi dari 001 tiap bulan."],
  ["Nota menyusul", "PO yang diajukan pas notanya belum ada. Penerimaan dan produksi tetap jalan. Notanya dilampirkan belakangan sama jabatan yang dipilih admin."],
  ["Grade", "Kelas mutu, ada dua macam. Grade tuna utuh (AB, C, D) dipakai waktu penerimaan buat harga ke nelayan. Grade loin dipakai di produksi, stok, dan penjualan: A-SO, B-SO, C-SO artinya pakai kulit, A-SL, B-SL, C-SL artinya tanpa kulit."],
  ["Neraca berat", "Perbandingan ikan masuk dengan loin, hasil samping, limbah, dan susut. Sisanya disebut selisih belum jelas."],
  ["ABF", "Ruang pembekuan cepat (air blast freezer)."],
  ["CS", "Cold storage, ruang simpan beku."],
  ["Titipan", "Barang punya pelanggan yang disimpan di gudang kita. Jasanya kita tagih."],
  ["Invoice", "Tagihan ke pembeli."],
  ["Piutang", "Tagihan yang belum dibayar pembeli."],
];

export const BAB: Bab[] = [
  {
    slug: "masuk",
    judul: "Masuk ke sistem",
    kelompok: "Mulai",
    ringkas: "Akunnya dibikin Owner atau Super Admin. Nanti dapat tautan, terus bikin kata sandi sendiri.",
    peran: SEMUA,
    tugas: [
      {
        judul: "Pertama kali: buat kata sandi",
        langkah: [
          "Buka tautan aktivasi yang dikirim lewat WhatsApp. Tautannya cuma berlaku 24 jam dan cuma bisa dipakai sekali.",
          "Isi Kata sandi baru, minimal 10 karakter.",
          "Ketik sekali lagi di Ulangi kata sandi.",
          "Tekan Simpan dan masuk.",
        ],
        gambar: "00-sandi",
        keterangan: "Form yang muncul pas tautan aktivasi dibuka.",
        catatan: "Kata sandinya nggak bisa dilihat pengelola akses, jadi simpan baik-baik.",
      },
      {
        judul: "Masuk sehari-hari",
        langkah: ["Buka erpkatalis.com.", "Isi Email dan Kata sandi.", "Tekan Masuk. Langsung dibawa ke Dashboard."],
        gambar: "00-login",
        keterangan: "Halaman masuk.",
      },
      {
        judul: "Pasang di HP kayak aplikasi",
        langkah: [
          "Android (Chrome): buka erpkatalis.com, masuk, tekan Menu di bawah, terus tekan Pasang aplikasi di HP ini. Kalau tombolnya nggak ada, tekan titik tiga di pojok kanan atas Chrome, terus Instal aplikasi.",
          "iPhone (Safari): buka erpkatalis.com di Safari, tekan tombol Bagikan, terus pilih Tambah ke Layar Utama.",
          "Ikon KATALIS muncul di layar utama. Bukanya dari situ, tampilannya penuh tanpa bilah browser.",
        ],
        catatan: "Aplikasinya tetap butuh internet buat ambil data terbaru. Isinya ikut update sendiri, nggak perlu pasang ulang.",
      },
      {
        judul: "Lupa kata sandi atau tautan kedaluwarsa",
        langkah: ["Hubungi Super Admin atau Owner.", "Minta dibikinin Tautan atur sandi dari menu Akses.", "Buka tautannya, terus bikin kata sandi baru."],
      },
    ],
  },
  {
    slug: "menu",
    judul: "Mengenal menu",
    kelompok: "Mulai",
    ringkas: "Menu yang muncul ikut jabatan masing-masing. Bisa lihat menu belum tentu boleh ngubah isinya. Tombol ubah cuma muncul buat yang berwenang.",
    peran: SEMUA,
    tugas: [
      {
        judul: "Di laptop",
        pengantar: "Menu ada di sebelah kiri, dibagi empat kategori besar ikut alur kerja: Penerimaan, Produksi, Warehouse, dan Niaga. Klik nama kategorinya buat buka dropdown. Isi pertamanya Ringkasan (dashboard kecil kategori itu), terus halaman-halaman kerjanya. Tekan Ctrl+B buat ngecilin menu jadi ikon. Tombol Keluar ada di kiri bawah.",
        gambar: "01-dashboard",
        keterangan: "Tampilan laptop: menu di kiri, isi halaman di kanan.",
      },
      {
        judul: "Di HP",
        pengantar: "Tab bawah isinya Dashboard plus ringkasan kategori (Penerimaan, Produksi, Niaga, ikut izin jabatan). Sisanya ada di tombol Menu, dikelompokin per kategori, lengkap sama kotak Cari menu dan tombol Keluar.",
        gambar: "20-hp-menu",
        keterangan: "Lembar Menu di HP Petugas Lapangan.",
      },
      {
        judul: "Berlaku di semua halaman",
        pengantar: "Tombol yang berisiko, kayak setuju, bayar, kirim, dan selesai, selalu minta konfirmasi kedua. Kalau ada yang salah, dikoreksi pakai alasan, dan semua perubahan kecatat. Data yang kecatat dobel bisa dihapus permanen (wajib alasan, kecatat di log hapus). Semua daftar urut dari yang terlama, 20 per halaman, dan pas dibuka langsung di halaman terakhir (data terbaru). Angka ditulis pakai titik buat ribuan dan koma buat desimal, misalnya 1.234,5 kg.",
      },
    ],
  },
  {
    slug: "dashboard",
    judul: "Dashboard",
    kelompok: "Mulai",
    ringkas: "Halaman pertama setelah masuk. Isinya kerjaan yang perlu diberesin hari ini plus ringkasan usaha.",
    peran: SEMUA,
    menu: "/dashboard",
    tugas: [
      {
        judul: "Dashboard owner",
        peran: ["owner"],
        pengantar: "Akun owner buat lihat dan nyetujuin, nggak ngisi data kerja. Semua menu bisa dibuka buat lihat laporan lengkap (ada tulisan Mode lihat di atasnya), kecuali Pengaturan. Dashboard-nya dibikin simpel: Perlu persetujuan Anda, saldo perusahaan, margin profit, balik modal (BEP), laporan hari ini, sisa kapasitas gudang, absensi hari ini, dan CCTV. Rincian lainnya (kas bulanan, proyek, foto timbangan, lampiran) ada di Lihat rincian lainnya.",
        langkah: [
          "Di Perlu persetujuan Anda, tekan tombolnya (misalnya Periksa atau Putuskan). Halamannya kebuka cuma buat nyetujuin atau nolak.",
          "Tekan link CCTV buat buka kameranya. Mau nambah atau ganti kamera? Tekan Atur di kotak CCTV.",
          "Saldo awal kas sama modal usaha bisa diisi sendiri lewat tombol Atur saldo awal dan Atur modal.",
          "Tekan foto timbangan buat liat ukuran penuhnya, atau Buka di invoice, kwitansi, bukti bayar buat liat berkasnya.",
        ],
        catatan: "Margin profit diitung dari proyek yg udah ada penjualannya. Balik modal diitung dari laba kotor semua proyek dibanding modal yg diisi admin. Saldo awal, modal, sama link CCTV diisi admin di Pengaturan, tab Dashboard owner.",
      },
      {
        judul: "Baca laporan harian",
        pengantar: "Paling atas ada laporan: ikan masuk, loin hasil produksi (plus persen hasilnya), stok siap jual, yg terjual, sama uang masuk. Yg muncul ikut izin jabatan masing-masing.",
        langkah: [
          "Pilih Hari ini, Kemarin, atau 7 hari.",
          "Ketuk salah satu kotak buat buka rinciannya.",
          "Tekan Bagikan buat kirim laporannya. Di HP langsung muncul menu Bagikan (pilih WhatsApp), di laptop teksnya disalin, tinggal tempel.",
        ],
        catatan: "Kalau browser nggak ngizinin nyalin otomatis, teksnya muncul di jendela kecil, salin dari situ.",
      },
      {
        judul: "Mengerjakan daftar Perlu tindakan Anda",
        pengantar: "Isinya transaksi yang lagi nunggu dikerjain, satu per satu. Yang mendesak ada di paling atas. Tiap jabatan cuma lihat yang bisa dia kerjain.",
        langkah: ["Baca baris paling atas.", "Tekan tombolnya, misalnya Periksa, Tagih, atau Putuskan.", "Halaman urusan itu langsung kebuka. Beresin di sana.", "Kalau ada yang terlipat, tekan Lihat lainnya."],
        gambar: "01-dashboard-tindakan",
        keterangan: "Daftar Perlu tindakan Anda punya Owner.",
      },
      {
        judul: "Membaca ringkasan",
        pengantar: "Di bawah daftar ada kas bulan ini, piutang, utang ke pemasok, stok, isi gudang per ruangan, arus kas enam bulan, dan laba rugi proyek terbaru. Ketuk angkanya buat buka rinciannya. Ringkasan yang muncul ikut izin jabatan masing-masing.",
        gambar: "20-hp-owner",
        keterangan: "Dashboard Owner di HP.",
      },
    ],
  },
  {
    slug: "pembelian",
    judul: "Pembelian",
    kelompok: "Penerimaan",
    ringkas: "PO yang udah diajukan dan terbit, bayar ke pemasok, nota, dan koreksi. PO-nya sendiri lahir dari penerimaan ikan di Tally.",
    peran: ["owner", "finance", "admin"],
    menu: "/pembelian",
    tugas: [
      {
        judul: "Membaca daftar PO",
        pengantar: "Tiap baris nunjukin berat, total, status persetujuan, dan status bayar. Yang masih nunggu persetujuan tulisannya Belum terbit, soalnya kode PO baru keluar waktu disetujui. Tekan Buka buat lihat rinciannya.",
        gambar: "02-pembelian",
        keterangan: "Daftar PO sama statusnya masing-masing.",
      },
      {
        judul: "Mencatat pembayaran ke pemasok",
        peran: ["owner", "finance"],
        langkah: ["Buka PO yang udah Disetujui.", "Di bagian Pembayaran, tekan Termin 1 (50%). Jumlah sama catatannya keisi sendiri, termasuk tanggal paling lambat termin 2.", "Cek Tanggal, terus tekan Catat pembayaran.", "Tekan Lampirkan bukti transfer.", "Pas bayar sisanya, buka PO yang sama terus tekan Termin 2 (pelunasan). Kalau mau langsung lunas, tekan Lunas sekaligus."],
        gambar: "02-pembelian-detail",
        keterangan: "Rincian PO: harga per grade, nota, riwayat persetujuan, lot, dan pembayaran.",
        catatan: "Disetujui belum tentu udah dibayar. Pembayaran yang dicatat otomatis masuk buku kas.",
      },
      {
        judul: "Membatalkan pembayaran yang salah",
        peran: ["owner", "finance"],
        langkah: ["Buka PO-nya.", "Di pembayaran yang salah, tekan Batalkan.", "Tulis alasannya, tekan Batalkan pembayaran, terus Ya, batalkan.", "Catat lagi pembayaran yang benar."],
        catatan: "Pembayaran yang dibatalin tetap kelihatan (dicoret), dan buku kas dapat baris pembalik. Jadi riwayatnya tetap utuh.",
      },
      {
        judul: "Mengoreksi pembelian",
        peran: ["owner", "admin"],
        langkah: ["Buka PO-nya, terus tekan Koreksi.", "Benerin harga per kg tiap grade, pemasok, proyek, atau catatan.", "Tulis alasan koreksinya.", "Tekan Simpan koreksi."],
        gambar: "02-pembelian-koreksi",
        keterangan: "Form Koreksi pembelian di rincian PO.",
        catatan: "Kalau PO udah disetujui terus totalnya berubah, PO balik ke antrean persetujuan dengan tanda Koreksi, dan belum bisa dibayar sampai disetujui lagi. Semua koreksi kecatat di Riwayat koreksi.",
      },
    ],
  },
  {
    slug: "persetujuan",
    judul: "Persetujuan",
    kelompok: "Penerimaan",
    ringkas: "Antrean pembelian yang lagi nunggu. Finance periksa dulu, habis itu Owner yang mutusin. Kode PO terbit waktu disetujui.",
    peran: ["owner", "finance", "admin"],
    menu: "/persetujuan",
    tugas: [
      {
        judul: "Memeriksa dan memutuskan",
        peran: ["owner", "finance"],
        pengantar: "Kartunya nampilin nilai, rincian per grade, lot asalnya, nota, dan peringatan kalau rata-rata harganya naik dari pembelian terakhir ke pemasok itu. Pengajuan yang bertanda Koreksi itu PO yang udah disetujui terus dikoreksi.",
        langkah: ["Baca nilai sama peringatan harganya.", "Tekan Buka buat lihat nota.", "Pemeriksa: isi catatan kalau perlu, terus tekan Sudah diperiksa.", "Penyetuju: tekan Setujui, Minta revisi, atau Tolak. Penyetuju boleh langsung mutusin tanpa nunggu diperiksa.", "Jawab konfirmasi kedua."],
        gambar: "03-persetujuan",
        keterangan: "Antrean persetujuan dan riwayat terbaru.",
        catatan: "Owner bisa setujuin beberapa PO sekaligus. Centang kartunya, terus cek total yang muncul di konfirmasi.",
      },
      {
        judul: "Menyetujui dari HP",
        peran: ["owner"],
        pengantar: "Dari Dashboard, tekan Periksa di baris PO. Kartu PO itu langsung kebuka, lengkap sama notanya.",
        gambar: "20-hp-persetujuan",
        keterangan: "Persetujuan di HP.",
      },
    ],
  },
  {
    slug: "penerimaan",
    judul: "Ringkasan Penerimaan",
    kelompok: "Penerimaan",
    ringkas: "Dashboard kategori Penerimaan: ikan masuk hari ini dan per periode, riwayat penerimaan per tanggal, pembelian yang nunggu disetujui atau dibayar, sama ikan utuh yang belum diolah.",
    peran: SEMUA,
    menu: "/penerimaan",
    tugas: [
      {
        judul: "Membaca ringkasan penerimaan",
        pengantar: "Pilih periodenya (7 hari, 30 hari, Bulan ini) di atas. Tabel Riwayat penerimaan per tanggal nunjukin tiap hari ada penerimaan: total berat, jumlah lot, jumlah ekor, sama pemasoknya, urut dari tanggal terlama.",
      },
      {
        judul: "Produksi dari ikan yg masuk semalam",
        peran: ["owner", "qc", "petugas"],
        langkah: ["Di bagian Ikan utuh belum diolah, cari lot-nya. Tiap lot nunjukin Tersedia, Sedang diproduksi, dan Selesai diproduksi.", "Tekan Mulai Produksi di lot itu. Mau semua lot di kelompoknya sekaligus? Tekan Mulai Produksi semua lot.", "Halaman Jual loin kebuka dengan lotnya udah kepilih dan beratnya udah keisi. Cek beratnya, terus pilih proyeknya atau Proyek baru.", "Tekan Simpan dan Mulai Produksi."],
      },
    ],
  },
  {
    slug: "mutu",
    judul: "Tally",
    kelompok: "Penerimaan",
    ringkas: "Langkah pertama: nyatet ikan yang datang (tanpa nunggu PO), grading tuna utuh buat harga ke nelayan, terus ajukan pembeliannya.",
    peran: SEMUA,
    menu: "/mutu",
    tugas: [
      {
        judul: "Menerima ikan",
        peran: ["owner", "qc", "petugas"],
        langkah: [
          "Di bagian Terima ikan, pilih nelayan atau pemasoknya. Kalau belum ada di daftar, tekan Pemasok belum ada di daftar.",
          "Pilih cara catat. Per ekor: isi nomor tag dan berat tiap ekor, tekan Enter buat pindah ke ekor berikutnya (nomor tag-nya nambah sendiri). Tap grade AB, C, atau D, dan tambahin tusukan gancu kalau ada.",
          "Atau pilih Berat total: isi berat timbang, jumlah ekor kalau tahu, dan centang Sekalian grading kalau mau langsung isi grade-nya.",
          "Buat berat total, isi Jenis ikan kalau tahu (boleh kosong). Buat cara per ekor, jenisnya diisi di tiap ekor.",
          "Cek Tanggal. Proyeknya nggak dipilih di sini, nanti dipilih pas mulai produksi.",
          "Tekan Catat penerimaan sekali aja. Sistem bikin lot baru.",
        ],
        gambar: "20-hp-mutu",
        keterangan: "Form Terima ikan dan daftar lot di HP.",
        catatan: "Nggak perlu nunggu PO. PO-nya baru terbit nanti, waktu pembeliannya disetujui. Di cara per ekor, potongan gancu (bawaan 1 kg per tusukan) nggak dibayar, dan hasil grading lot dihitung dari grade tiap ekor. Petugas yang nggak punya izin grading cukup isi tag dan beratnya, grade-nya nanti diisi QC lewat Koreksi. Kalau tombolnya keteken dua kali atau sinyal putus terus dikirim ulang, lotnya tetap cuma satu.",
      },
      {
        judul: "Melihat daftar lot",
        pengantar: "Saring pakai tombol Semua, Menunggu (belum digrading), Digrading, dan Ditahan, atau cari lewat kotak pencarian. Label abu-abu di tiap lot nunjukin posisi pembeliannya: Belum diajukan, Diajukan, atau kode PO-nya.",
        gambar: "04-mutu",
        keterangan: "Halaman Tally di laptop.",
      },
      {
        judul: "Grading tuna utuh",
        peran: ["owner", "qc"],
        langkah: [
          "Di lot yang statusnya Menunggu, tekan Grading.",
          "Tap grade tuna utuhnya: AB, C, atau D. Beratnya udah keisi berat lot penuh.",
          "Kalau lotnya campur, tekan + Tambah grade, terus isi berat tiap grade. Contohnya 500 kg AB dan 300 kg C.",
          "Ikan gugur atau bau? Centang Tahan, ikannya gugur atau bau.",
          "Tekan Simpan grading.",
        ],
        gambar: "04-mutu-cek",
        keterangan: "Form Grading.",
        catatan: "Grading tuna utuh pakai grade AB, C, D (D tetap dibeli), beda sama grade loin A-SO sampai C-SL yang dipakai di produksi. Grading tuna utuh dipakai buat ngitung harga ke nelayan. Lot yang belum digrading tetap boleh langsung diolah. Berat yang belum digrading nggak ikut dibayar. Grading boleh diulang kapan aja lewat Grading ulang.",
      },
      {
        judul: "Mengajukan pembelian",
        peran: ["owner", "admin"],
        langkah: [
          "Tekan Ajukan pembelian di atas daftar lot.",
          "Pilih pemasoknya, terus centang lot-lotnya.",
          "Pilih cara harga. Per grade: isi Harga per kg tiap grade. Cong: cukup isi satu harga per kg buat semua grade. Jumlah dan totalnya kehitung sendiri.",
          "Kalau notanya belum ada, centang Nota menyusul.",
          "Tekan Ajukan untuk disetujui, terus Ya, ajukan sekarang.",
        ],
        gambar: "04-mutu-ajukan",
        keterangan: "Form Ajukan pembelian: harga per kg tiap grade, jumlah dan totalnya kehitung sendiri.",
        catatan: "Satu pengajuan cuma buat satu pemasok, isinya boleh beberapa lot. Yang disetujui 100%, nanti dibayar 2 termin: 50% dulu, sisanya paling lambat 10 hari kerja. Kode PO keluar waktu disetujui di menu Persetujuan.",
      },
      {
        judul: "Mengoreksi data penerimaan",
        peran: ["owner", "qc", "petugas"],
        langkah: ["Di baris lot, tekan Koreksi.", "Benerin berat, tanggal, pemasok, jenis ikan, atau catatan.", "Tulis alasan koreksinya.", "Tekan Simpan koreksi."],
        gambar: "04-mutu-koreksi",
        keterangan: "Form Koreksi lot. Alasannya wajib diisi.",
        catatan: "Berat nggak boleh kurang dari yang udah dipakai produksi. Kalau lotnya udah masuk pembelian, harganya dihitung ulang, dan PO yang udah disetujui balik ke persetujuan kalau totalnya berubah.",
      },
      {
        judul: "Melampirkan nota nelayan",
        peran: ["owner", "finance", "admin", "qc", "petugas"],
        langkah: ["Di baris lot, tekan Lampiran.", "Tekan Lampirkan foto timbangan (wajib), atau Lampirkan nota nelayan, terus pilih berkasnya.", "Tekan Buka buat ngecek berkas yang udah masuk."],
        catatan: "Nota nelayan dibikin bagian admin di luar sistem. Di sini tinggal simpan foto atau PDF-nya. Foto timbangan cukup satu tiap penerimaan, jadi kalau terimanya bertahap ya satu foto per penerimaan. Lot yang belum lengkap ditandai Belum ada, tapi tetap bisa dicek mutu dan diproduksi.",
      },
    ],
  },
  {
    slug: "produksi",
    judul: "Jual loin",
    kelompok: "Produksi",
    ringkas: "Ikan sendiri diolah jadi loin buat dijual. Berat loin diisi total per grade (atau per potong kalau perlu). Habis itu neraca berat diperiksa QC dan disetujui Owner.",
    peran: SEMUA,
    menu: "/produksi/jual",
    tugas: [
      {
        judul: "Membaca daftar produksi",
        pengantar: "Tiap baris nunjukin ikan masuk, loin, persen hasil, selisih belum jelas, dan status. Tekan Buka buat masuk ke rinciannya.",
        gambar: "05-produksi",
        keterangan: "Daftar produksi.",
      },
      {
        judul: "Memulai produksi",
        peran: ["owner", "qc", "petugas"],
        langkah: [
          "Tekan Mulai Produksi. Bisa juga langsung dari Ringkasan Penerimaan, tombol Mulai Produksi di lot-nya.",
          "Lini bisnisnya ikut halaman yang dibuka: Jual loin atau Jasa proses loin.",
          "Pilih Proyek, atau Proyek baru terus tulis namanya (misalnya nama kapal atau tanggal bongkar). Proyek cuma dipilih di sini. Cek Tanggal.",
          "Jual: PT-nya otomatis PT Katalis. Centang lot yang mau diolah. Tiap lot nunjukin berat awal, tersedia, dan yg lagi diproses. Berat diolahnya udah keisi sebesar yg tersedia, ubah kalau cuma sebagian. Lebih dari yg tersedia nggak bisa.",
          "Lot yg belum punya proyek otomatis terikat ke proyek ini. Lot yg udah terikat proyek, proyeknya kekunci ke situ. Lot yg ditahan nggak muncul.",
          "Jasa: pilih PT pemilik ikan, terus isi Berat ikan dari PT.",
          "Tekan Simpan dan Mulai Produksi.",
        ],
        gambar: "05-produksi-mulai",
        keterangan: "Form Mulai Produksi.",
        catatan: "Titip barang nggak diproduksi, proyeknya dibikin di halaman Titip barang. Hasil jasa produksi masuk stok sebagai milik PT-nya.",
      },
      {
        judul: "Mengoreksi produksi",
        peran: ["owner", "qc", "petugas"],
        langkah: ["Tekan Koreksi di daftar produksi, atau di rincian produksinya.", "Benerin tanggal, proyek, berat dari tiap lot (atau berat ikan dari PT), atau catatan.", "Tulis alasan koreksinya.", "Tekan Simpan koreksi."],
        gambar: "05-produksi-koreksi",
        keterangan: "Form Koreksi produksi.",
        catatan: "Kalau beratnya berubah, produksi balik ke Berjalan dan perlu diperiksa ulang. Produksi yang udah disetujui Owner bisa dibuka lagi lewat Buka lagi, asal hasilnya belum masuk stok.",
      },
      {
        judul: "Menghapus data yang dobel",
        peran: ["owner", "qc", "petugas"],
        langkah: ["Buka produksinya, gulung ke paling bawah, pencet Hapus data yang dobel.", "Satu baris (pemakaian lot, loin total per grade, loin per potong, ekor, hasil samping): pencet Hapus di barisnya, tulis alasannya, terus konfirmasi.", "Satu produksi utuh yang kecatat dobel: pencet Hapus produksi, tulis alasannya, terus konfirmasi."],
        catatan: "Hapus per baris cuma bisa pas produksi masih Berjalan. Berat lot yang dihapus balik ke sisa lotnya. Produksi yang hasilnya udah dijual, diambil, atau ditagih nggak bisa dihapus, pakai Koreksi aja. Semua yang dihapus kecatat di log hapus.",
      },
      {
        judul: "Mengisi berat loin per grade",
        peran: ["owner", "qc", "petugas"],
        langkah: ["Buka produksi yang statusnya Berjalan.", "Di bagian Loin total per grade, isi berat total tiap grade. Grade yang nggak ada biarin kosong.", "Cek angka Total di bawahnya.", "Tekan Simpan total loin."],
        catatan: "Satu produksi cuma pakai satu cara. Kalau mau nimbang per potong, tekan Timbang per potong sebelum ngisi total.",
      },
      {"judul":"Menimbang loin per potong (pilihan)","peran":["owner","qc","petugas"],"langkah":["Buka produksi yang statusnya Berjalan dan belum diisi total per grade.","Tekan Timbang per potong.","Di tabel Loin per potong, ketik beratnya.","Tekan Enter buat pindah ke baris berikutnya. Nomor loin dan grade ikut keisi dari baris sebelumnya.","Kalau belum kesimpan sendiri, tekan Simpan loin."],"gambar":"20-hp-produksi","keterangan":"Tabel loin di HP.","catatan":"Sinyal putus? Terus aja ngetik. Isiannya aman di HP dan kekirim sendiri begitu sinyal balik. Jangan hapus data browser sebelum muncul tulisan Semua tersimpan di server."},
      {"judul":"Membaca neraca berat","pengantar":"Neraca di bagian atas rincian ngebandingin ikan masuk dengan loin, hasil samping, limbah, dan susut. Sisanya muncul sebagai Selisih belum jelas. Angka ini hasil hitungan, nggak diisi otomatis. Buat catatan kertas, ada tombol Cetak formulir dan Unduh Excel.","gambar":"05-produksi-detail","keterangan":"Rincian produksi di laptop. Kotak merah itu tombol Simpan loin."},
      {"judul":"Mengisi komponen hasil","peran":["owner","qc","petugas"],"langkah":["Di bagian komponen, isi berat tiap hasil samping, misalnya Toro, Kepala, Rahang, Tetelan coklat, dan Daging kerok.","Isi Limbah, total (kg) dan Susut, total (kg). Kalau dikosongin, artinya belum ditimbang. Itu beda sama nol.","Tekan Simpan komponen."],"gambar":"05-produksi-komponen","keterangan":"Form komponen hasil."},
      {"judul":"Menyelesaikan produksi","peran":["owner","qc","petugas"],"langkah":["Cek lagi Neraca berat.","Tekan Selesaikan produksi.","Baca pesan konfirmasinya, terus tekan Ya, selesaikan."],"gambar":"05-produksi-konfirmasi","keterangan":"Konfirmasi kedua. Tombol berisiko lainnya juga minta konfirmasi kayak gini.","catatan":"Begitu diselesaikan, loin dan komponen kekunci dan masuk pemeriksaan QC."},
      {"judul":"Memeriksa dan menyetujui","peran":["owner","qc"],"langkah":["Kepala Produksi / QC: buka produksi yang udah selesai, terus cocokin timbangannya.","Kalau ada selisih, tulis di Penjelasan selisih.","Tekan Tandai sudah diperiksa (QC), terus Ya, sudah saya periksa. Kalau timbangannya meragukan, tekan Minta perbaikan.","Owner: buka produksi yang udah diperiksa, terus tekan Setujui produksi (Owner) dan Ya, setujui."],"gambar":"05-produksi-periksa","keterangan":"Form pemeriksaan QC.","catatan":"Yang nimbang nggak boleh meriksa produksi yang sama. Selisih yang nggak ada penjelasannya cuma bisa diterima Owner, caranya centang kotak Terima selisih."},
    ],
  },
  {
    slug: "jasa",
    judul: "Jasa proses loin",
    kelompok: "Produksi",
    ringkas: "Ikan punya PT lain diolah di sini. Caranya sama kayak Jual loin, bedanya ikannya nggak dari lot tapi berat ikan dari PT, dan hasilnya jadi milik PT itu.",
    peran: SEMUA,
    menu: "/produksi/jasa",
    tugas: [
      {
        judul: "Memulai jasa proses",
        peran: ["owner", "qc", "petugas"],
        langkah: ["Tekan Mulai Produksi.", "Pilih Proyek atau Proyek baru, terus pilih PT pemilik ikan.", "Isi Berat ikan dari PT.", "Tekan Simpan dan Mulai Produksi. Selanjutnya isi loin dan komponen kayak di Jual loin."],
      },
    ],
  },
  {
    slug: "titip",
    judul: "Titip barang",
    kelompok: "Produksi",
    ringkas: "Barang titipan pelanggan (cumi, ikan, dll): proyek titip, terima, ambil, koreksi, sama tagihan jasa gudangnya.",
    peran: SEMUA,
    menu: "/produksi/titip",
    tugas: [
      {
        judul: "Bikin proyek titip",
        peran: ["owner", "qc", "petugas"],
        langkah: ["Tekan Buat proyek titipan.", "Isi nama proyek, tanggal, dan PT pemiliknya.", "Tekan Buat proyek titipan. Form Terima titipan langsung kebuka dengan proyeknya udah keisi."],
      },
      {
        judul: "Menerima titipan",
        peran: ["owner", "admin", "qc", "petugas"],
        langkah: ["Tekan Terima titipan (di kartu Titipan pelanggan atau di proyek titipnya).", "Pilih pelanggan, produk (ikan utuh juga ada), dan grade. Isi Spesies kalau ada, misalnya cumi atau tuna sirip kuning.", "Pilih Kondisi dan isi Berat (kg).", "Pilih Ruangan. Boleh dikosongin dulu, dipindah nanti.", "Kalau perlu, centang Dibekukan di ABF dulu, terus isi Harga ABF (Rp/kg). Jasa ini ditagih terpisah sebagai Jasa ABF.", "Cek Tarif simpan (Rp/kg/hari). Keisi otomatis dari tarif umum, ganti kalau pelanggan ini harganya beda.", "Tekan Terima titipan."],
        gambar: "07-gudang-titipan",
        keterangan: "Form Terima titipan.",
        catatan: "Titipan diambilnya dari sini juga, lewat tombol Ambil di barisnya. Biaya simpannya kebikin otomatis pakai tarif titipan itu, minimal 10 hari.",
      },
      {
        judul: "Ganti tarif satu titipan",
        peran: ["owner", "admin", "qc", "petugas"],
        langkah: ["Di baris titipan, tekan Tarif.", "Ganti Tarif simpan atau Harga ABF.", "Tulis alasannya, terus tekan Simpan tarif."],
        catatan: "Tarif simpan baru kepake buat barang yg keluar setelahnya. Harga ABF yg udah dibikin invoice nggak bisa diganti lagi.",
      },
      {
        judul: "Melampirkan tanda terima dan tagihan",
        peran: ["owner", "finance", "admin", "qc", "petugas"],
        langkah: ["Di baris titipan, tekan Lampiran.", "Tekan Lampirkan tanda terima atau Lampirkan tagihan, terus pilih berkasnya.", "Tekan Buka buat ngecek berkas yang udah masuk."],
      },
      {
        judul: "Melihat rincian tagihan jasa",
        peran: ["owner", "finance", "admin"],
        langkah: ["Di bagian Tagihan jasa simpan, tekan Rincian.", "Baca hitungannya: lama simpan, berat, dan tarif.", "Kalau pelanggan minta, tekan Cetak rincian."],
        gambar: "07-gudang-rincian",
        keterangan: "Rincian hitungan jasa simpan.",
      },
    ],
  },
  {
    slug: "abf",
    judul: "Jasa ABF",
    kelompok: "Produksi",
    ringkas: "Barang pelanggan yg dibekukan di ABF dulu sebelum disimpan di CS. Harganya per kg, ditagih sebagai lini Jasa ABF sendiri.",
    peran: SEMUA,
    menu: "/produksi/abf",
    tugas: [
      {
        judul: "Menerima barang ABF",
        peran: ["owner", "admin", "qc", "petugas"],
        langkah: ["Tekan Terima barang ABF.", "Pilih pelanggan, produk, dan isi Berat (kg).", "Cek Harga ABF (Rp/kg), bawaannya dari tarif umum. Ganti kalau harganya beda.", "Cek Tarif simpan buat nanti pas barangnya disimpan di CS.", "Tekan Terima barang ABF."],
        catatan: "Biaya ABF langsung kecatat pas barang diterima. Abis beku barangnya tetep jadi titipan, kelihatan juga di Titip barang, dan biaya simpannya ditagih pas diambil.",
      },
      {
        judul: "Bikin invoice Jasa ABF",
        peran: ["owner", "finance", "admin"],
        langkah: ["Buka Penjualan, bagian invoice jasa gudang.", "Pilih pelanggan, terus centang tagihan ABF-nya.", "Tekan Terbitkan invoice Jasa ABF."],
        catatan: "ABF sama biaya simpan dibikin invoice sendiri sendiri, biar pendapatannya kehitung di lini masing masing.",
      },
    ],
  },
  {
    slug: "stok",
    judul: "Ringkasan Produksi",
    kelompok: "Produksi",
    ringkas: "Dashboard kategori Produksi: komponen ikan hasil produksi (loin per grade skin on dan skinless, kepala, rahang, dll), produksi yg lagi jalan, barang titipan per pemilik, sama ikan yang ditahan. Nggak ada input di sini.",
    peran: SEMUA,
    menu: "/produksi",
    tugas: [
      {
        judul: "Membaca ringkasan produksi",
        pengantar: "1. Komponen ikan hasil produksi, dijumlah per produk, grade, dan kondisi. 2. Produksi yg lagi jalan. 3. Rincian hasil per unit. 4. Barang titipan per pemilik (barang, kondisi, berat). 5. Ikan yang ditahan pas grading.",
        catatan: "Hasil produksi masuk stok sendiri begitu produksinya disetujui Owner: loin per grade sama hasil samping per jenis. Kondisinya (Fresh atau Beku) dipilih di rincian produksi, bagian Kondisi hasil. Bawaannya Beku. Kalau stoknya udah ada yg keluar, kondisinya kekunci.",
      },
      {
        judul: "Kalau stok nggak sesuai",
        peran: ["owner", "qc", "petugas"],
        langkah: ["Tekan Produksinya di baris stok.", "Di produksinya, tekan Koreksi, terus benerin timbangan loin atau hasil sampingnya.", "Tulis alasannya, terus simpan. Stoknya ikut berubah sendiri."],
        catatan: "Yg udah kejual jadi batas bawah, jadi beratnya nggak bisa dikurangin di bawah itu.",
      },
    ],
  },
  {
    slug: "warehouse",
    judul: "Ringkasan Warehouse",
    kelompok: "Warehouse",
    ringkas: "Dashboard kategori Warehouse: isi tiap ruangan, stok sendiri dan titipan, jadwal mesin ke depan, barang penunjang yang perlu dibeli, keluar masuk penunjang terakhir, sama stok yang udah lama nginep.",
    peran: SEMUA,
    menu: "/warehouse",
    tugas: [
      {
        judul: "Membaca ringkasan warehouse",
        pengantar: "Semua angka kebaca dari yang diinput di Gudang Dingin dan Barang Penunjang. Nggak ada input di sini. Tekan tautan di pojok kotaknya buat langsung ke halaman kerjanya.",
      },
    ],
  },
  {
    slug: "gudang",
    judul: "Gudang Dingin",
    kelompok: "Warehouse",
    ringkas: "Isi tiap ruangan ABF dan CS, stok sendiri di gudang, pindah ruangan, tarif, sama jadwal mesin. Titipan pelanggan pindah ke Produksi, Titip barang.",
    peran: SEMUA,
    menu: "/gudang",
    tugas: [
      {
        judul: "Membaca isi ruangan",
        pengantar: "Tiap kartu ruangan nunjukin isi, persen terisi, dan sisa muatan. Super Admin dan Owner bisa mastiin kapasitasnya lewat tombol Atur.",
        gambar: "07-gudang",
        keterangan: "Halaman Gudang Dingin.",
      },
      {
        judul: "Mengambil titipan atau stok",
        peran: ["owner", "qc", "petugas"],
        langkah: ["Di Stok sendiri di gudang (atau Titipan pelanggan di halaman Titip barang), tekan Ambil di unitnya.", "Isi berat keluar dari hasil timbang ulang.", "Isi Keterangan, misalnya tujuan kirim.", "Tekan Catat pengambilan."],
        gambar: "06-stok-ambil",
        keterangan: "Form Ambil. Kalau barangnya titipan, tagihan jasanya kebikin otomatis.",
      },
      {
        judul: "Memindah ruangan",
        peran: ["owner", "qc", "petugas"],
        langkah: ["Tekan Pindah di unitnya. Hasil produksi yg baru masuk awalnya Belum ditempatkan.", "Pilih ruangan tujuan. Sisa muatan tiap ruangan kelihatan di pilihannya.", "Tekan Pindahkan."],
        gambar: "06-stok-pindah",
        keterangan: "Form Pindah.",
      },
      {"judul":"Mengubah tarif","peran":["owner","admin"],"langkah":["Di bagian Tarif, tekan Ubah di layanannya.","Isi Tarif dan Berlaku mulai.","Cek Minimum hari simpan (10), Masa transit (0, karena nggak ada transit), dan Dasar berat tagihan simpan.","Kalau udah pasti, centang Angka ini sudah dikonfirmasi owner.","Tekan Simpan tarif."],"gambar":"07-gudang-ubah-tarif","keterangan":"Form Ubah tarif. Tagihan lama tetap pakai tarif waktu ikan masuk."},
      {"judul":"Mengatur kapasitas ruangan","peran":["owner","admin"],"langkah":["Di kartu ruangan, tekan Atur.","Isi Kapasitas (kg). Kapasitasnya nggak boleh di bawah isi ruangan.","Kalau udah pasti, centang Kapasitas ini sudah dikonfirmasi owner.","Tekan Simpan ruangan."],"gambar":"07-gudang-atur","keterangan":"Form Atur ruangan."},
      {
        judul: "Mengatur jadwal mesin",
        peran: ["owner", "admin", "qc", "petugas"],
        langkah: ["Tekan Tambah jadwal.", "Pilih Jenis dan Mitra.", "Isi waktu Mulai dan Selesai. Kalau bentrok, sistem ngasih peringatan dan nawarin Pakai jam kosong pertama.", "Isi Keterangan.", "Tekan Simpan jadwal."],
        gambar: "07-gudang-jadwal",
        keterangan: "Form Tambah jadwal.",
      },
    ],
  },
  {
    slug: "penunjang",
    judul: "Barang Penunjang",
    kelompok: "Warehouse",
    ringkas: "Es, kemasan, label, sama kebutuhan pekerja. Tiap barang punya batas minimum, jadi yg Menipis dan Habis gampang kelihatan.",
    peran: SEMUA,
    menu: "/penunjang",
    tugas: [
      {
        judul: "Mengelola barang penunjang",
        peran: ["owner", "qc", "petugas"],
        pengantar: "Tab Penunjang kerja isinya kemasan, es, dan label. Tab Penunjang pekerja isinya kebutuhan pekerja.",
        langkah: ["Tekan Tambah stok pas barang datang.", "Tekan Pakai pas barang dipakai.", "Tekan Koreksi kalau hitungan fisiknya beda.", "Tekan Riwayat buat lihat keluar masuknya."],
        gambar: "06-stok-penunjang",
        keterangan: "Tab Penunjang kerja.",
      },
      {
        judul: "Nambah barang baru",
        peran: ["owner", "qc", "petugas"],
        langkah: ["Tekan Tambah barang.", "Isi nama, satuan, batas minimum, sama lokasinya.", "Tekan Simpan. Barang yg udah gak dipake dinonaktifkan, gak dihapus."],
      },
    ],
  },
  {
    slug: "niaga",
    judul: "Ringkasan Niaga",
    kelompok: "Niaga",
    ringkas: "Dashboard kategori Niaga (operasional keuangan): uang masuk dan keluar, saldo kas, piutang, tagihan yang belum lunas, sama biaya yang nunggu persetujuan.",
    peran: SEMUA,
    menu: "/niaga",
    tugas: [
      {
        judul: "Membaca ringkasan niaga",
        pengantar: "Pilih periodenya di atas (bawaannya Bulan ini). Yang punya izin Keuangan lihat uang masuk, keluar, dan saldo kas. Yang punya izin Penjualan lihat piutang dan tagihan belum lunas.",
      },
    ],
  },
  {
    slug: "penjualan",
    judul: "Penjualan",
    kelompok: "Niaga",
    ringkas: "Dari pesanan, pengiriman, invoice, sampai uang masuk.",
    peran: SEMUA,
    menu: "/penjualan",
    tugas: [
      {
        judul: "Membaca halaman Penjualan",
        pengantar: "Bagian atas nampilin pesanan jual. Di bawahnya ada Piutang dan invoice, terus jasa gudang yang belum ditagihkan. Ketuk satu baris buat bukanya.",
        gambar: "08-penjualan",
        keterangan: "Halaman Penjualan.",
      },
      {
        judul: "Membuat pesanan",
        peran: ["owner", "admin"],
        langkah: ["Tekan Buat pesanan.", "Pilih Pembeli dan Proyek.", "Pilih stok, terus isi berat dan harga per kg.", "Kalau barangnya lebih dari satu, tekan + Tambah baris.", "Cek Perkiraan total.", "Tekan Simpan pesanan (draf)."],
        gambar: "08-penjualan-buat",
        keterangan: "Form Buat pesanan. Pesanan nggak bisa lebih dari stok yang ada.",
      },
      {
        judul: "Mengirim pesanan",
        peran: ["owner", "admin", "qc", "petugas"],
        langkah: ["Buka pesanan yang statusnya Draf.", "Isi berat hasil timbang saat kirim. Berat diterima pembeli boleh nyusul.", "Tekan Kirim pesanan, terus Ya, kirim dan kurangi stok."],
        gambar: "08-penjualan-pesanan",
        keterangan: "Pesanan draf. Stok langsung berkurang sebanyak berat kirim.",
      },
      {"judul":"Menerbitkan invoice","peran":["owner","finance","admin"],"langkah":["Buka pesanan yang udah Terkirim.","Kalau ada, isi berat diterima pembeli, terus tekan Simpan berat diterima.","Tekan Terbitkan invoice, terus Ya, terbitkan invoice."],"gambar":"08-penjualan-terbit","keterangan":"Pesanan terkirim yang siap ditagih.","catatan":"Kalau berat diterima diisi, tagihannya pakai berat itu. Jadi isi dulu sebelum invoice terbit. Jatuh temponya ikut tempo pembeli."},
      {
        judul: "Mencatat uang masuk dan menagih",
        peran: ["owner", "finance"],
        langkah: ["Buka invoice.", "Isi Jumlah dan Tanggal pembayaran.", "Tekan Catat pembayaran masuk.", "Tekan Lampirkan bukti transfer.", "Kalau telat bayar, tekan Kirim pengingat (WhatsApp)."],
        gambar: "08-penjualan-invoice",
        keterangan: "Rincian invoice: isi tagihan, pembayaran, berkas, dan tombol pengingat.",
      },
      {"judul":"Menagih jasa gudang","peran":["owner","finance","admin"],"langkah":["Di bagian Jasa gudang dingin yang belum ditagihkan, pilih pelanggan.","Centang tagihan yang mau digabung.","Tekan Terbitkan invoice jasa, terus konfirmasi."],"gambar":"08-penjualan-jasa","keterangan":"Tagihan jasa yang siap diterbitkan."},
      {
        judul: "Pajak dan diskon",
        peran: ["owner", "admin"],
        langkah: ["Di form pesanan (barang atau jasa), centang Pakai pajak kalau transaksinya kena pajak. Persennya keisi dari Pengaturan, boleh diubah.", "Pilih Diskon Rp atau Diskon %, terus isi angkanya.", "Cek rincian Subtotal, Diskon, Pajak, dan Perkiraan total di bawahnya.", "Mau ubah belakangan? Buka pesanannya, tekan Ubah pajak dan diskon. Kalau invoice-nya udah terbit, wajib isi alasan dan invoice-nya dihitung ulang."],
        catatan: "Pajak dihitung dari total setelah diskon. Pajak nggak masuk pendapatan di laba rugi, diskon ngurangin pendapatan.",
      },
      {
        judul: "Penjualan jasa produksi",
        peran: ["owner", "admin"],
        langkah: ["Tekan Penjualan jasa.", "Pilih pelanggan (PT), tanggal, dan proyeknya kalau ada.", "Centang jasa dari daftar harga. Harganya keisi, boleh diubah buat transaksi ini.", "Kalau ada yang nggak ada di daftar, isi di Isian manual (paling banyak 5 baris: keterangan sama harga).", "Atur pajak dan diskon, terus tekan Simpan pesanan jasa.", "Di pesanannya, tekan Terbitkan invoice. Pesanan jasa nggak lewat kirim."],
        catatan: "Abis ditagih, isinya masih bisa dibenerin lewat Koreksi jasa (wajib alasan), invoice-nya ikut dihitung ulang.",
      },
      {
        judul: "Ngatur daftar harga jasa",
        peran: ["owner", "admin"],
        langkah: ["Di kartu Daftar harga jasa produksi, tekan Tambah jasa. Isi nama sama harganya. Paling banyak 5 jasa aktif.", "Harga berubah? Tekan Koreksi di jasanya, ganti harga, tulis alasannya.", "Jasa yang udah nggak dipakai, ubah statusnya jadi Nonaktif."],
        catatan: "Ganti harga di daftar nggak ngubah pesanan yang udah ada. Riwayat harganya kecatat di jasanya.",
      },
    ],
  },
  {
    slug: "keuangan",
    judul: "Keuangan",
    kelompok: "Niaga",
    ringkas: "Nyatet biaya sama notanya, lihat buku kas, dan tutup buku tiap bulan.",
    peran: ["owner", "finance", "admin"],
    menu: "/keuangan",
    tugas: [
      {
        judul: "Membaca halaman Keuangan",
        pengantar: "Bagian atas nampilin uang masuk, uang keluar, dan biaya yang lagi nunggu Owner. Di bawahnya ada daftar Biaya.",
        gambar: "09-keuangan",
        keterangan: "Halaman Keuangan.",
      },
      {
        judul: "Mencatat biaya",
        peran: ["owner", "finance", "admin"],
        langkah: ["Tekan Catat biaya.", "Pilih Kategori dan isi Uraian.", "Isi Jumlah (Rp) dan Tanggal.", "Kalau ada, pilih PO atau Produksi yang terkait. Proyeknya ikut otomatis.", "Tekan Simpan draf biaya.", "Buka biayanya, tekan Lampirkan nota, terus tekan Ajukan ke Owner."],
        gambar: "09-keuangan-catat",
        keterangan: "Form Catat biaya.",
      },
      {
        judul: "Memutuskan biaya",
        peran: ["owner"],
        langkah: ["Buka biaya yang statusnya Menunggu Owner.", "Tekan Buka di nota buat ngecek notanya.", "Tekan Setujui biaya atau Tolak biaya."],
        gambar: "09-keuangan-biaya",
        keterangan: "Biaya yang disetujui otomatis masuk buku kas.",
      },
      {
        judul: "Melihat buku kas",
        pengantar: "Transaksinya dikelompokkan per tanggal. Saring pakai Semua, Uang masuk, dan Uang keluar, atau cari lewat kotak pencarian. Tekan Unduh Excel buat nyimpennya.",
        gambar: "09-keuangan-kas",
        keterangan: "Buku kas.",
      },
      {
        judul: "Menutup buku bulanan",
        peran: ["owner"],
        langkah: ["Pastiin nggak ada biaya yang masih nunggu keputusan.", "Di bagian Tutup buku per bulan, mulai dari bulan paling lama.", "Tekan Tutup buku, terus konfirmasi."],
        gambar: "09-keuangan-tutup",
        keterangan: "Daftar bulan sama statusnya.",
        catatan: "Bulan yang udah ditutup kekunci. Transaksi bertanggal di bulan itu nggak bisa ditambah atau diubah. Cuma Owner yang bisa buka lagi, dan alasannya dicatat.",
      },
    ],
  },
  ...(["jual", "jasa", "titip", "abf"] as const).map((l): Bab => ({
    slug: `keuangan-${l}`,
    judul: { jual: "Keuangan jual loin", jasa: "Keuangan jasa proses", titip: "Keuangan titip barang", abf: "Keuangan jasa ABF" }[l],
    kelompok: "Niaga",
    ringkas: `Biaya dan pengeluaran khusus lini ${{ jual: "jual loin", jasa: "jasa proses loin", titip: "titip barang", abf: "jasa ABF" }[l]}, plus pendapatan, biaya, selisih, dan piutangnya bulan ini.`,
    peran: ["owner", "finance", "admin"],
    menu: `/keuangan/${l}`,
    tugas: [
      {
        judul: "Mencatat biaya lini ini",
        peran: ["owner", "finance", "admin"],
        langkah: ["Tekan Catat biaya. Lini bisnisnya otomatis lini halaman ini.", "Isi kategori, uraian, jumlah, tanggal. Proyeknya cuma proyek lini ini.", "Lampirkan nota, terus ajukan ke Owner kayak biasa."],
        catatan: "Biaya yang punya proyek selalu ikut lini proyeknya. Biaya tanpa proyek di halaman Keuangan bisa dipilih lininya, atau dibiarin Umum.",
      },
    ],
  })),
  {
    slug: "laporan",
    judul: "Laporan",
    kelompok: "Laporan",
    ringkas: "Laba rugi per proyek, perbandingan antarproyek, simulasi harga, dan riwayat harga beli.",
    peran: ["owner", "finance", "admin"],
    menu: "/laporan",
    tugas: [
      {
        judul: "Laba rugi proyek",
        langkah: ["Pilih proyek.", "Baca pendapatan, biaya langsung, laba kotor, dan hasil olahan.", "Ketuk nama baris yang bergaris putus-putus buat lihat transaksinya.", "Kalau perlu, tekan Unduh Excel."],
        gambar: "10-laporan",
        keterangan: "Tab Laba rugi proyek.",
        catatan: "Yang dihitung baru laba kotor. Laba bersih masih nunggu biaya bulanan, penyusutan, dan pajak.",
      },
      {
        judul: "Tren antarproyek",
        pengantar: "Bandingin hasil olahan, harga ikan, pendapatan, biaya, dan laba antarproyek. Barisnya keisi sendiri dari data yang udah tercatat.",
        gambar: "10-laporan-tren",
        keterangan: "Tab Tren antarproyek.",
      },
      {
        judul: "Simulasi harga",
        pengantar: "Geser harga ikan, hasil olahan, dan harga jual buat lihat pengaruhnya ke laba, harga jual minimal, dan harga ikan tertinggi. Ini cuma perkiraan, nggak ada data yang berubah. Tekan Kembalikan ke angka proyek buat ngulang.",
        gambar: "10-laporan-simulasi",
        keterangan: "Tab Simulasi harga.",
      },
      {
        judul: "Harga beli",
        pengantar: "Riwayat harga beli rata-rata tertimbang. Bisa disaring per minggu atau per hari, per pemasok, dan per grade.",
        gambar: "10-laporan-harga",
        keterangan: "Tab Harga beli.",
      },
    ],
  },
  {
    slug: "siklus",
    judul: "Rincian Proyek",
    kelompok: "Laporan",
    ringkas: "Satu proyek (batch atau bongkaran) dari beli ikan sampai uang masuk. Tujuh tahapnya ada di satu layar.",
    peran: SEMUA,
    menu: "/siklus",
    tugas: [
      {
        judul: "Bikin proyek dan isi datanya",
        peran: ["owner", "admin", "qc", "petugas"],
        langkah: [
          "Tekan Proyek baru.",
          "Isi Nama proyek, misalnya nama kapal atau tanggal bongkar.",
          "Pilih lini bisnis: Jasa produksi ikan (jual), Jasa produksi (ikan dari PT), atau Titip saja. Buat jasa dan titip, pilih PT pemilik ikannya.",
          "Tekan Bikin proyek. Proyeknya langsung kebuka.",
          "Tekan tombol di bagian Isi data proyek ini: Mulai produksi atau Terima titipan. Formnya kebuka dengan proyek ini udah kepilih.",
        ],
        gambar: "11-siklus",
        keterangan: "Daftar proyek dengan lini bisnis dan PT-nya.",
        catatan: "Proyek juga bisa dibikin langsung dari form Mulai produksi lewat pilihan Proyek baru. Ikan dari nelayan diterima tanpa proyek, proyeknya nyusul pas diproduksi.",
      },
      {
        judul: "Menelusuri satu proyek",
        langkah: ["Tekan Telusuri di proyeknya.", "Baca tujuh tahapnya: beli ikan, terima dan cek mutu, produksi, stok, jual dan kirim, tagihan dan uang masuk, biaya lain.", "Ketuk satu baris buat buka transaksinya."],
        gambar: "11-siklus-detail",
        keterangan: "Rincian satu proyek. Angka yang muncul ikut izin jabatan masing-masing.",
      },
      {
        judul: "Menutup proyek",
        peran: ["owner"],
        pengantar: "Proyek bisa ditutup kalau PO udah lunas, produksi udah disetujui, pesanan udah terkirim, tagihan udah lunas, dan biaya udah diputusin. Proyek yang udah ditutup nggak bisa dipakai buat transaksi baru sampai dibuka lagi pakai alasan.",
        gambar: "11-siklus",
        keterangan: "Daftar proyek.",
      },
    ],
  },
  {
    slug: "asisten",
    judul: "Asisten AI",
    kelompok: "Lainnya",
    ringkas: "Tanya jawab dari data, sesuai izin masing-masing. Asisten cuma bisa baca, nggak bisa ngubah apa pun.",
    peran: SEMUA,
    menu: "/asisten",
    tugas: [
      {
        judul: "Memakai pertanyaan cepat",
        pengantar: "Pertanyaan cepat nampilin data apa adanya, nggak pakai nebak, dan nggak makan jatah harian.",
        langkah: ["Tekan salah satu tombol, misalnya Piutang yang terlambat.", "Baca jawabannya.", "Ketuk tautan di bawah jawaban buat buka transaksinya."],
        gambar: "12-asisten-jawab",
        keterangan: "Jawaban dari pertanyaan cepat.",
      },
      {
        judul: "Bertanya dengan kalimat biasa",
        langkah: ["Ketik pertanyaan di kotak bawah, misalnya: Berapa saldo kas bulan ini?", "Tekan Tanya."],
        gambar: "12-asisten",
        keterangan: "Jatah pertanyaan harian ada di bawah kotak.",
        catatan: "Sebelum ambil keputusan, cek lagi angka penting di halaman asalnya.",
      },
    ],
  },
  {
    slug: "absensi",
    judul: "Absensi",
    kelompok: "Lainnya",
    ringkas: "Absen masuk dan pulang pakai lokasi dan foto langsung, ngajuin izin, dan rekap kehadiran.",
    peran: SEMUA,
    menu: "/absensi",
    tugas: [
      {"judul":"Absen masuk dan pulang","peran":["finance","admin","qc","petugas"],"langkah":["Buka menu Absensi di HP.","Tekan Absen masuk atau Absen pulang.","Kalau browser nanya, izinkan lokasi dan kamera.","Tunggu sampai lokasinya dapat dan kamera muncul.","Tekan Ambil foto dan absen masuk."],"gambar":"20-hp-absen","keterangan":"Form absen di HP. Kotak hijau itu gambar kamera contoh. Di HP yang asli, yang muncul gambar kamera beneran.","catatan":"Harus ada di dalam radius lokasi kerja. Foto diambil langsung dari kamera, nggak bisa dari galeri, dan jamnya dicatat server."},
      {"judul":"Kalau absen ditolak","peran":["finance","admin","qc","petugas"],"pengantar":"Alasannya muncul dengan latar merah, misalnya jarak dari lokasi kerja. Percobaan yang ditolak tetap kesimpan di riwayat. Masuk ke area kerja, terus tekan tombolnya lagi.","gambar":"20-hp-absen-tolak","keterangan":"Contoh absen ditolak karena di luar radius."},
      {
        judul: "Melihat absen sendiri",
        peran: ["finance", "admin", "qc", "petugas"],
        pengantar: "Bagian Absen hari ini nunjukin jam masuk dan pulang. Riwayat absen saya ada di bagian bawah.",
        gambar: "20-hp-absensi",
        keterangan: "Halaman Absensi di HP.",
      },
      {
        judul: "Mengajukan izin, sakit, atau libur",
        peran: ["finance", "admin", "qc", "petugas"],
        langkah: ["Di bagian Izin dan sakit, tekan Ajukan.", "Pilih Jenis.", "Isi tanggal Dari dan Sampai.", "Tulis Alasan.", "Tekan Kirim pengajuan."],
        gambar: "13-absensi-ajukan",
        keterangan: "Form pengajuan. Yang belum diputusin bisa dibatalin sendiri lewat tombol Batalkan.",
      },
      {
        judul: "Memutuskan pengajuan",
        peran: ["owner"],
        langkah: ["Buka bagian Izin dan sakit. Pengajuan baru juga muncul di Dashboard.", "Tekan Setujui atau Tolak."],
        gambar: "13-absensi-izin",
        keterangan: "Daftar pengajuan.",
      },
      {
        judul: "Melihat rekap kehadiran",
        peran: ["owner", "admin"],
        langkah: ["Pilih Bulan dan Tanggal rincian.", "Tekan Tampilkan.", "Baca hari kerja, hadir, terlambat, izin, sakit, libur, dan tidak hadir tiap orang."],
        gambar: "13-absensi-rekap",
        keterangan: "Rekap kehadiran. Di bawahnya ada daftar absen per tanggal sama fotonya.",
      },
      {"judul":"Mengatur lokasi kerja","peran":["owner","admin"],"langkah":["Tekan Ubah di lokasinya, atau Tambah buat lokasi baru.","Kalau titiknya perlu diganti, berdiri di tengah tempat kerja, terus tekan Pakai lokasi saya sekarang.","Atur Radius (meter) dan Batas akurasi GPS (m).","Atur jam masuk dan pulang buat Senin-Jumat dan Sabtu, plus Toleransi terlambat (menit).","Tekan Simpan lokasi."],"gambar":"13-absensi-ubah-lokasi","keterangan":"Form Ubah lokasi kerja."},
    ],
  },
  {
    slug: "akses",
    judul: "Akses",
    kelompok: "Admin",
    ringkas: "Bikin akun dan ngatur jabatan. Satu jabatan cuma buat satu akun aktif.",
    peran: ["owner", "admin"],
    menu: "/akses",
    tugas: [
      {
        judul: "Membuat akun",
        langkah: ["Di bagian Buat akun pengguna, isi Nama dan Email. Email cuma dipakai buat nama masuk.", "Pilih Peran. Yang bisa dipilih cuma jabatan yang masih kosong.", "Tekan Buat akun."],
        gambar: "14-akses-buat",
        keterangan: "Form Buat akun pengguna.",
      },
      {
        judul: "Menghapus akun",
        langkah: ["Tekan Lepas peran di akun itu dulu, terus Ya, lepas peran dan nonaktifkan.", "Tekan Hapus akun, isi alasannya (misalnya akun uji).", "Tekan Hapus akun, terus Ya, hapus permanen."],
        catatan: "Hapus akun nggak bisa dibalikin, emailnya bisa dipakai lagi buat bikin akun baru. Akun sendiri, akun Owner, dan akun yg punya catatan absen atau izin nggak bisa dihapus, cukup dinonaktifin. Tiap hapus kecatat di log hapus.",
      },
      {
        judul: "Mengirim tautan aktivasi",
        langkah: ["Habis akun dibikin, tautannya muncul di layar.", "Tekan Kirim lewat WhatsApp atau Salin tautan.", "Pastiin orangnya buka tautan itu dalam 24 jam."],
        gambar: "14-akses-tautan",
        keterangan: "Tautan aktivasi. Sistem nggak ngirim email apa pun.",
      },
      {
        judul: "Mengelola akun yang ada",
        pengantar: "Tiap baris punya tombol Ubah email, Tautan atur sandi, dan Lepas peran. Buat ganti pemegang jabatan, ubah akun lamanya ke Nonaktif, tekan Simpan, terus bikin akun baru. Akun Owner cuma bisa diatur Owner.",
        gambar: "14-akses",
        keterangan: "Daftar pengguna.",
        catatan: "Orang yang keluar cukup dinonaktifin, nggak dihapus, biar riwayat kerjanya tetap ada.",
      },
      {
        judul: "Memilih yang menyetujui PO",
        pengantar: "Di bagian Tugas per peran, pilih jabatan yang boleh Menyetujui PO, Memeriksa PO, dan Melampirkan nota susulan. Tekan Ya atau Tidak di kolom jabatannya. Owner selalu bisa semuanya.",
        langkah: ["Cari baris tugasnya.", "Tekan tombol di kolom jabatan. Ya artinya dikasih, Tidak artinya dicabut."],
        gambar: "14-akses-tugas",
        keterangan: "Bagian Tugas per peran. Yang hitam artinya Ya.",
        catatan: "Yang ngajuin PO nggak bisa nyetujuin PO-nya sendiri. Tugas buat jabatan sendiri cuma bisa diubah Owner.",
      },
    ],
  },
  {
    slug: "pengaturan",
    judul: "Pengaturan",
    kelompok: "Admin",
    ringkas: "Data master yang dipakai di menu lain: target hasil, pemasok, pembeli, produk, grade, hasil samping dan limbah, plus kategori biaya.",
    peran: SEMUA,
    menu: "/pengaturan",
    tugas: [
      {
        judul: "Menghapus data",
        peran: ["owner"],
        langkah: [
          "Buka tab Hapus data (cuma muncul buat Owner).",
          "Centang bagian yg mau dihapus, atau Semua data transaksi.",
          "Tekan Lihat yg bakal kehapus. Cek daftarnya, termasuk data yg nyambung dan ikut kehapus.",
          "Tulis alasannya, ketik HAPUS, terus tekan tombol Hapus.",
          "Di Log hapus, tekan Detail buat lihat siapa yg hapus, kapan, alasannya, sama kode yg kehapus.",
        ],
        catatan: "Data yg dihapus gak bisa dibalikin. Hapus penjualan aja bikin stoknya balik, hapus produksi aja bikin sisa lot balik. Data master dan akun gak pernah ikut kehapus, dan log hapus gak bisa dihapus.",
      },
      {
        judul: "Mengatur target hasil",
        peran: ["owner", "admin"],
        langkah: ["Buka tab Target hasil.", "Ubah Rencana hasil olahan atau batasnya.", "Tekan Simpan di baris itu."],
        gambar: "15-pengaturan",
        keterangan: "Target dipakai buat nandain produksi yang hasilnya di bawah rencana atau di luar batas wajar.",
      },
      {
        judul: "Mengatur lampiran wajib",
        peran: ["owner", "admin"],
        langkah: ["Buka tab Lampiran wajib.", "Pilih Wajib atau Opsional buat tiap berkas: nota PO, foto timbangan, bukti transfer, dan lainnya.", "Kalau perlu, ubah keterangannya, terus tekan Simpan."],
        gambar: "15-pengaturan-lampiran",
        keterangan: "Tab Lampiran wajib. Tiap berkas punya pilihan Wajib atau Opsional sendiri.",
        catatan: "Lampiran wajib yang belum ada nggak bikin pencatatan berhenti. Cuma ditandai Belum ada biar bisa dilengkapi.",
      },
      {"judul":"Menambah pemasok","peran":["owner","admin"],"langkah":["Buka tab Pemasok.","Tekan Tambah.","Isi Nama, Kontak, dan Catatan.","Tekan Simpan."],"gambar":"15-pengaturan-tambah","keterangan":"Form Tambah pemasok. Data yang udah nggak dipakai dinonaktifin lewat tombol Nonaktifkan."},
      {
        judul: "Menambah pembeli",
        peran: ["owner", "admin"],
        pengantar: "Isi Tempo bayar (hari), soalnya dipakai buat ngitung jatuh tempo invoice. Isi juga kontaknya, soalnya dipakai buat ngirim pengingat tagihan.",
        gambar: "15-pengaturan-pembeli",
        keterangan: "Tab Pembeli.",
      },
      {
        judul: "Isi saldo awal, modal, dan link CCTV buat dashboard owner",
        peran: ["admin"],
        langkah: [
          "Buka tab Dashboard owner.",
          "Isi Saldo awal kas sebelum pakai sistem, terus tekan Simpan. Saldo perusahaan di dashboard owner = ini + uang masuk - uang keluar di buku kas.",
          "Isi Total modal usaha, terus tekan Simpan. Ini dipakai buat ngitung balik modal (BEP).",
          "Di Link CCTV, tekan Tambah, isi nama kamera (misalnya Gudang) sama linknya (diawali https://), terus Simpan. Bisa beberapa kamera.",
        ],
        catatan: "Link CCTV cuma keliatan sama owner dan admin. Link yg udah nggak dipakai dinonaktifin, nggak dihapus.",
      },
      {
        judul: "Upload data master dari Excel",
        peran: ["admin", "qc", "petugas"],
        langkah: [
          "Buka tab Upload Excel.",
          "Pilih datanya: Pemasok, Pembeli, Produk, atau Barang penunjang.",
          "Tekan Unduh template, terus isi di Excel mulai baris ke 2. Contoh isinya ada di lembar Petunjuk.",
          "Pilih file Excel-nya (.xlsx). Sistem nampilin pratinjau: mana yg baru, diperbarui, sama, atau salah.",
          "Kalau ada yg salah, benerin di file sesuai nomor barisnya, terus pilih filenya lagi.",
          "Kalau udah bener semua, tekan Simpan, terus Ya, simpan sekarang.",
        ],
        catatan: "Nama yg udah ada nggak dibikin dobel, datanya diperbarui. Sel yg dikosongin di file nggak ngapus data yg udah ada. Kalau ada satu baris salah, nggak ada yg disimpan. Pemasok, pembeli, dan produk cuma bisa diupload Admin; barang penunjang juga bisa sama petugas. Tiap upload kecatat di Riwayat upload.",
      },
      {
        judul: "Grade dan kategori biaya",
        peran: ["owner", "admin"],
        pengantar: "Caranya sama: tekan Tambah, Ubah, atau Nonaktifkan di tab masing-masing. Urutannya nentuin urutan pilihan di form.",
        gambar: "15-pengaturan-grade",
        keterangan: "Tab Grade.",
      },
      {
        judul: "Kategori biaya",
        peran: ["owner", "admin"],
        pengantar: "Kategori nentuin pengelompokan biaya di buku kas dan laporan.",
        gambar: "15-pengaturan-kategori",
        keterangan: "Tab Kategori biaya.",
      },
    ],
  },
  {
    slug: "masalah",
    judul: "Kalau ada masalah",
    kelompok: "Bantuan",
    ringkas: "Masalah yang paling mungkin ketemu, sama cara ngatasinnya.",
    peran: SEMUA,
    tugas: [
      { judul: "Absen ditolak: di luar radius", pengantar: "Posisinya kejauhan dari titik lokasi kerja. Pesannya nyebutin jaraknya. Masuk ke area kerja, terus coba lagi. Kalau yakin udah di dalam, minta Super Admin ngecek titik lokasinya." },
      { judul: "Absen ditolak: GPS kurang akurat", pengantar: "Pindah ke tempat terbuka, tunggu sebentar, terus coba lagi." },
      { judul: "Kamera atau lokasi tidak muncul", pengantar: "Izinkan kamera dan lokasi buat situs ini di pengaturan browser, terus muat ulang halaman." },
      { judul: "Tautan aktivasi tidak bisa dibuka", pengantar: "Tautannya mungkin udah lewat 24 jam atau udah pernah dipakai. Minta Tautan atur sandi yang baru ke Super Admin." },
      { judul: "Sebuah menu atau tombol tidak ada", pengantar: "Menu dan tombol ikut izin jabatan. Kalau rasanya harusnya ada, tanya ke Super Admin." },
      { judul: "Tombol berwarna abu-abu", pengantar: "Syaratnya belum lengkap. Biasanya ada tulisan di dekat tombolnya, misalnya Lampirkan nota dulu, atau centang Nota menyusul kalau notanya belum ada." },
      { judul: "Isian belum tersimpan di HP", pengantar: "Biarin halamannya kebuka sampai sinyal balik dan muncul tulisan Semua tersimpan di server. Jangan hapus data browser sebelum itu." },
      { judul: "Tampilan masih yang lama", pengantar: "Muat ulang halaman. Kalau masih sama, tutup browser terus buka lagi." },
    ],
  },
];

/* Video panduan (masukan Mas Bisma poin 10). Direkam dari aplikasi asli dengan data contoh lewat scripts/video/rekam.mjs;
   berkasnya di public/tutorial/video/. Kalau tampilan berubah, rekam ulang pakai skrip yang sama. */
export const VIDEO: { berkas: string; judul: string; ringkas: string; slug: string }[] = [
  { berkas: "01-pembelian", judul: "1. Bikin PO pembelian ikan", ringkas: "Pilih pemasok, isi berat dan harga, terus ajukan. Termasuk kalau notanya nyusul.", slug: "pembelian" },
  { berkas: "02-persetujuan", judul: "2. Menyetujui PO", ringkas: "Cek kartu PO, terus setujui. Ada konfirmasi total dulu.", slug: "persetujuan" },
  { berkas: "03-terima-dan-cek-mutu", judul: "3. Terima ikan dan cek mutu", ringkas: "Petugas nyatet ikan datang, QC isi grade dan beratnya.", slug: "mutu" },
  { berkas: "04-produksi", judul: "4. Produksi loin", ringkas: "Mulai dari lot, isi loin per grade, hasil samping, limbah, susut, terus selesaikan.", slug: "produksi" },
  { berkas: "05-periksa-dan-stok", judul: "5. Periksa produksi dan masuk stok", ringkas: "QC meriksa, Owner menyetujui, hasilnya masuk stok sendiri.", slug: "stok" },
  { berkas: "06-penjualan", judul: "6. Jual, kirim, dan tagih", ringkas: "Bikin pesanan dari stok, kirim, terus terbitkan invoice.", slug: "penjualan" },
  { berkas: "07-proyek", judul: "7. Bikin proyek dan isi datanya", ringkas: "Ikan diterima dulu tanpa proyek. Besoknya bikin proyek di Rincian Proyek, terus mulai produksi pakai lot tadi.", slug: "siklus" },
];
