import Link from "next/link";
import { AngkaMuat, Icon, type IconName } from "@/components/ui";
import { INK, MUTED } from "@/components/ui/tokens";
import { rp } from "@/lib/format";
import { tampilKg } from "@/lib/logic/grid";
import type { Tindakan as ItemTindakan } from "@/lib/data/tindakan";
import { RuanganPanel } from "@/components/gudang/Ruangan";
import type { LaporanHarian as DataLaporan } from "@/lib/data/laporanHarian";
import { LaporanHarian } from "./LaporanHarian";
import { AbsensiOwner, CctvOwner, FotoTimbanganOwner, KapasitasOwner, LampiranOwner, UangOwner } from "./BagianOwner";
import type { DataOwner } from "@/lib/data/dashboardOwner";
import type { BarisLabaSiklus, BukuBulanan, Dashboard } from "@/lib/types/keuangan";
import type { IsiGudang, Ruangan } from "@/lib/types/stok";

type Izin = { persetujuan: boolean; keuangan: boolean; penjualan: boolean; pembelian: boolean; produksi: boolean; stok: boolean; mutu: boolean; laporan: boolean };

type Props = {
  d: Dashboard; izin: Izin; nama: string; salam: string; tanggal: string; buku: BukuBulanan[]; siklus: BarisLabaSiklus | null; tindakan: ItemTindakan[];
  /** Ruangan gudang dingin (ABF dan CS) beserta isinya, dan isi gudang total untuk menghitung yang belum ditempatkan. */
  ruangan?: Ruangan[]; isiGudang?: IsiGudang;
  /** Laporan harian (ikan masuk, produksi, stok, terjual, uang) plus teks siap bagikan. */
  laporan?: { data: DataLaporan; judulTanggal: string; teks: string };
  /** Akun owner: cuma lihat dan setuju. Bagian tambahan owner muncul, kotak angka nggak nautin ke menu yg disembunyiin. */
  modeOwner?: boolean;
  owner?: DataOwner | null;
};

const kgT = (n: number) => `${tampilKg(Math.round(n * 1000))} kg`;
const persen = (n: number) => `${n.toLocaleString("id-ID", { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%`;
const KARTU = "rounded-2xl p-3 md:p-4";
const GAYA_KARTU = { background: "rgba(248,249,252,.82)", border: "1px solid rgba(255,255,255,.95)", boxShadow: "0 6px 24px rgba(40,50,80,.05)" } as const;

export function Bagian({ judul, kanan, children, className = "" }: { judul: string; kanan?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <section className={`${KARTU} ${className}`} style={GAYA_KARTU}>
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="text-[14.5px] font-medium" style={{ color: INK }}>{judul}</h2>
        {kanan}
      </div>
      {children}
    </section>
  );
}

const Selengkapnya = ({ href, label = "Selengkapnya" }: { href: string; label?: string }) => (
  <Link href={href} className="inline-flex items-center gap-1 text-[12.5px] font-medium underline-offset-2 hover:underline" style={{ color: MUTED }}>{label}<Icon n="arrow" s={13} c={MUTED} /></Link>
);

/* ------------------------------------------------------- perlu tindakan */
const IKON_TINDAKAN: Record<ItemTindakan["icon"], IconName> = { check: "check", cash: "cash", box: "box", factory: "factory", flask: "flask", truck: "truck", calendar: "calendar", list: "list" };
const TAMPIL_AWAL = 4;

function BarisTindakan({ t }: { t: ItemTindakan }) {
  return (
    <Link href={t.href} className="flex min-h-14 items-center gap-3 rounded-2xl bg-white px-3.5 py-2.5 transition active:scale-[0.99] hover:shadow-sm" style={{ color: INK }}>
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full" style={{ background: t.mendesak ? "#FBE5E3" : "#FBF0D5" }}>
        <Icon n={IKON_TINDAKAN[t.icon]} s={17} c={t.mendesak ? "#A8322B" : "#8A5A00"} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[11px] font-semibold uppercase tracking-wide" style={{ color: t.mendesak ? "#A8322B" : "#8A5A00" }}>{t.kelompok}</span>
        <span className="line-clamp-2 block break-words text-[14px] font-medium leading-snug">{t.judul}</span>
        <span className="line-clamp-2 block text-[12.5px] leading-snug" style={{ color: MUTED }}>{t.rincian}</span>
      </span>
      <span className="inline-flex h-9 shrink-0 items-center gap-1 rounded-full px-3.5 text-[12.5px] font-medium text-white" style={{ background: INK }}>{t.aksi}<Icon n="arrow" s={13} c="#fff" /></span>
    </Link>
  );
}

export function Tindakan({ daftar, judul = "Perlu tindakan Anda" }: { daftar: ItemTindakan[]; judul?: string }) {
  const mendesak = daftar.filter((t) => t.mendesak).length;
  const awal = daftar.slice(0, TAMPIL_AWAL);
  const sisa = daftar.slice(TAMPIL_AWAL);
  return (
    <Bagian judul={judul} className="!bg-transparent !p-0 !shadow-none !border-0" kanan={daftar.length > 0 ? (
      <span className="flex gap-1.5">
        {mendesak > 0 && <span className="rounded-full bg-[#FBE5E3] px-2.5 py-1 text-[11.5px] font-semibold text-[#A8322B]">{mendesak} mendesak</span>}
        <span className="rounded-full bg-[#FBF0D5] px-2.5 py-1 text-[11.5px] font-semibold text-[#8A5A00]">{daftar.length} hal</span>
      </span>
    ) : undefined}>
      {daftar.length === 0 ? (
        <div className="flex items-center gap-3 rounded-2xl bg-[#DDF3E8] px-3.5 py-3.5">
          <Icon n="check" s={20} c="#0B6B4A" />
          <div className="text-[13.5px]" style={{ color: "#0B6B4A" }}><b className="font-semibold">Semua beres.</b> Nggak ada yang lagi nunggu keputusan atau pemeriksaan.</div>
        </div>
      ) : (
        <>
          <ul className="grid grid-cols-1 gap-1.5 md:grid-cols-2">{awal.map((t) => <li key={t.id} className="min-w-0"><BarisTindakan t={t} /></li>)}</ul>
          {sisa.length > 0 && (
            <details className="group mt-2">
              <summary className="flex h-10 cursor-pointer list-none items-center justify-center rounded-full bg-white text-[13px] font-medium" style={{ color: INK }}>
                <span className="group-open:hidden">Lihat {sisa.length} lainnya</span><span className="hidden group-open:inline">Sembunyikan</span>
              </summary>
              <ul className="mt-1.5 grid grid-cols-1 gap-1.5 md:grid-cols-2">{sisa.map((t) => <li key={t.id} className="min-w-0"><BarisTindakan t={t} /></li>)}</ul>
            </details>
          )}
        </>
      )}
    </Bagian>
  );
}
/* --------------------------------------------------------------- angka */
function Angka({ href, label, nilai, catatan, tone, icon }: { href?: string | null; label: string; nilai: string; catatan?: string; tone?: "warn" | "ok"; icon: IconName }) {
  const warna = tone === "warn" ? "#B4443C" : tone === "ok" ? "#0B6B4A" : INK;
  return (
    <BungkusAngka href={href} aria={`${label}: ${nilai}`}>
      <div className="flex items-center justify-between gap-2">
        <span className="text-[12px] font-medium md:text-[12.5px]" style={{ color: MUTED }}>{label}</span>
        <Icon n={icon} s={16} c="#9AA2AB" />
      </div>
      <div className="mt-2"><AngkaMuat teks={nilai} desktop={24} className="font-medium" style={{ color: warna }} /></div>
      {catatan && <div className="mt-1.5 text-[11.5px] leading-snug md:text-[12px]" style={{ color: tone === "warn" ? "#B4443C" : MUTED }}>{catatan}</div>}
    </BungkusAngka>
  );
}

/** Kotak angka bisa diketuk (ke halamannya) atau cuma dilihat (owner, menunya disembunyiin). */
function BungkusAngka({ href, aria, children }: { href?: string | null; aria: string; children: React.ReactNode }) {
  const gaya = { boxShadow: "0 1px 2px rgba(20,24,40,.06)" };
  return href
    ? <Link href={href} className="group block min-w-0 rounded-[22px] bg-white p-3.5 transition active:scale-[0.98] md:p-4" style={gaya} aria-label={aria}>{children}</Link>
    : <div className="block min-w-0 rounded-[22px] bg-white p-3.5 md:p-4" style={gaya}>{children}</div>;
}

/* ------------------------------------------------------------ arus kas */
const BULAN_PENDEK = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
const ringkas = (n: number) => new Intl.NumberFormat("id-ID", { notation: "compact", maximumFractionDigits: 1 }).format(n);

function ArusKas({ buku }: { buku: BukuBulanan[] }) {
  const data = buku.slice(-6);
  const maks = Math.max(1, ...data.flatMap((b) => [b.masuk, b.keluar]));
  const W = 560, H = 200, kiri = 8, bawah = 26, atas = 14;
  const lebarGrup = (W - kiri) / data.length;
  const lebarBatang = Math.min(26, lebarGrup / 3);
  const tinggi = (n: number) => Math.max(n > 0 ? 3 : 0, (n / maks) * (H - bawah - atas));
  const ringkasan = data.map((b) => `${BULAN_PENDEK[Number(b.bulan.slice(5, 7)) - 1]}: masuk ${rp(b.masuk)}, keluar ${rp(b.keluar)}`).join("; ");
  return (
    <div>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Arus kas ${data.length} bulan terakhir. ${ringkasan}`} className="h-auto w-full">
        {[0.5, 1].map((f) => <line key={f} x1={kiri} x2={W} y1={H - bawah - f * (H - bawah - atas)} y2={H - bawah - f * (H - bawah - atas)} stroke="#E2E4EA" strokeDasharray="3 4" />)}
        <line x1={kiri} x2={W} y1={H - bawah} y2={H - bawah} stroke="#CBD0D9" />
        {data.map((b, i) => {
          const x0 = kiri + i * lebarGrup + lebarGrup / 2;
          return (
            <g key={b.bulan}>
              <rect x={x0 - lebarBatang - 2} y={H - bawah - tinggi(b.masuk)} width={lebarBatang} height={tinggi(b.masuk)} rx="4" fill="#0B6B4A"><title>{`Masuk ${rp(b.masuk)}`}</title></rect>
              <rect x={x0 + 2} y={H - bawah - tinggi(b.keluar)} width={lebarBatang} height={tinggi(b.keluar)} rx="4" fill={INK}><title>{`Keluar ${rp(b.keluar)}`}</title></rect>
              {b.keluar > 0 && <text x={x0 + 2 + lebarBatang / 2} y={H - bawah - tinggi(b.keluar) - 4} fontSize="10.5" textAnchor="middle" fill="#4A5560">{ringkas(b.keluar)}</text>}
              {b.masuk > 0 && <text x={x0 - lebarBatang / 2 - 2} y={H - bawah - tinggi(b.masuk) - 4} fontSize="10.5" textAnchor="middle" fill="#0B6B4A">{ringkas(b.masuk)}</text>}
              <text x={x0} y={H - 8} fontSize="11.5" textAnchor="middle" fill={MUTED}>{BULAN_PENDEK[Number(b.bulan.slice(5, 7)) - 1]}</text>
            </g>
          );
        })}
      </svg>
      <div className="mt-1 flex gap-4 text-[12px]" style={{ color: MUTED }}>
        <span className="inline-flex items-center gap-1.5"><i className="inline-block h-2.5 w-2.5 rounded-sm bg-[#0B6B4A]" />Uang masuk</span>
        <span className="inline-flex items-center gap-1.5"><i className="inline-block h-2.5 w-2.5 rounded-sm" style={{ background: INK }} />Uang keluar</span>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- utama */
export function DashboardOwner({ d, izin, nama, salam, tanggal, buku, siklus, tindakan, ruangan = [], isiGudang, laporan, modeOwner = false, owner }: Props) {
  // Owner bisa buka semua menu buat lihat (tanpa tombol input), jadi kotak angka tetap bisa diketuk.
  const ke = (href: string) => href;
  const lagi = (href: string, label: string) => (ke(href) ? <Selengkapnya href={href} label={label} /> : undefined);
  const selisih = d.kas_masuk_bulan_ini - d.kas_keluar_bulan_ini;
  const adaKas = buku.length > 0;
  const isiRuangan = ruangan.reduce((a, r) => a + Math.round(r.isi_kg * 1000), 0) / 1000;
  const belumDitempatkan = isiGudang ? Math.max(0, isiGudang.isi_sendiri_kg + isiGudang.isi_titipan_kg - isiRuangan) : 0;
  const penunjangPerhatian = (d.barang_menipis ?? 0) + (d.barang_habis ?? 0);

  return (
    <div className="space-y-3 md:space-y-4">
      <Tindakan daftar={tindakan} judul={modeOwner ? "Perlu persetujuan Anda" : undefined} />
      <div className="hidden md:block">
        <p className="text-[13px]" style={{ color: MUTED }}>{tanggal}</p>
        <p className="mt-0.5 text-[19px] font-medium tracking-tight md:text-[21px]" style={{ color: INK }}>{salam}{nama ? `, ${nama}` : ""}</p>
      </div>

      {/* Owner: yg penting dulu (persetujuan, uang), baru hari ini, rincian lainnya dilipat biar simpel. */}
      {!modeOwner && laporan && <LaporanHarian lap={laporan.data} judulTanggal={laporan.judulTanggal} teks={laporan.teks} />}

      {modeOwner && owner && (
        <>
          <UangOwner saldo={owner.saldo} margin={owner.margin} bep={owner.bep} bolehAtur />
          {laporan && <LaporanHarian lap={laporan.data} judulTanggal={laporan.judulTanggal} teks={laporan.teks} />}
          <div className="grid grid-cols-1 items-start gap-4 md:grid-cols-3">
            {izin.stok && <KapasitasOwner ruangan={ruangan} isiGudang={isiGudang} />}
            <AbsensiOwner absensi={owner.absensi} />
            <CctvOwner cctv={owner.cctv} bolehAtur />
          </div>
        </>
      )}

      <Lipat aktif={modeOwner}>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="min-w-0 space-y-4 lg:col-span-2">
          {(izin.keuangan || izin.penjualan || izin.pembelian || izin.stok) && (
            <div className="grid grid-cols-2 gap-2.5">
              {izin.keuangan && <Angka href={ke("/keuangan")} icon="cash" label="Selisih kas bulan ini" nilai={rp(selisih)} tone={selisih < 0 ? "warn" : selisih > 0 ? "ok" : undefined}
                catatan={`Masuk ${rp(d.kas_masuk_bulan_ini)} · keluar ${rp(d.kas_keluar_bulan_ini)}`} />}
              {izin.penjualan && <Angka href={ke("/penjualan")} icon="truck" label="Piutang" nilai={rp(d.piutang)} tone={d.invoice_terlambat > 0 ? "warn" : undefined}
                catatan={d.invoice_terlambat > 0 ? `${d.invoice_terlambat} invoice terlambat (${rp(d.piutang_terlambat)})` : "Nggak ada yang telat"} />}
              {izin.pembelian && <Angka href={ke("/pembelian")} icon="cart" label="Utang ke pemasok" nilai={rp(d.hutang_pemasok)} catatan="PO yang udah disetujui tapi belum lunas" />}
              {izin.stok && <Angka href={ke("/produksi")} icon="box" label="Stok sendiri" nilai={kgT(d.stok_sendiri_kg)} catatan={`Titipan pelanggan ${kgT(d.stok_titipan_kg)}`} />}
            </div>
          )}

          {izin.stok && (ruangan.length > 0 || belumDitempatkan > 0) && !modeOwner && (
            <Bagian judul="Gudang dingin per ruangan" kanan={lagi("/gudang", "Gudang")}>
              <RuanganPanel ruangan={ruangan} belumDitempatkanKg={belumDitempatkan} ringkas />
            </Bagian>
          )}

          {izin.keuangan && (
            <Bagian judul="Arus kas 6 bulan terakhir" kanan={lagi("/keuangan", "Buku kas")}>
              {adaKas ? <ArusKas buku={buku} /> : <p className="rounded-2xl bg-white px-4 py-6 text-center text-[13px]" style={{ color: MUTED }}>Belum ada transaksi kas. Nanti pembayaran, biaya yang disetujui, sama data impor muncul di sini.</p>}
            </Bagian>
          )}

          {izin.laporan && (
            <Bagian judul={siklus ? `Proyek terbaru · ${siklus.kode}` : "Proyek terbaru"} kanan={<Selengkapnya href={siklus ? `/laporan?c=${siklus.cycle_id}` : "/laporan"} label="Laporan" />}>
              {siklus ? (
                <div className="grid grid-cols-2 gap-2.5 md:grid-cols-4">
                  <Angka href={`/laporan?c=${siklus.cycle_id}`} icon="chart" label="Pendapatan" nilai={rp(siklus.pendapatan_total)} />
                  <Angka href={`/laporan?c=${siklus.cycle_id}`} icon="chart" label="Biaya" nilai={rp(siklus.biaya_total)} />
                  <Angka href={`/laporan?c=${siklus.cycle_id}`} icon="chart" label="Laba kotor" nilai={rp(siklus.laba_kotor)} tone={siklus.laba_kotor < 0 ? "warn" : siklus.pendapatan_total > 0 ? "ok" : undefined}
                    catatan={siklus.pendapatan_total > 0 && siklus.biaya_total <= 0 ? "Sementara · biaya belum tercatat" : siklus.margin_pct !== null ? `Margin ${persen(Number(siklus.margin_pct))}` : undefined} />
                  <Angka href={`/laporan?c=${siklus.cycle_id}`} icon="factory" label="Hasil olahan" nilai={(siklus.kg_diolah ?? siklus.kg_ikan) > 0 ? persen((siklus.loin_kg / (siklus.kg_diolah ?? siklus.kg_ikan)) * 100) : "-"}
                    catatan={siklus.kg_diolah !== undefined ? `Loin ${kgT(siklus.loin_kg)} dari ${kgT(siklus.kg_diolah)} yang udah diolah` : `Loin ${kgT(siklus.loin_kg)} dari ${kgT(siklus.kg_ikan)}`} />
                </div>
              ) : (
                <p className="rounded-2xl bg-white px-4 py-6 text-center text-[13px]" style={{ color: MUTED }}>Belum ada proyek. Laba rugi baru muncul di sini kalau udah ada pembelian, produksi, sama penjualan.</p>
              )}
            </Bagian>
          )}

          {modeOwner && owner && (
            <>
              {owner.foto.length > 0 && <FotoTimbanganOwner foto={owner.foto} />}
              <LampiranOwner lampiran={owner.lampiran} />
            </>
          )}
        </div>

        <div className="min-w-0 space-y-4">
          {(izin.keuangan || izin.pembelian) && (
            <Bagian judul="Kelengkapan dokumen" kanan={lagi("/keuangan", "Periksa")}>
              <div className="flex items-center gap-3 rounded-2xl bg-white px-3.5 py-3.5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full" style={{ background: d.dokumen_kurang > 0 ? "#FBF0D5" : "#DDF3E8" }}>
                  <Icon n={d.dokumen_kurang > 0 ? "note" : "check"} s={17} c={d.dokumen_kurang > 0 ? "#8A5A00" : "#0B6B4A"} />
                </span>
                <div className="min-w-0 text-[13px] leading-snug" style={{ color: INK }}>
                  {d.dokumen_kurang > 0 ? <><b className="text-[17px] font-semibold tabular-nums">{d.dokumen_kurang}</b> transaksi belum punya nota atau bukti</> : <>Semua transaksi udah ada nota atau buktinya.</>}
                </div>
              </div>
            </Bagian>
          )}

          {izin.stok && d.barang_menipis !== undefined && (
            <Bagian judul="Barang penunjang" kanan={lagi("/penunjang", "Barang Penunjang")}>
              <div className="flex items-center gap-3 rounded-2xl bg-white px-3.5 py-3.5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full" style={{ background: penunjangPerhatian > 0 ? "#FBF0D5" : "#DDF3E8" }}>
                  <Icon n={penunjangPerhatian > 0 ? "box" : "check"} s={17} c={penunjangPerhatian > 0 ? "#8A5A00" : "#0B6B4A"} />
                </span>
                <div className="min-w-0 text-[13px] leading-snug" style={{ color: INK }}>
                  {penunjangPerhatian > 0
                    ? <><b className="text-[17px] font-semibold tabular-nums">{penunjangPerhatian}</b> barang perlu diisi ulang ({d.barang_menipis} menipis, {d.barang_habis ?? 0} habis)</>
                    : <>Semua barang penunjang masih aman.</>}
                </div>
              </div>
            </Bagian>
          )}
        </div>
      </div>
      </Lipat>
    </div>
  );
}

/** Buat owner, rincian (kas bulanan, grafik, proyek, foto, lampiran, dokumen) dilipat biar dashboard-nya simpel. */
export function Lipat({ aktif, children }: { aktif: boolean; children: React.ReactNode }) {
  if (!aktif) return <>{children}</>;
  return (
    <details className="group" data-testid="rincian-owner">
      <summary className="flex h-12 cursor-pointer list-none items-center justify-center gap-2 rounded-full bg-white text-[14px] font-medium" style={{ color: INK, boxShadow: "0 1px 2px rgba(20,24,40,.06)" }}>
        <span className="group-open:hidden">Lihat rincian lainnya</span><span className="hidden group-open:inline">Tutup rincian</span>
        <span className="text-[12px] font-normal" style={{ color: MUTED }}>kas, proyek, lampiran</span>
      </summary>
      <div className="mt-4">{children}</div>
    </details>
  );
}
