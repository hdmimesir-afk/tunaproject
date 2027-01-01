"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { AngkaId } from "@/lib/logic/angkaZod";
import { requireIzin, TidakBerizin } from "@/lib/data/auth";
import { keGram } from "@/lib/logic/grid";
import { createClient } from "@/lib/supabase/server";
import { dariInputWib } from "@/lib/waktu";
import { pesanDb } from "./pesan";
import type { HasilForm } from "./auth";

async function izin(aksi: string): Promise<{ error: string } | null> {
  try {
    await requireIzin(aksi);
    return null;
  } catch (e) {
    if (e instanceof TidakBerizin) return { error: e.message };
    throw e;
  }
}

const kgDariGram = (g: number) => g / 1000;

async function panggil(aksi: string, fn: string, args: Record<string, unknown>, pesan: string): Promise<HasilForm> {
  const tolak = await izin(aksi);
  if (tolak) return tolak;
  const supabase = await createClient();
  const { data, error } = await supabase.rpc(fn, args);
  if (error) return { error: pesanDb(error) };
  refresh();
  return { pesan, id: typeof data === "string" ? data : undefined };
}

const Kg = z.string().trim().transform((s, ctx) => {
  const g = keGram(s);
  if (g === null) {
    ctx.addIssue({ code: "custom", message: "Isi berat lebih dari nol, maksimal 3 desimal" });
    return z.NEVER;
  }
  return kgDariGram(g);
});
const Opsional = z.string().trim().transform((s) => (s === "" ? null : s));
/** Tarif Rp/kg yg boleh kosong (kosong = nggak diubah / ikut tarif umum). */
const TarifOpsional = (pesan: string) => {
  const angka = AngkaId({ pesan, min: 0, max: 100_000_000 });
  return z.string().trim().optional().transform((s, ctx): number | null => {
    if (!s) return null;
    const r = angka.safeParse(s);
    if (r.success) return r.data;
    ctx.addIssue({ code: "custom", message: r.error.issues[0]?.message ?? pesan });
    return z.NEVER;
  });
};

/** Tanggal + jam (input datetime-local, WIB) yg boleh kosong: kosong = sekarang. Nggak boleh lewat dari sekarang (30 Des 2026). */
const WaktuOpsional = (pesan: string) => z.string().trim().optional().transform((s, ctx): string | null => {
  if (!s) return null;
  const iso = dariInputWib(s);
  if (!iso) {
    ctx.addIssue({ code: "custom", message: `Isi ${pesan} yang bener` });
    return z.NEVER;
  }
  if (new Date(iso).getTime() > Date.now() + 5 * 60_000) {
    ctx.addIssue({ code: "custom", message: `${pesan[0].toUpperCase()}${pesan.slice(1)} nggak boleh lewat dari sekarang` });
    return z.NEVER;
  }
  return iso;
});

/* ------------------------------------------------------- ambil stok */
const FormAmbil = z.object({ unitId: z.uuid(), kg: Kg, alasan: z.string().trim().max(300), keluar: WaktuOpsional("tanggal keluar") });

export async function ambilStok(_: HasilForm, fd: FormData): Promise<HasilForm> {
  const p = FormAmbil.safeParse(Object.fromEntries(fd.entries()));
  if (!p.success) return { kolom: z.flattenError(p.error).fieldErrors };
  // Titipan perlu izin gudang, stok sendiri perlu izin stok; database memutuskan sesuai pemilik unit.
  const tolak = (await izin("stok.write")) && (await izin("gudang.write"));
  if (tolak) return tolak;
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("ambil_stok", {
    p_unit: p.data.unitId, p_kg: p.data.kg, p_alasan: p.data.alasan, ...(p.data.keluar ? { p_keluar: p.data.keluar } : {}),
  });
  if (error) return { error: pesanDb(error) };
  refresh();
  const jumlah = (data as { jumlah: number | null } | null)?.jumlah;
  return { pesan: jumlah ? `Stok diambil. Tagihan jasa dibuat: Rp${jumlah.toLocaleString("id-ID")}.` : "Stok diambil." };
}

/* ---------------------------------------------------------- koreksi */
/* Jalur lama "masukkan hasil produksi" dan "ajukan koreksi stok" udah ditutup (22 Nov 2026): stok masuk otomatis dari
   produksi yg disetujui Owner, koreksinya lewat Koreksi produksi. Yang tersisa cuma mutusin pengajuan lama yg masih nunggu. */

export async function putuskanKoreksi(_: HasilForm, fd: FormData): Promise<HasilForm> {
  const p = z.object({ gerakId: z.uuid(), setuju: z.enum(["ya", "tidak"]), catatan: z.string().trim().max(300) }).safeParse(Object.fromEntries(fd.entries()));
  if (!p.success) return { error: "Datanya nggak valid." };
  return panggil("stok.setuju", "putuskan_koreksi_stok", { p_movement: p.data.gerakId, p_setuju: p.data.setuju === "ya", p_catatan: p.data.catatan },
    p.data.setuju === "ya" ? "Koreksi disetujui, stoknya udah diperbarui." : "Koreksi ditolak.");
}

/* ----------------------------------------------------------- titipan */
const FormTitipan = z.object({
  buyerId: z.uuid("Pilih pelanggan"),
  productId: z.uuid("Pilih produk"),
  gradeId: Opsional.pipe(z.uuid().nullable()),
  kondisi: z.enum(["fresh", "beku"], "Pilih fresh atau beku"),
  kg: Kg,
  lokasi: z.string().trim().max(60),
  ruanganId: Opsional.pipe(z.uuid().nullable()).optional(),
  perluAbf: z.string().optional(),
  catatan: z.string().trim().max(300),
  siklusId: Opsional.pipe(z.uuid().nullable()).optional(),
  // Spesies barang titipan (27 Nov 2026), misalnya cumi atau tuna sirip kuning. Boleh kosong.
  spesies: z.string().trim().max(60, "Maksimal 60 huruf").optional().transform((s) => s ?? ""),
  // Tarif titipan ini (30 Des 2026): keisi otomatis dari tarif umum, bisa diganti per pelanggan.
  tarifSimpan: TarifOpsional("Isi tarif simpan"),
  tarifAbf: TarifOpsional("Isi harga ABF"),
  // Tanggal dan jam masuk (30 Des 2026), keisi sekarang tapi bisa diganti kalau dicatat belakangan.
  masuk: WaktuOpsional("tanggal masuk"),
});

/** Abis terima titipan: simpan tarif titipannya (fungsi terpisah, biar fungsi terima lama nggak berubah). */
async function aturTarif(unitId: string | undefined, tarifSimpan: number | null, tarifAbf: number | null): Promise<string | null> {
  if (!unitId || (tarifSimpan === null && tarifAbf === null)) return null;
  const supabase = await createClient();
  const { error } = await supabase.rpc("atur_tarif_titipan", { p_unit: unitId, p_tarif_simpan: tarifSimpan, p_tarif_abf: tarifAbf, p_alasan: "" });
  return error ? pesanDb(error) : null;
}

/** Abis terima atau koreksi titipan: isi spesiesnya (fungsi terpisah, biar fungsi terima/koreksi lama nggak berubah). */
async function aturSpesies(unitId: string | undefined, spesies: string, alasan = ""): Promise<string | null> {
  if (!unitId) return null;
  const supabase = await createClient();
  const { error } = await supabase.rpc("atur_spesies_titipan", { p_unit: unitId, p_spesies: spesies, p_alasan: alasan });
  return error ? pesanDb(error) : null;
}

export async function terimaTitipan(_: HasilForm, fd: FormData): Promise<HasilForm> {
  const p = FormTitipan.safeParse(Object.fromEntries(fd.entries()));
  if (!p.success) return { kolom: z.flattenError(p.error).fieldErrors };
  const hasil = await panggil("gudang.write", "terima_titipan", {
    p_buyer: p.data.buyerId, p_product: p.data.productId, p_grade: p.data.gradeId, p_kondisi: p.data.kondisi, p_kg: p.data.kg,
    p_lokasi: p.data.lokasi, p_perlu_abf: p.data.perluAbf === "on", p_catatan: p.data.catatan,
    ...(p.data.ruanganId ? { p_room: p.data.ruanganId } : {}),
    ...(p.data.siklusId ? { p_cycle: p.data.siklusId } : {}),
    ...(p.data.masuk ? { p_masuk: p.data.masuk } : {}),
  }, "Titipan diterima.");
  if (hasil?.error || hasil?.kolom) return hasil;
  const salahTarif = await aturTarif(hasil?.id, p.data.tarifSimpan, p.data.perluAbf === "on" ? p.data.tarifAbf : null);
  if (salahTarif) return { ...hasil, error: `Titipan kesimpan, tapi tarifnya belum: ${salahTarif}. Atur lewat tombol Tarif di daftar titipan.` };
  if (!p.data.spesies) return hasil;
  const salah = await aturSpesies(hasil?.id, p.data.spesies);
  return salah ? { ...hasil, error: `Titipan kesimpan, tapi spesiesnya belum: ${salah}` } : hasil;
}

/** Ganti tarif satu titipan (30 Des 2026). Ganti angka yg udah ada wajib alasan, kecatat di riwayat koreksi. */
export async function ubahTarifTitipan(_: HasilForm, fd: FormData): Promise<HasilForm> {
  const p = z.object({
    unitId: z.uuid(),
    tarifSimpan: TarifOpsional("Isi tarif simpan"),
    tarifAbf: TarifOpsional("Isi harga ABF"),
    alasan: z.string().trim().max(500, "Maksimal 500 huruf"),
  }).safeParse(Object.fromEntries(fd.entries()));
  if (!p.success) return { kolom: z.flattenError(p.error).fieldErrors };
  return panggil("gudang.write", "atur_tarif_titipan", {
    p_unit: p.data.unitId, p_tarif_simpan: p.data.tarifSimpan, p_tarif_abf: p.data.tarifAbf, p_alasan: p.data.alasan,
  }, "Tarif titipan disimpan.");
}

/** Koreksi jumlah hari tagihan simpan yg belum masuk invoice (1 Jan 2027). Jumlah dihitung ulang, wajib alasan. */
export async function koreksiHariTagihan(_: HasilForm, fd: FormData): Promise<HasilForm> {
  const p = z.object({
    tagihanId: z.uuid(),
    hari: z.coerce.number({ message: "Isi jumlah hari" }).int("Isi angka bulat").min(1, "Minimal 1 hari").max(3650, "Maksimal 3650 hari"),
    alasan: z.string().trim().min(1, "Tulis alasan koreksinya").max(500, "Maksimal 500 huruf"),
  }).safeParse(Object.fromEntries(fd.entries()));
  if (!p.success) return { kolom: z.flattenError(p.error).fieldErrors };
  return panggil("gudang.write", "koreksi_hari_tagihan", {
    p_charge: p.data.tagihanId, p_hari: p.data.hari, p_alasan: p.data.alasan,
  }, "Hari tagihan dikoreksi.");
}

/* ----------------------------------------------------- ruangan gudang */
export async function pindahRuangan(_: HasilForm, fd: FormData): Promise<HasilForm> {
  const p = z.object({ unitId: z.uuid(), ruanganId: z.uuid("Pilih ruangan tujuan") }).safeParse(Object.fromEntries(fd.entries()));
  if (!p.success) return { kolom: z.flattenError(p.error).fieldErrors };
  // Titipan perlu izin gudang, stok sendiri perlu izin stok; database memutuskan sesuai pemilik unit.
  const tolak = (await izin("stok.write")) && (await izin("gudang.write"));
  if (tolak) return tolak;
  const supabase = await createClient();
  const { error } = await supabase.rpc("pindah_ruangan", { p_unit: p.data.unitId, p_room: p.data.ruanganId });
  if (error) return { error: pesanDb(error) };
  refresh();
  return { pesan: "Unit dipindahkan ke ruangan baru." };
}

const FormRuangan = z.object({
  ruanganId: z.uuid(),
  kapasitas: z.string().trim().transform((s, ctx) => {
    const g = keGram(s);
    if (g === null) {
      ctx.addIssue({ code: "custom", message: "Isi kapasitas lebih dari nol, maksimal 3 desimal" });
      return z.NEVER;
    }
    return kgDariGram(g);
  }),
  dikonfirmasi: z.string().optional(),
  catatan: z.string().trim().max(300),
  aktif: z.string().optional(),
});

export async function ubahRuangan(_: HasilForm, fd: FormData): Promise<HasilForm> {
  const p = FormRuangan.safeParse(Object.fromEntries(fd.entries()));
  if (!p.success) return { kolom: z.flattenError(p.error).fieldErrors };
  return panggil("pengaturan.write", "ubah_ruangan", {
    p_room: p.data.ruanganId, p_kapasitas: p.data.kapasitas, p_dikonfirmasi: p.data.dikonfirmasi === "on", p_catatan: p.data.catatan, p_aktif: p.data.aktif === "on",
  }, "Ruangan disimpan.");
}

/* ------------------------------------------------- stok penunjang */
const Jumlah = z.string().trim().transform((s, ctx) => {
  const g = keGram(s);
  if (g === null) {
    ctx.addIssue({ code: "custom", message: "Isi jumlah lebih dari nol, maksimal 3 desimal" });
    return z.NEVER;
  }
  return kgDariGram(g);
});
const TanggalOpsional = z.string().trim().transform((s) => (s === "" ? null : s)).pipe(z.iso.date("Tanggal tidak valid").nullable());

const FormBarang = z.object({
  barangId: Opsional.pipe(z.uuid().nullable()),
  kategori: z.enum(["kerja", "pekerja"], "Pilih kategori"),
  nama: z.string().trim().min(1, "Isi nama barang").max(100),
  satuan: z.string().trim().min(1, "Isi satuan, misalnya pcs atau box").max(20),
  minimum: z.string().trim().transform((s, ctx) => {
    if (s === "") return 0;
    const g = keGram(s);
    if (g === null) {
      ctx.addIssue({ code: "custom", message: "Isi angka lebih dari nol, maksimal 3 desimal (atau kosongin aja)" });
      return z.NEVER;
    }
    return kgDariGram(g);
  }),
  lokasi: z.string().trim().max(60),
  keterangan: z.string().trim().max(300),
  aktif: z.string().optional(),
});

/** Tambah atau ubah barang penunjang. Barang tidak dihapus; yang tidak dipakai lagi dinonaktifkan. */
export async function simpanBarang(_: HasilForm, fd: FormData): Promise<HasilForm> {
  const p = FormBarang.safeParse(Object.fromEntries(fd.entries()));
  if (!p.success) return { kolom: z.flattenError(p.error).fieldErrors };
  return panggil("stok.write", "simpan_barang", {
    p_id: p.data.barangId, p_kategori: p.data.kategori, p_nama: p.data.nama, p_satuan: p.data.satuan, p_minimum: p.data.minimum,
    p_lokasi: p.data.lokasi, p_keterangan: p.data.keterangan, p_aktif: p.data.barangId ? p.data.aktif === "on" : true,
  }, p.data.barangId ? "Barang disimpan." : "Barang ditambahkan.");
}

export async function barangMasuk(_: HasilForm, fd: FormData): Promise<HasilForm> {
  const p = z.object({ barangId: z.uuid(), jumlah: Jumlah, tanggal: TanggalOpsional, catatan: z.string().trim().max(300) }).safeParse(Object.fromEntries(fd.entries()));
  if (!p.success) return { kolom: z.flattenError(p.error).fieldErrors };
  return panggil("stok.write", "catat_barang_masuk", { p_item: p.data.barangId, p_jumlah: p.data.jumlah, p_tanggal: p.data.tanggal, p_catatan: p.data.catatan }, "Barang masuk dicatat.");
}

export async function barangKeluar(_: HasilForm, fd: FormData): Promise<HasilForm> {
  const p = z.object({ barangId: z.uuid(), jumlah: Jumlah, tanggal: TanggalOpsional, penerima: z.string().trim().max(100), catatan: z.string().trim().max(300) }).safeParse(Object.fromEntries(fd.entries()));
  if (!p.success) return { kolom: z.flattenError(p.error).fieldErrors };
  return panggil("stok.write", "catat_barang_keluar", {
    p_item: p.data.barangId, p_jumlah: p.data.jumlah, p_tanggal: p.data.tanggal, p_penerima: p.data.penerima, p_catatan: p.data.catatan,
  }, "Barang keluar dicatat.");
}

export async function koreksiBarang(_: HasilForm, fd: FormData): Promise<HasilForm> {
  const p = z.object({
    barangId: z.uuid(),
    selisih: z.string().trim().transform((s, ctx) => {
      const minus = s.startsWith("-");
      const g = keGram(minus ? s.slice(1) : s);
      if (g === null) {
        ctx.addIssue({ code: "custom", message: "Isi selisih jumlah (boleh minus), maksimal 3 desimal" });
        return z.NEVER;
      }
      return kgDariGram(minus ? -g : g);
    }),
    alasan: z.string().trim().min(1, "Tulis alasan").max(300),
  }).safeParse(Object.fromEntries(fd.entries()));
  if (!p.success) return { kolom: z.flattenError(p.error).fieldErrors };
  return panggil("stok.write", "koreksi_barang", { p_item: p.data.barangId, p_selisih: p.data.selisih, p_alasan: p.data.alasan }, "Koreksi dicatat.");
}

/* ------------------------------------------------------------- tarif */
const FormTarif = z.object({
  jenis: z.enum(["simpan", "abf", "transit"]),
  tarif: AngkaId({ pesan: "Isi tarif", min: 0, max: 100_000_000 }),
  minimumHari: z.coerce.number().int().min(1, "Minimal 1 hari").max(365),
  masaTransitJam: z.coerce.number().int().min(0).max(72),
  dasarBerat: z.enum(["masuk", "keluar"]),
  berlakuDari: z.iso.date("Isi tanggal berlaku"),
  dikonfirmasi: z.string().optional(),
  catatan: z.string().trim().max(300),
});

export async function ubahTarif(_: HasilForm, fd: FormData): Promise<HasilForm> {
  const p = FormTarif.safeParse(Object.fromEntries(fd.entries()));
  if (!p.success) return { kolom: z.flattenError(p.error).fieldErrors };
  return panggil("pengaturan.write", "ubah_tarif", {
    p_jenis: p.data.jenis, p_tarif: Math.round(p.data.tarif * 100) / 100, p_minimum_hari: p.data.minimumHari, p_masa_transit_jam: p.data.masaTransitJam,
    p_dasar_berat: p.data.dasarBerat, p_berlaku_dari: p.data.berlakuDari, p_dikonfirmasi: p.data.dikonfirmasi === "on", p_catatan: p.data.catatan,
  }, "Tarif disimpan. Tagihan lama tetap pakai tarif pas ikannya masuk.");
}

/* ------------------------------------------------------------ jadwal */
const FormBooking = z.object({
  jenis: z.enum(["produksi", "abf"], "Pilih jenis"),
  partnerId: Opsional.pipe(z.uuid().nullable()),
  label: z.string().trim().min(1, "Isi keterangan").max(120),
  mulai: z.string().transform((s, ctx) => dariInputWib(s) ?? (ctx.addIssue({ code: "custom", message: "Isi jam mulai" }), z.NEVER)),
  selesai: z.string().transform((s, ctx) => dariInputWib(s) ?? (ctx.addIssue({ code: "custom", message: "Isi jam selesai" }), z.NEVER)),
  kg: z.string().trim().transform((s) => (s === "" ? null : keGram(s))),
  catatan: z.string().trim().max(300),
});

export async function buatBooking(_: HasilForm, fd: FormData): Promise<HasilForm> {
  const p = FormBooking.safeParse(Object.fromEntries(fd.entries()));
  if (!p.success) return { kolom: z.flattenError(p.error).fieldErrors };
  return panggil("gudang.write", "buat_booking", {
    p_jenis: p.data.jenis, p_partner: p.data.partnerId, p_label: p.data.label, p_mulai: p.data.mulai, p_selesai: p.data.selesai,
    p_kg: p.data.kg === null ? null : kgDariGram(p.data.kg), p_catatan: p.data.catatan,
  }, "Jadwal dibuat.");
}

export async function pindahBooking(_: HasilForm, fd: FormData): Promise<HasilForm> {
  const p = z.object({ bookingId: z.uuid(), mulai: z.string() }).safeParse(Object.fromEntries(fd.entries()));
  if (!p.success) return { error: "Datanya nggak valid." };
  const mulai = p.data.mulai === "" ? null : dariInputWib(p.data.mulai);
  if (p.data.mulai !== "" && !mulai) return { kolom: { mulai: ["Isi jam mulai baru"] } };
  return panggil("gudang.write", "pindah_booking", { p_id: p.data.bookingId, p_mulai: mulai }, mulai ? "Jadwal dipindah." : "Jadwal dipindah ke jam kosong pertama.");
}

export async function batalkanBooking(_: HasilForm, fd: FormData): Promise<HasilForm> {
  const p = z.object({ bookingId: z.uuid(), alasan: z.string().trim().min(1, "Tulis alasan").max(300) }).safeParse(Object.fromEntries(fd.entries()));
  if (!p.success) return { kolom: z.flattenError(p.error).fieldErrors };
  return panggil("gudang.write", "batalkan_booking", { p_id: p.data.bookingId, p_alasan: p.data.alasan }, "Jadwal dibatalkan.");
}

/* ----------------------------------------------------- koreksi dan hapus titipan (23 Nov 2026) */
const Alasan = z.string().trim().min(1, "Tulis alasannya").max(500, "Maksimal 500 huruf");

const FormKoreksiTitipan = z.object({
  unitId: z.uuid(),
  buyerId: z.uuid("Pilih pelanggan"),
  productId: z.uuid("Pilih produk"),
  gradeId: Opsional.pipe(z.uuid().nullable()),
  kondisi: z.enum(["fresh", "beku"]),
  kg: Kg,
  // Proyek nggak selalu dikirim (kalau nggak ada proyek titip yg bisa dipilih): kosong = tanpa proyek.
  siklusId: z.string().trim().optional().transform((s) => (s ? s : null)).pipe(z.uuid().nullable()),
  catatan: z.string().trim().max(300),
  spesies: z.string().trim().max(60, "Maksimal 60 huruf").optional().transform((s) => s ?? ""),
  alasan: Alasan,
});

/** Koreksi titipan: pemilik, produk, grade, kondisi, berat masuk, proyek, catatan. Wajib alasan, kecatat. */
export async function koreksiTitipan(_: HasilForm, fd: FormData): Promise<HasilForm> {
  const p = FormKoreksiTitipan.safeParse(Object.fromEntries(fd.entries()));
  if (!p.success) return { kolom: z.flattenError(p.error).fieldErrors };
  const hasil = await panggil("gudang.write", "koreksi_titipan", {
    p_unit: p.data.unitId, p_buyer: p.data.buyerId, p_product: p.data.productId, p_grade: p.data.gradeId, p_kondisi: p.data.kondisi,
    p_kg_masuk: p.data.kg, p_cycle: p.data.siklusId, p_catatan: p.data.catatan, p_alasan: p.data.alasan,
  }, "Koreksi titipan udah kesimpan.");
  if (hasil?.error || hasil?.kolom) return hasil;
  const salah = await aturSpesies(p.data.unitId, p.data.spesies, p.data.alasan);
  return salah ? { ...hasil, error: `Koreksi kesimpan, tapi spesiesnya belum: ${salah}` } : hasil;
}

/** Hapus titipan dobel yg masih utuh (belum ada yg keluar, belum ditagih). */
export async function hapusTitipan(_: HasilForm, fd: FormData): Promise<HasilForm> {
  const p = z.object({ unitId: z.uuid(), alasan: Alasan }).safeParse(Object.fromEntries(fd.entries()));
  if (!p.success) return { kolom: z.flattenError(p.error).fieldErrors };
  return panggil("gudang.write", "hapus_titipan", { p_unit: p.data.unitId, p_alasan: p.data.alasan }, "Titipannya udah dihapus.");
}