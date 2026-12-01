import type { KelompokJasa, SumberBerat } from "@/lib/logic/jasaProduksi";

/** Tarif jasa produksi per kg satu kelompok hasil (1 Des 2026). Nol = belum diisi. */
export type TarifJasa = { id: string; kelompok: KelompokJasa; nama: string; keterangan: string; harga_per_kg: number; urutan: number };

/** Satu baris tagihan per kg yang udah ditagih. */
export type BarisTagihanJasa = { kelompok: KelompokJasa; kg: number; harga_per_kg: number; jumlah: number };

/** Satu batch (proyek jasa): hasil produksinya per sumber dan tagihannya kalau udah ada. */
export type BatchJasa = {
  cycle_id: string;
  kode: string;
  nama: string;
  status: string;
  pt_id: string | null;
  pt_nama: string | null;
  jumlah_produksi: number;
  produksi_berjalan: number;
  tanggal_awal: string | null;
  berat: SumberBerat[];
  order_id: string | null;
  order_kode: string | null;
  order_tanggal: string | null;
  invoice_id: string | null;
  invoice_kode: string | null;
  subtotal: number | null;
  diskon: number | null;
  pajak: number | null;
  total: number | null;
  tagihan: BarisTagihanJasa[];
};
