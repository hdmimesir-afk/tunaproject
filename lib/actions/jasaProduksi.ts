"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { requireIzin, TidakBerizin } from "@/lib/data/auth";
import { bacaAngka, keAngka } from "@/lib/format";
import { isKelompok, LABEL_KELOMPOK, type KelompokJasa } from "@/lib/logic/jasaProduksi";
import { keGram } from "@/lib/logic/grid";
import { createClient } from "@/lib/supabase/server";
import { pesanDb } from "./pesan";
import type { HasilForm } from "./auth";

/* Tarif jasa produksi per kg dan tagihan per batch (permintaan tim Katalis 1 Des 2026). */

async function izin(aksi: string): Promise<{ error: string } | null> {
  try {
    await requireIzin(aksi);
    return null;
  } catch (e) {
    if (e instanceof TidakBerizin) return { error: e.message };
    throw e;
  }
}

const dariJson = <T extends z.ZodType>(skema: T, pesan: string) =>
  z.string().transform((s, ctx): z.output<T> => {
    try {
      return skema.parse(JSON.parse(s));
    } catch {
      ctx.addIssue({ code: "custom", message: pesan });
      return z.NEVER;
    }
  });

const Kelompok = z.string().refine(isKelompok, "Kelompok hasilnya nggak dikenal");

const FormTarif = z.object({
  tarif: dariJson(z.array(z.object({ kelompok: Kelompok, harga: z.string().max(20) })).min(1).max(20), "Isian tarifnya nggak kebaca"),
  alasan: z.string().trim().max(500).default(""),
});

/** Simpan tarif per kg semua kelompok sekaligus. Kosong = nol (belum diisi). */
export async function simpanTarifJasa(_: HasilForm, fd: FormData): Promise<HasilForm> {
  const tolak = await izin("tarif_jasa.kelola");
  if (tolak) return tolak;
  const p = FormTarif.safeParse(Object.fromEntries(fd.entries()));
  if (!p.success) return { kolom: z.flattenError(p.error).fieldErrors };
  const tarif: { kelompok: string; harga_per_kg: number }[] = [];
  for (const t of p.data.tarif) {
    const n = t.harga.trim() === "" ? 0 : keAngka(t.harga, 2);
    if (n === null || n > 100_000_000) return { error: `Tarif ${LABEL_KELOMPOK[t.kelompok as KelompokJasa]} nggak kebaca. Tulis angkanya aja, misalnya 15.000.` };
    tarif.push({ kelompok: t.kelompok, harga_per_kg: n });
  }
  const sb = await createClient();
  const { data, error } = await sb.rpc("simpan_tarif_jasa", { p_tarif: tarif, p_alasan: p.data.alasan });
  if (error) return { error: pesanDb(error) };
  refresh();
  return { pesan: Number(data) > 0 ? "Tarif udah disimpan." : "Nggak ada tarif yang berubah." };
}

const FormTagihan = z.object({
  siklusId: z.uuid("Batch-nya nggak valid"),
  tanggal: z.iso.date("Isi tanggal tagihan"),
  alasan: z.string().trim().max(500).default(""),
  baris: dariJson(z.array(z.object({ kelompok: Kelompok, kg: z.string().max(20), tarif: z.string().max(20) })).max(20), "Isian tagihannya nggak kebaca"),
});

/** Bikin tagihan satu batch (invoice langsung terbit), atau perbarui yang udah ada (wajib alasan). Baris tanpa berat dilewatin. */
export async function simpanTagihanJasa(_: HasilForm, fd: FormData): Promise<HasilForm> {
  const tolak = (await izin("tarif_jasa.kelola")) ?? (await izin("invoice.write"));
  if (tolak) return tolak;
  const p = FormTagihan.safeParse(Object.fromEntries(fd.entries()));
  if (!p.success) return { kolom: z.flattenError(p.error).fieldErrors };
  const baris: { kelompok: string; kg: number; harga_per_kg: number }[] = [];
  for (const b of p.data.baris) {
    if (b.kg.trim() === "" || bacaAngka(b.kg) === 0) continue;
    const g = keGram(b.kg);
    if (g === null) return { error: "Ada berat yang nggak kebaca. Pakai koma buat desimal, maksimal 3 angka di belakang koma." };
    const tarif = keAngka(b.tarif, 2);
    if (tarif === null || tarif <= 0) return { error: "Ada kelompok yang beratnya keisi tapi tarifnya belum. Isi tarifnya dulu." };
    baris.push({ kelompok: b.kelompok, kg: g / 1000, harga_per_kg: tarif });
  }
  if (baris.length === 0) return { error: "Isi minimal satu kelompok yang ada beratnya." };
  const sb = await createClient();
  const { data, error } = await sb.rpc("simpan_tagihan_jasa_produksi", {
    p_cycle: p.data.siklusId, p_baris: baris, p_tanggal: p.data.tanggal, p_alasan: p.data.alasan,
  });
  if (error) return { error: pesanDb(error) };
  refresh();
  return { pesan: p.data.alasan ? "Tagihan udah diperbarui, invoice-nya dihitung ulang." : "Tagihan udah dibikin dan invoice-nya terbit.", id: typeof data === "string" ? data : undefined };
}
