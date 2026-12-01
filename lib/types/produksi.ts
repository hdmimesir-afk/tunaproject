/* Bentuk baris dari view dan tabel Fase 3. Angka numeric dari PostgREST datang sebagai number. */

export type StatusProduksi = "berjalan" | "selesai" | "diperiksa_qc" | "diperiksa";

export type ProduksiBaris = {
  id: string;
  kode: string;
  tanggal: string;
  status: StatusProduksi;
  cycle_id: string | null;
  siklus_kode: string | null;
  catatan: string;
  masuk_kg: number;
  loin_kg: number;
  jumlah_loin: number;
  samping_kg: number;
  limbah_kg: number | null;
  susut_kg: number | null;
  belum_jelas_kg: number;
  hasil_pct: number;
  belum_jelas_pct: number;
  penjelasan_selisih: string;
  selisih_diterima: boolean;
  catatan_perbaikan: string;
  selesai_oleh: string | null;
  selesai_pada: string | null;
  qc_oleh: string | null;
  qc_pada: string | null;
  owner_oleh: string | null;
  owner_pada: string | null;
  dibuat_pada: string;
  /** Berat ikan dari PT (jasa produksi). Null kalau ikannya dari lot pembelian. */
  kg_masuk_pt?: number | null;
  proyek_nama?: string | null;
  lini_bisnis?: LiniBisnis;
  pt_id?: string | null;
  pt_nama?: string | null;
  /** Hasilnya udah masuk stok: hasil di stok jadi batas bawah koreksi timbangan. */
  sudah_stok?: boolean;
  /** Jumlah ekor yang masuk produksi (boleh kosong). */
  jumlah_ekor?: number | null;
  /** Total berat loin dan jumlah potong loin sebelum digrading (24 Nov 2026, boleh kosong). */
  loin_berat_total?: number | null;
  loin_jumlah_total?: number | null;
  /** Loin CO atau natural (1 Des 2026), buat kelompok tarif jasa produksi. Kosong sebelum migrasinya jalan. */
  perlakuan_loin?: "co" | "natural" | null;
};

/** Lot asal produksi: berat lot, jumlah ekor, dan grade tuna utuhnya (berat dibayar per grade). */
export type LotAsal = { id: string; kode?: string; kg: number; jumlah_ekor: number | null; jenis?: string; grade: { kode: string; kg: number }[] };

/** Lini bisnis proyek: jual (ikan kita), jasa (ikan dari PT, kita olah), titip (cuma disimpan). */
export type LiniBisnis = "jual" | "jasa" | "titip";
export const LABEL_LINI: Record<LiniBisnis, string> = {
  jual: "Jasa produksi ikan (jual)",
  jasa: "Jasa produksi (ikan dari PT)",
  titip: "Titip saja",
};
/** Proyek buat pilihan di form produksi dan titipan. */
export type ProyekOpsi = { id: string; label: string; lini_bisnis: LiniBisnis; pt_id: string | null };

export type AlokasiLot = { id: string; lot_id: string; lot_kode: string; kg: number };
export type ItemLoin = {
  id: string;
  no_ekor: number | null;
  no_loin: number;
  grade_id: string;
  kg: number;
  versi: number;
  batal: boolean;
  alasan_batal: string;
};
/** Berat loin total per grade (cara sehari-hari). Kg 0 = grade itu dikosongkan lagi. */
export type LoinTotal = { id: string; grade_id: string; kg: number };
export type Ekor = { id: string; no_ekor: number; berat_utuh_kg: number };
export type KomponenSamping = { id: string; category_id: string; kg: number };
export type RiwayatLoin = { id: number; item_id: string; aksi: "tambah" | "koreksi" | "batal"; sebelum: Record<string, unknown> | null; sesudah: Record<string, unknown>; oleh: string | null; pada: string };
export type LotSiap = {
  id: string; kode: string; sisa_kg: number; grade_kode: string | null; supplier_nama: string; kg?: number; jumlah_ekor?: number | null; cycle_id?: string | null;
  /** Berat lot yang lagi diolah di produksi yang belum disetujui Owner (info aja). */
  sedang_kg?: number;
  /** Jenis ikan (per ekor: dari ekornya). */
  jenis?: string;
  /** Proyek yang udah ngiket lot ini (satu lot satu proyek). Null kalau belum. */
  proyek?: string | null;
};
