/* Tarif jasa produksi per kg dan tagihan per batch (permintaan tim Katalis 1 Des 2026). Hitungan di sini harus sama persis
   dengan database: jumlah per baris = round(kg 3 desimal x tarif, 2). Berat dalam gram bulat, uang dalam sen. */

export const KELOMPOK_JASA = ["loin_co", "loin_natural", "rahang", "toro", "tetelan_merah", "tetelan_hitam", "limbah"] as const;
export type KelompokJasa = (typeof KELOMPOK_JASA)[number];

export const LABEL_KELOMPOK: Record<KelompokJasa, string> = {
  loin_co: "Loin CO",
  loin_natural: "Loin natural",
  rahang: "Rahang",
  toro: "Toro/Belly",
  tetelan_merah: "Tetelan merah",
  tetelan_hitam: "Daging hitam",
  limbah: "Sisa/Limbah",
};

export const isKelompok = (s: unknown): s is KelompokJasa => typeof s === "string" && (KELOMPOK_JASA as readonly string[]).includes(s);

/** Satu sumber berat dari hasil produksi. kelompok null = jenis hasil samping yang nggak masuk tarif mana pun. */
export type SumberBerat = { kelompok: KelompokJasa | null; sumber: string; kg: number };

/** Total gram per kelompok, plus daftar sumber yang nggak ditagih. */
export function beratPerKelompok(berat: SumberBerat[]): { gram: Record<KelompokJasa, number>; tidakDitagih: { sumber: string; gram: number }[] } {
  const gram = Object.fromEntries(KELOMPOK_JASA.map((k) => [k, 0])) as Record<KelompokJasa, number>;
  const tidakDitagih: { sumber: string; gram: number }[] = [];
  for (const b of berat) {
    const g = Math.round(Number(b.kg) * 1000);
    if (!(g > 0)) continue;
    if (b.kelompok && isKelompok(b.kelompok)) gram[b.kelompok] += g;
    else tidakDitagih.push({ sumber: b.sumber, gram: g });
  }
  return { gram, tidakDitagih };
}

/** Jumlah satu baris dalam sen: kg x tarif, dibulatkan ke sen (setengah ke atas, sama kayak round() Postgres buat angka positif). */
export function jumlahSen(gram: number, tarifSen: number): number {
  if (!(gram > 0) || !(tarifSen > 0)) return 0;
  return Number((BigInt(Math.round(gram)) * BigInt(Math.round(tarifSen)) + 500n) / 1000n);
}

/** Total tagihan dalam sen dari baris (gram, tarif sen). */
export const totalSen = (baris: { gram: number; tarifSen: number }[]) => baris.reduce((a, b) => a + jumlahSen(b.gram, b.tarifSen), 0);
