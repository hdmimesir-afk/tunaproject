import Image from "next/image";
import { BLUE, INK, MUTED } from "@/components/ui/tokens";

const ALUR = ["Penerimaan", "Produksi", "Warehouse", "Niaga"];

/** Garis gelombang samar di latar, kayak kontur laut. */
function Gelombang() {
  const garis = Array.from({ length: 14 }, (_, i) => {
    const y = 380 + i * 34;
    const a = 26 + i * 2;
    return `M-40 ${y} C 180 ${y - a}, 360 ${y + a}, 600 ${y} S 1020 ${y - a}, 1240 ${y}`;
  });
  return (
    <svg aria-hidden className="pointer-events-none absolute inset-0 h-full w-full" viewBox="0 0 1200 900" preserveAspectRatio="xMidYMid slice">
      {garis.map((d, i) => (
        <path key={i} d={d} fill="none" stroke="#fff" strokeOpacity={0.035 + i * 0.004} strokeWidth={1} />
      ))}
    </svg>
  );
}

function Tanda() {
  return (
    <div className="flex items-center gap-3.5">
      <Image src="/brand/katalis-logo-white.png" alt="Katalis Lintas Global" width={1749} height={711} priority className="h-auto w-[150px] lg:w-[180px]" />
      <span aria-hidden className="h-7 w-px bg-white/20" />
      <span className="rounded-full px-2.5 py-1 text-[12px] font-semibold tracking-[0.14em] text-white/80" style={{ background: "rgba(255,255,255,.08)" }}>ERP</span>
    </div>
  );
}

export function AuthCard({ judul, sub, children }: { judul: string; sub?: string; children: React.ReactNode }) {
  return (
    <main className="relative flex min-h-dvh flex-col justify-center overflow-hidden lg:grid lg:grid-cols-[1.15fr_1fr]" style={{ background: INK }}>
      <div aria-hidden className="pointer-events-none absolute -left-40 -top-40 h-[520px] w-[520px] rounded-full opacity-40 blur-3xl" style={{ background: `radial-gradient(circle, ${BLUE} 0%, transparent 70%)` }} />
      <Gelombang />

      <section className="relative flex flex-col px-6 pb-6 pt-8 lg:justify-between lg:px-14 lg:py-12">
        <Tanda />
        <div className="mt-6 lg:mt-0">
          <h2 className="max-w-[520px] text-balance text-[22px] font-medium leading-snug tracking-tight text-white lg:text-[40px] lg:leading-[1.15]">
            Dari ikan masuk sampai invoice terbit, semua kecatet rapi.
          </h2>
          <ol className="mt-8 hidden flex-wrap items-center gap-2 lg:flex">
            {ALUR.map((a, i) => (
              <li key={a} className="flex items-center gap-2">
                <span className="rounded-full px-3.5 py-1.5 text-[13px] text-white/85" style={{ background: "rgba(255,255,255,.07)", border: "1px solid rgba(255,255,255,.1)" }}>{a}</span>
                {i < ALUR.length - 1 && <span aria-hidden className="h-px w-5 bg-white/25" />}
              </li>
            ))}
          </ol>
        </div>
        <p className="hidden text-[12.5px] text-white/40 lg:block">Sistem operasional KATALIS. Akses cuma buat tim yang udah didaftarin.</p>
      </section>

      <section className="relative flex items-start justify-center px-4 pb-10 lg:items-center lg:px-10 lg:py-12">
        <div className="w-full max-w-[400px] rounded-[28px] bg-[#F8F9FC] p-7 shadow-[0_24px_60px_rgba(0,0,0,.35)] lg:p-9">
          <h1 className="text-[26px] font-medium tracking-tight" style={{ color: INK }}>{judul}</h1>
          {sub && <p className="mt-1 text-[13.5px] leading-relaxed" style={{ color: MUTED }}>{sub}</p>}
          {children}
        </div>
      </section>
    </main>
  );
}
