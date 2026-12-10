import Link from "next/link";

const TAB_KEUANGAN = { biaya: "Biaya", "biaya-tetap": "Biaya Tetap", "buku-kas": "Buku Kas", "tutup-buku": "Tutup Buku" } as const;

export type BagianKeuangan = keyof typeof TAB_KEUANGAN;

export function TabKeuangan({ aktif }: { aktif?: BagianKeuangan }) {
  return (
    <nav aria-label="Bagian Keuangan" className="grid grid-cols-4 gap-1 rounded-xl border border-[#DDE3EB] bg-white p-1">
      {Object.entries(TAB_KEUANGAN).map(([id, label]) => (
        <Link key={id} href={"/keuangan?tab=" + id} aria-current={aktif === id ? "page" : undefined}
          className={"flex min-h-11 items-center justify-center rounded-lg px-1 py-1.5 text-center text-[13px] font-semibold leading-tight " + (aktif === id ? "bg-[#00171F] text-white" : "text-[#475A68] hover:bg-[#EEF2F7]")}>
          {label}
        </Link>
      ))}
    </nav>
  );
}
