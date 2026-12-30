import type { Metadata } from "next";
import { HalamanLini } from "@/components/keuangan/HalamanLini";

export const metadata: Metadata = { title: "KATALIS ERP | Keuangan Jasa ABF" };

export default function KeuanganAbfPage(props: PageProps<"/keuangan/abf">) {
  return <HalamanLini lini="abf" searchParams={props.searchParams} />;
}
