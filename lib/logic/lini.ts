/* Lini bisnis buat keuangan (25 Nov 2026): jual loin, jasa proses loin, titip barang, jasa ABF (30 Des 2026). Murni tanpa I/O. */

export type LiniBiaya = "jual" | "jasa" | "titip" | "abf";

export const LABEL_LINI_BIAYA: Record<LiniBiaya, string> = { jual: "Jual loin", jasa: "Jasa proses loin", titip: "Titip barang", abf: "Jasa ABF" };

/** Lini bisnis satu invoice. Invoice Jasa ABF selalu lini ABF. Sisanya ikut proyeknya; kalau tanpa proyek,
    jasa produksi = jasa, gudang dingin = titip, sisanya jual. */
export function liniInvoice(jenis: string, liniProyek: string | null | undefined): LiniBiaya {
  if (jenis === "jasa_abf") return "abf";
  if (liniProyek === "jual" || liniProyek === "jasa" || liniProyek === "titip") return liniProyek;
  return jenis === "jasa_produksi" ? "jasa" : jenis === "gudang_dingin" ? "titip" : "jual";
}
