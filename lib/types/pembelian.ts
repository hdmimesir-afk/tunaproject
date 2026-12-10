import type { MetodeBayar } from "./pembayaran";

/* Bentuk baris dari view dan tabel Fase 2. Angka numeric dari PostgREST datang sebagai number. */

export type StatusPO = "draf" | "diajukan" | "perlu_revisi" | "disetujui" | "ditolak";
export type StatusApv = "diajukan" | "diperiksa" | "perlu_revisi" | "disetujui" | "ditolak";
export type StatusTerima = "belum" | "sebagian" | "selesai";
export type StatusBayar = "belum" | "sebagian" | "lunas";
export type JenisDokumen = "nota" | "bukti_transfer" | "surat_jalan" | "foto_timbangan" | "tanda_terima" | "tagihan" | "invoice" | "kwitansi" | "lainnya";
export type RefDokumen = "purchase_orders" | "payments" | "lots" | "sales_orders" | "invoices" | "customer_payments" | "expenses" | "storage_units";

export type POBaris = {
  id: string;
  /** Kosong sampai disetujui: PO dari penerimaan baru dapat kode waktu disetujui. */
  kode: string | null;
  tanggal: string;
  supplier_id: string;
  supplier_nama: string;
  cycle_id: string | null;
  siklus_kode: string | null;
  kg: number;
  harga_per_kg: number;
  total: number;
  catatan: string;
  status_persetujuan: StatusPO;
  harga_acuan: number | null;
  kg_diterima: number;
  status_terima: StatusTerima;
  total_bayar: number;
  status_bayar: StatusBayar;
  /** Diajukan tanpa nota dengan tanda "nota menyusul". */
  nota_menyusul: boolean;
  jml_nota: number;
  /** Kode lot yang masuk PO ini. */
  lot_kode?: string;
  proyek_nama?: string | null;
};

/** Harga per grade di satu PO (grading tuna utuh = dasar harga ke nelayan). kg 0 = grade yang udah nggak dipakai. */
export type BarisPO = { id: string; grade_id: string; kg: number; harga_per_kg: number; jumlah: number; grades: { kode: string } | null };

/** Aturan lampiran dari admin: wajib atau opsional per jenis berkas untuk satu jenis catatan. */
export type AturanLampiran = { id: string; ref_tabel: "purchase_orders" | "lots" | "payments"; jenis: JenisDokumen; wajib: boolean; keterangan: string; urutan: number };
/** Pemegang satu tugas pilihan admin (misalnya menyetujui PO). */
export type PemegangTugas = { aksi: string; role_id: string; role_nama: string; nama: string };

export type Pengajuan = {
  id: string;
  kode: string;
  jenis: string;
  ref_tabel: string;
  ref_id: string;
  judul: string;
  jumlah: number;
  status: StatusApv;
  diajukan_oleh: string;
  diajukan_pada: string;
  diperiksa_oleh: string | null;
  diperiksa_pada: string | null;
  catatan_periksa: string;
  disetujui_oleh: string | null;
  disetujui_pada: string | null;
  catatan_revisi: string;
  alasan_tolak: string;
  batch_id: string | null;
  po_kode: string | null;
  po_kg: number | null;
  harga_per_kg: number | null;
  harga_acuan: number | null;
  supplier_nama: string;
  jml_nota: number;
  nota_menyusul?: boolean;
  /** Rincian pengajuan dari database: baris per grade, lot asal, dan tanda koreksi. */
  payload?: {
    baris?: { grade: string; kg: number; harga_per_kg: number; jumlah: number }[];
    lot?: string;
    koreksi?: boolean;
    alasan?: string;
    total_lama?: number;
  } | null;
};

export type Dokumen = {
  id: string;
  ref_tabel: RefDokumen;
  ref_id: string;
  jenis: JenisDokumen;
  nama_asli: string;
  ukuran: number;
  tipe: string;
  dibuat_pada: string;
  dibuat_oleh: string | null;
};

export type LotBaris = {
  id: string;
  kode: string;
  /** Kosong selama lot belum diajukan pembeliannya. */
  po_id: string | null;
  /** Kosong sampai PO-nya disetujui (kode PO terbit waktu disetujui). */
  po_kode: string | null;
  supplier_id: string;
  cycle_id: string | null;
  tanggal_terima: string;
  kg: number;
  sisa_kg: number;
  qc: "menunggu" | "lulus" | "ditahan";
  sebelum_disetujui: boolean;
  catatan: string;
  qc_catatan: string;
  grade_id: string | null;
  suppliers: { nama: string } | null;
  grades: { kode: string; nama: string } | null;
  /** Proyek (batch/bongkaran). */
  cycles?: { kode: string; nama?: string } | null;
  /** PO-nya, cuma kebaca sama yang boleh lihat pembelian. */
  purchase_orders?: { kode: string | null; status_persetujuan: StatusPO } | null;
  /** Berat per grade dari cek mutu. Baris ber-kg 0 = grade yang sudah dikeluarkan. */
  lot_grades?: { grade_id: string; kg: number; grades: { kode: string } | null }[];
  /** Jumlah ekor (diisi manual, atau dihitung dari ekornya kalau dicatat per ekor). */
  jumlah_ekor?: number | null;
  /** Jenis ikan (berat total). Lot per ekor: jenisnya di tiap ekor. */
  jenis_ikan?: string;
  /** Ekor-ekornya kalau lot dicatat per ekor. Yang batal = dibuang lewat koreksi. */
  lot_ekor?: EkorLot[];
};

/** Satu ekor di penerimaan per ekor. kg_bayar = kg dikurangi potongan gancu. */
export type EkorLot = {
  id: string;
  urutan: number;
  no_tag: string;
  spesies: string;
  kg: number;
  grade_id: string | null;
  gancu: number;
  potongan_kg: number;
  kg_bayar: number;
  batal: boolean;
};

export type BayarBaris = {
  metode_bayar: MetodeBayar | null;
  id: string;
  kode: string;
  po_id: string;
  jumlah: number;
  tanggal: string;
  catatan: string;
  dibuat_oleh: string | null;
  batal?: boolean;
  alasan_batal?: string;
};

export type POSiapTerima = {
  po_id: string;
  kode: string;
  supplier_nama: string;
  kg: number;
  kg_diterima: number;
  status_persetujuan: StatusPO;
  tanggal: string;
};

export type Pengguna = { nama: string; role: string };
export type Opsi = { id: string; label: string };
