import type { Metadata } from "next";
import { Suspense } from "react";
import { HalamanGudang } from "@/components/gudang/HalamanGudang";
import { Belum } from "@/components/shell/Belum";
import { Judul } from "@/components/shell/Judul";
import { supabaseConfigured } from "@/lib/env";

export const metadata: Metadata = { title: "KATALIS ERP | Jasa ABF" };

export default function AbfPage(props: PageProps<"/produksi/abf">) {
  return (
    <div className="mx-auto max-w-[1180px] space-y-4">
      <Judul kicker="Barang pelanggan yg dibekukan di ABF dulu sebelum disimpan di CS, harga per kg" judul="Jasa ABF" />
      {supabaseConfigured ? (
        <Suspense fallback={<div className="h-64 rounded-[26px] bg-white/50" />}>
          <HalamanGudang bagian="abf" searchParams={props.searchParams} />
        </Suspense>
      ) : (
        <Belum />
      )}
    </div>
  );
}
