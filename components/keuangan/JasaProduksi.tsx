"use client";

import { useActionState, useEffect, useState } from "react";
import { Btn, Card, Field, Modal, Pill, TextIn } from "@/components/ui";
import { PesanForm } from "@/components/ui/PesanForm";
import { RiwayatKoreksi } from "@/components/ui/RiwayatKoreksi";
import { INK, MUTED } from "@/components/ui/tokens";
import { simpanTagihanJasa, simpanTarifJasa } from "@/lib/actions/jasaProduksi";
import type { HasilForm } from "@/lib/actions/auth";
import type { Koreksi } from "@/lib/data/koreksi";
import { angka, bacaAngka, kg as kgTeks, rp, tanggal } from "@/lib/format";
import { keGram } from "@/lib/logic/grid";
import { beratPerKelompok, jumlahSen, KELOMPOK_JASA, LABEL_KELOMPOK, type KelompokJasa } from "@/lib/logic/jasaProduksi";
import type { BatchJasa, TarifJasa } from "@/lib/types/jasaProduksi";

/* Tarif jasa produksi per kg dan tagihan per batch (permintaan tim Katalis 1 Des 2026). */

const teksRp = (n: number) => (n > 0 ? angka(n, 2) : "");
const teksKg = (gram: number) => (gram > 0 ? angka(gram / 1000, 3) : "");
/** Tarif ketikan jadi sen. Kosong atau nggak kebaca jadi 0. */
const senDari = (s: string) => { const n = bacaAngka(s); return Number.isFinite(n) && n > 0 ? Math.round(n * 100) : 0; };
const NAMA_KOREKSI: Record<string, string> = { ...LABEL_KELOMPOK, co: "CO", natural: "natural" };
const inputCls = "h-10 w-full min-w-0 rounded-xl border border-[#E2E4EA] bg-white px-3 text-right text-[14px] tabular-nums outline-none focus:border-[#00171F]";

/* ------------------------------------------------------------------ tarif */
export function TarifJasaProduksi({ tarif, bolehUbah, koreksi, pengguna }: { tarif: TarifJasa[]; bolehUbah: boolean; koreksi: Koreksi[]; pengguna: Record<string, { nama: string }> }) {
  const [state, action, pending] = useActionState<HasilForm, FormData>(simpanTarifJasa, undefined);
  const [isi, setIsi] = useState<Record<string, string>>(() => Object.fromEntries(tarif.map((t) => [t.kelompok, teksRp(t.harga_per_kg)])));
  const [lihatRiwayat, setLihatRiwayat] = useState(false);
  const berubah = tarif.filter((t) => senDari(isi[t.kelompok] ?? "") !== Math.round(t.harga_per_kg * 100));
  const perluAlasan = berubah.some((t) => t.harga_per_kg > 0);
  const kosong = tarif.filter((t) => t.harga_per_kg <= 0).length;

  if (tarif.length === 0) {
    return <Card title="Tarif jasa produksi per kg"><p className="px-1.5 pb-1 text-[13px]" style={{ color: MUTED }}>Tarif belum bisa diisi. Database-nya belum diperbarui.</p></Card>;
  }
  return (
    <Card title="Tarif jasa produksi per kg" right={koreksi.length > 0 && <Btn size="sm" v="ghost" onClick={() => setLihatRiwayat(true)}>Riwayat tarif</Btn>}>
      <form action={action} className="space-y-3 px-1 pb-1" data-testid="form-tarif-jasa">
        <input type="hidden" name="tarif" value={JSON.stringify(tarif.map((t) => ({ kelompok: t.kelompok, harga: isi[t.kelompok] ?? "" })))} />
        <p className="px-0.5 text-[12.5px]" style={{ color: MUTED }}>
          Dasar tagihan jasa ke pemilik ikan. Tagihan per batch = berat hasil produksi x tarif per kg.{kosong > 0 ? ` ${kosong} kelompok masih kosong.` : ""}
        </p>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-1">
          {tarif.map((t) => (
            <label key={t.kelompok} className="flex items-center gap-3 rounded-2xl bg-white px-3.5 py-2.5">
              <span className="min-w-0 flex-1">
                <span className="block text-[13.5px] font-medium" style={{ color: INK }}>{t.nama}</span>
                {t.keterangan && <span className="block text-[11.5px] leading-snug" style={{ color: MUTED }}>{t.keterangan}</span>}
              </span>
              {bolehUbah ? (
                <span className="flex w-[9.5rem] shrink-0 items-center gap-1.5">
                  <span className="text-[12.5px]" style={{ color: MUTED }}>Rp</span>
                  <input aria-label={`Tarif ${t.nama} per kg`} inputMode="decimal" placeholder="0" className={inputCls}
                    value={isi[t.kelompok] ?? ""} onChange={(e) => setIsi((x) => ({ ...x, [t.kelompok]: e.target.value }))} />
                </span>
              ) : (
                <span className="text-[13.5px] font-semibold tabular-nums" style={{ color: t.harga_per_kg > 0 ? INK : MUTED }}>{t.harga_per_kg > 0 ? `${rp(t.harga_per_kg)}/kg` : "belum diisi"}</span>
              )}
            </label>
          ))}
        </div>
        {bolehUbah && (
          <>
            {perluAlasan && (
              <Field label="Alasan ganti tarif" hint="Wajib kalau tarif yang udah keisi diganti. Tagihan yang udah terbit nggak ikut berubah." error={state?.kolom?.alasan?.[0]}>
                <TextIn name="alasan" maxLength={500} placeholder="Misalnya tarif baru mulai Desember" required />
              </Field>
            )}
            <PesanForm state={state?.kolom?.tarif ? { error: state.kolom.tarif[0] } : state} />
            <div className="flex justify-end">
              <Btn type="submit" disabled={pending || berubah.length === 0}>{pending ? "Menyimpan..." : "Simpan tarif"}</Btn>
            </div>
          </>
        )}
      </form>
      {lihatRiwayat && (
        <Modal title="Riwayat tarif jasa produksi" onClose={() => setLihatRiwayat(false)}>
          <RiwayatKoreksi daftar={koreksi} pengguna={pengguna} nama={NAMA_KOREKSI} />
        </Modal>
      )}
    </Card>
  );
}

/* ------------------------------------------------------- tagihan per batch */
/** Gram per kelompok di tagihan yang udah terbit. */
const gramTagihan = (b: BatchJasa) => Object.fromEntries(b.tagihan.map((t) => [t.kelompok, Math.round(t.kg * 1000)])) as Partial<Record<KelompokJasa, number>>;

/** Berat produksi beda sama yang ditagih? Biar ketahuan kalau ada koreksi produksi atau ganti CO/natural abis ditagih. */
function beratBerubah(b: BatchJasa) {
  if (!b.order_id) return false;
  const { gram } = beratPerKelompok(b.berat);
  const tagih = gramTagihan(b);
  return KELOMPOK_JASA.some((k) => (gram[k] ?? 0) !== (tagih[k] ?? 0));
}

function FormTagihan({ b, tarif, hariIni, onSelesai }: { b: BatchJasa; tarif: TarifJasa[]; hariIni: string; onSelesai: () => void }) {
  const [state, action, pending] = useActionState<HasilForm, FormData>(simpanTagihanJasa, undefined);
  const { gram, tidakDitagih } = beratPerKelompok(b.berat);
  const lama = new Map(b.tagihan.map((t) => [t.kelompok, t]));
  const tarifMaster = new Map(tarif.map((t) => [t.kelompok, t.harga_per_kg]));
  const urut = tarif.length > 0 ? tarif.map((t) => t.kelompok) : [...KELOMPOK_JASA];
  const [isi, setIsi] = useState<Record<string, { kg: string; tarif: string }>>(() => Object.fromEntries(urut.map((k) => {
    const t = lama.get(k);
    // Tagihan baru: berat dari produksi, tarif dari daftar. Perbarui: tarif tetap yang dipakai di tagihan, berat ikut produksi terbaru.
    return [k, { kg: teksKg(gram[k]), tarif: teksRp(t ? t.harga_per_kg : tarifMaster.get(k) ?? 0) }];
  })));
  useEffect(() => { if (state?.pesan && !state.error) onSelesai(); }, [state, onSelesai]);

  const baris = urut.map((k) => {
    const t = isi[k]?.kg?.trim() ?? "";
    const g = t === "" || bacaAngka(t) === 0 ? 0 : keGram(t);
    const sen = senDari(isi[k]?.tarif ?? "");
    return { k, g, sen, jumlah: g ? jumlahSen(g, sen) : 0 };
  });
  const totalSen = baris.reduce((a, x) => a + x.jumlah, 0);
  const salah = baris.some((x) => x.g === null);
  const tanpaTarif = baris.filter((x) => x.g && x.g > 0 && x.sen <= 0).map((x) => LABEL_KELOMPOK[x.k]);
  const ada = !!b.order_id;

  return (
    <form action={action} className="space-y-3" data-testid="form-tagihan-jasa">
      <input type="hidden" name="siklusId" value={b.cycle_id} />
      <input type="hidden" name="baris" value={JSON.stringify(urut.map((k) => ({ kelompok: k, kg: isi[k]?.kg ?? "", tarif: isi[k]?.tarif ?? "" })))} />
      <p className="text-[13px]" style={{ color: MUTED }}>
        Ditagih ke <b style={{ color: INK }}>{b.pt_nama ?? "-"}</b>. Berat keisi dari hasil {b.jumlah_produksi} produksi di batch ini, masih bisa dikoreksi.
      </p>
      {b.produksi_berjalan > 0 && (
        <p className="rounded-xl px-3 py-2 text-[12.5px]" style={{ background: "#FBF0D5", color: "#8A5A00" }}>
          Masih ada {b.produksi_berjalan} produksi yang berjalan, beratnya bisa berubah. Tagihannya nanti tinggal diperbarui.
        </p>
      )}
      <PesanForm state={state?.error ? state : state?.kolom?.siklusId || state?.kolom?.baris ? { error: (state.kolom.siklusId ?? state.kolom.baris)?.[0] ?? "" } : undefined} />
      <div className="overflow-hidden rounded-2xl bg-white">
        <div className="grid grid-cols-[minmax(0,1fr)_6.5rem_7rem] gap-2 border-b border-[#EEF0F4] px-3 py-2 text-[11.5px] font-medium sm:grid-cols-[minmax(0,1fr)_7.5rem_8rem_8rem]" style={{ color: MUTED }}>
          <span>Kelompok</span><span className="text-right">Berat (kg)</span><span className="text-right">Tarif/kg (Rp)</span><span className="hidden text-right sm:block">Jumlah</span>
        </div>
        {baris.map(({ k, g, jumlah }) => (
          <div key={k} className="grid grid-cols-[minmax(0,1fr)_6.5rem_7rem] items-center gap-2 border-t border-[#EEF0F4] px-3 py-2 first:border-t-0 sm:grid-cols-[minmax(0,1fr)_7.5rem_8rem_8rem]">
            <span className="min-w-0 text-[13px]" style={{ color: INK }}>
              {LABEL_KELOMPOK[k]}
              <span className="block text-[11px] tabular-nums" style={{ color: MUTED }}>
                Produksi {gram[k] > 0 ? kgTeks(gram[k] / 1000) : "0 kg"}
                <span className="sm:hidden">{jumlah > 0 ? ` · ${rp(jumlah / 100)}` : ""}</span>
              </span>
            </span>
            <input aria-label={`Berat ${LABEL_KELOMPOK[k]}`} inputMode="decimal" placeholder="0" className={inputCls}
              style={g === null ? { borderColor: "#A8322B" } : undefined}
              value={isi[k]?.kg ?? ""} onChange={(e) => setIsi((x) => ({ ...x, [k]: { ...x[k], kg: e.target.value } }))} />
            <input aria-label={`Tarif ${LABEL_KELOMPOK[k]} per kg`} inputMode="decimal" placeholder="0" className={inputCls}
              value={isi[k]?.tarif ?? ""} onChange={(e) => setIsi((x) => ({ ...x, [k]: { ...x[k], tarif: e.target.value } }))} />
            <span className="hidden text-right text-[13px] font-medium tabular-nums sm:block" style={{ color: jumlah > 0 ? INK : MUTED }}>{jumlah > 0 ? rp(jumlah / 100) : "-"}</span>
          </div>
        ))}
        <div className="flex items-center justify-between border-t border-[#E2E4EA] px-3 py-2.5 text-[14px] font-semibold" style={{ color: INK }}>
          <span>Subtotal</span><span className="tabular-nums" data-testid="subtotal-tagihan-jasa">{rp(totalSen / 100)}</span>
        </div>
      </div>
      {tidakDitagih.length > 0 && (
        <p className="text-[12px]" style={{ color: MUTED }}>
          Nggak masuk tarif mana pun: {tidakDitagih.map((x) => `${x.sumber} ${kgTeks(x.gram / 1000)}`).join(", ")}. Kalau mau ditagih, ketik beratnya di kelompok yang pas.
        </p>
      )}
      {tanpaTarif.length > 0 && <p className="text-[12.5px]" style={{ color: "#A8322B" }}>Tarif {tanpaTarif.join(", ")} belum diisi.</p>}
      <Field label="Tanggal tagihan" error={state?.kolom?.tanggal?.[0]}>
        <TextIn name="tanggal" type="date" defaultValue={b.order_tanggal ?? hariIni} required />
      </Field>
      {ada
        ? <Field label="Alasan perbarui tagihan" hint="Wajib. Invoice-nya dihitung ulang, pajak sama diskon yang udah diatur tetap." error={state?.kolom?.alasan?.[0]}><TextIn name="alasan" maxLength={500} required /></Field>
        : <input type="hidden" name="alasan" value="" />}
      <p className="text-[12px]" style={{ color: MUTED }}>Abis disimpan invoice jasa produksi langsung terbit dan masuk pendapatan batch ini. Pajak atau diskon bisa diatur di menu Penjualan.</p>
      <Btn type="submit" full disabled={pending || salah || totalSen <= 0 || tanpaTarif.length > 0}>
        {pending ? "Menyimpan..." : ada ? "Perbarui tagihan" : `Terbitkan tagihan ${rp(totalSen / 100)}`}
      </Btn>
    </form>
  );
}

export function TagihanJasaBatch({ batch, tarif, bolehTulis, hariIni }: { batch: BatchJasa[]; tarif: TarifJasa[]; bolehTulis: boolean; hariIni: string }) {
  const [buka, setBuka] = useState<BatchJasa | null>(null);
  const belum = batch.filter((b) => !b.order_id && b.berat.length > 0).length;
  // Proyek yang belum ada produksi nggak ada yang bisa ditagih, jadi dilipat di bawah biar daftarnya nggak penuh.
  const isi = batch.filter((b) => b.order_id || b.jumlah_produksi > 0);
  const kosong = batch.filter((b) => !b.order_id && b.jumlah_produksi === 0);
  const kunci = (b: BatchJasa) => (b.nama || b.kode).trim().toLowerCase();
  const dobel = (b: BatchJasa) => batch.filter((x) => kunci(x) === kunci(b)).length > 1;
  return (
    <Card title="Tagihan jasa per batch">
      <div className="space-y-1.5 px-1 pb-1" data-testid="tagihan-jasa-batch">
        {batch.length === 0 && <p className="px-1.5 pb-1 text-[13px]" style={{ color: MUTED }}>Belum ada proyek jasa proses loin.</p>}
        {batch.length > 0 && belum > 0 && <p className="px-1.5 text-[12.5px]" style={{ color: MUTED }}>{belum} batch udah ada hasil produksinya tapi belum ditagih.</p>}
        {batch.length > 0 && isi.length === 0 && <p className="px-1.5 pb-1 text-[13px]" style={{ color: MUTED }}>Belum ada batch yang ada hasil produksinya.</p>}
        {isi.map((b) => {
          const { gram } = beratPerKelompok(b.berat);
          const totalGram = KELOMPOK_JASA.reduce((a, k) => a + gram[k], 0);
          const ubah = beratBerubah(b);
          return (
            <div key={b.cycle_id} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 rounded-2xl bg-white px-3.5 py-3">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[13.5px] font-semibold" style={{ color: INK }}>{b.nama || b.kode}</span>
                  <Pill t={b.order_id ? "Ditagih" : "Belum ditagih"} />
                  {ubah && <Pill t="Berat berubah" />}
                  {dobel(b) && <Pill t="Nama dobel" />}
                </div>
                <p className="mt-0.5 text-[12px]" style={{ color: MUTED }}>
                  {b.kode} · {b.pt_nama ?? "PT belum diisi"} · {b.jumlah_produksi} produksi{b.tanggal_awal ? ` sejak ${tanggal(b.tanggal_awal)}` : ""} · hasil ditagih {kgTeks(totalGram / 1000)}
                </p>
                {b.invoice_kode && (
                  <p className="mt-0.5 text-[12px]" style={{ color: MUTED }}>
                    {b.invoice_kode} · <b className="tabular-nums" style={{ color: INK }}>{rp(b.total ?? 0)}</b>
                    {(b.diskon ?? 0) > 0 || (b.pajak ?? 0) > 0 ? ` (subtotal ${rp(b.subtotal ?? 0)})` : ""}
                  </p>
                )}
              </div>
              {bolehTulis && (
                <Btn size="sm" v={b.order_id ? "light" : "dark"} disabled={!b.pt_id || b.berat.length === 0}
                  title={!b.pt_id ? "Isi PT pemilik ikannya dulu" : b.berat.length === 0 ? "Belum ada hasil produksi" : undefined}
                  onClick={() => setBuka(b)}>
                  {b.order_id ? "Perbarui" : "Bikin tagihan"}
                </Btn>
              )}
            </div>
          );
        })}
        {kosong.length > 0 && (
          <details className="rounded-2xl bg-white px-3.5 py-3">
            <summary className="cursor-pointer text-[13px] font-medium" style={{ color: INK }}>
              {kosong.length} proyek belum ada produksi{kosong.some(dobel) ? ", ada nama yang dobel" : ""}
            </summary>
            <ul className="mt-2 space-y-1.5">
              {kosong.map((b) => (
                <li key={b.cycle_id} className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[12px]" style={{ color: MUTED }}>
                  <b className="font-medium" style={{ color: INK }}>{b.nama || b.kode}</b>
                  <span>{b.kode} · {b.pt_nama ?? "PT belum diisi"}</span>
                  {dobel(b) && <Pill t="Nama dobel" />}
                </li>
              ))}
            </ul>
          </details>
        )}
      </div>
      {buka && (
        <Modal title={`Tagihan ${buka.nama || buka.kode}`} onClose={() => setBuka(null)} lebar>
          <FormTagihan b={buka} tarif={tarif} hariIni={hariIni} onSelesai={() => setBuka(null)} />
        </Modal>
      )}
    </Card>
  );
}
