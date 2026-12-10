"use client";

import { Field } from "@/components/ui";
import { DaftarDokumen, Unggah } from "@/components/dokumen/Dokumen";
import { LABEL_METODE_BAYAR, type MetodeBayar } from "@/lib/types/pembayaran";
import type { Dokumen } from "@/lib/types/pembelian";

export function PilihMetodeBayar({ error, metode = null, wajib = true }: {
  error?: string; metode?: MetodeBayar | null; wajib?: boolean;
}) {
  return (
    <Field label="Metode pembayaran" error={error}>
      <select name="metode" defaultValue={metode ?? ""} required={wajib}
        className="h-11 w-full rounded-2xl border border-[#E2E4EA] bg-white px-3.5 text-[14px] outline-none focus:border-[#00171F]">
        <option value="" disabled={wajib}>{wajib ? "Pilih metode" : "Belum dicatat"}</option>
        <option value="transfer">{LABEL_METODE_BAYAR.transfer}</option>
        <option value="tunai">{LABEL_METODE_BAYAR.tunai}</option>
      </select>
    </Field>
  );
}

export function BuktiPembayaran({ refTabel, refId, metode, dokumen, bolehUnggah, wajib }: {
  refTabel: "payments" | "customer_payments"; refId: string; metode: MetodeBayar | null;
  dokumen: Dokumen[]; bolehUnggah: boolean; wajib?: boolean;
}) {
  return (
    <div className="space-y-2">
      <DaftarDokumen dokumen={dokumen.filter((d) => d.ref_tabel === refTabel && d.ref_id === refId)}
        kosong={wajib ? "Bukti pembayaran wajib dilampirkan." : "Belum ada bukti pembayaran."} />
      {bolehUnggah && (
        <div className="flex flex-wrap gap-2">
          {metode !== "tunai" && <Unggah refTabel={refTabel} refId={refId} jenis="bukti_transfer" label="Lampirkan bukti transfer" />}
          {metode !== "transfer" && <Unggah refTabel={refTabel} refId={refId} jenis="kwitansi" label="Lampirkan kuitansi tunai" />}
        </div>
      )}
    </div>
  );
}
