import { INK, MUTED } from "@/components/ui/tokens";

export function Judul({ kicker, judul, ringkas = false }: { kicker?: string; judul: string; ringkas?: boolean }) {
  return (
    <div>
      {kicker && <div className="text-[12.5px] font-medium md:text-[13px]" style={{ color: MUTED }}>{kicker}</div>}
      <h1 className={ringkas ? "text-[19px] font-semibold tracking-tight md:text-[26px]" : "mt-0.5 text-[24px] font-medium tracking-tight md:text-[28px]"} style={{ color: INK }}>{judul}</h1>
    </div>
  );
}
