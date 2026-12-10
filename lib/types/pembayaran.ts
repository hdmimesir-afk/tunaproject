export const LABEL_METODE_BAYAR = { transfer: "Transfer", tunai: "Tunai" } as const;
export type MetodeBayar = keyof typeof LABEL_METODE_BAYAR;
