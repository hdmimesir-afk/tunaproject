import { describe, expect, it } from "vitest";
import { beratPerKelompok, jumlahSen, totalSen } from "./jasaProduksi";

describe("tarif jasa produksi", () => {
  it("ngelompokin berat dan misahin yang nggak ditagih", () => {
    const h = beratPerKelompok([
      { kelompok: "loin_co", sumber: "Loin CO", kg: 100 },
      { kelompok: "limbah", sumber: "Kepala", kg: 20 },
      { kelompok: "limbah", sumber: "Limbah (total)", kg: 30.5 },
      { kelompok: null, sumber: "Daging kerok", kg: 3 },
      { kelompok: "toro", sumber: "Toro", kg: 0 },
    ]);
    expect(h.gram.loin_co).toBe(100_000);
    expect(h.gram.limbah).toBe(50_500);
    expect(h.gram.toro).toBe(0);
    expect(h.tidakDitagih).toEqual([{ sumber: "Daging kerok", gram: 3000 }]);
  });

  it("jumlah per baris sama kayak database", () => {
    expect(jumlahSen(100_000, 1_600_000)).toBe(160_000_000); // 100 kg x Rp16.000
    expect(jumlahSen(812_345, 1_234_567)).toBe(1_002_894_330); // 812,345 x 12.345,67 = 10.028.943,2971... -> 10.028.943,30
    expect(jumlahSen(1, 50)).toBe(0); // 0,001 kg x Rp0,50 = 0,0005 -> 0
    expect(jumlahSen(1, 500)).toBe(1); // 0,001 x Rp5 = 0,005 -> 0,01
    expect(jumlahSen(0, 100)).toBe(0);
  });

  it("total tagihan batch", () => {
    expect(totalSen([
      { gram: 100_000, tarifSen: 1_600_000 }, { gram: 50_000, tarifSen: 1_200_000 }, { gram: 10_000, tarifSen: 300_000 },
      { gram: 5_000, tarifSen: 800_000 }, { gram: 50_000, tarifSen: 50_000 },
    ])).toBe(229_500_000);
  });
});
