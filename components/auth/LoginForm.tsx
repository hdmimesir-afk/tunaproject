"use client";

import { useActionState } from "react";
import { useSearchParams } from "next/navigation";
import { Btn, Field, TextIn } from "@/components/ui";
import { MUTED } from "@/components/ui/tokens";
import { masuk, type HasilForm } from "@/lib/actions/auth";
import { SandiIn } from "./SandiIn";

export function LoginForm() {
  const params = useSearchParams();
  const [state, action, pending] = useActionState<HasilForm, FormData>(masuk, undefined);
  const nonaktif = params.get("status") === "nonaktif";
  const tautanMati = params.get("status") === "tautan";
  return (
    <form action={action} className="mt-5 space-y-4">
      <input type="hidden" name="next" value={params.get("next") ?? ""} />
      {nonaktif && !state?.error && <Pesan>Akunnya belum aktif. Coba hubungi pengelola akses.</Pesan>}
      {tautanMati && !state?.error && <Pesan>Tautan sudah tidak berlaku atau udah kepakai. Minta tautan baru aja ke pengelola akses.</Pesan>}
      {state?.error && <Pesan>{state.error}</Pesan>}
      <Field label="Email" error={state?.kolom?.email?.[0]}>
        <TextIn name="email" type="email" autoComplete="username" inputMode="email" placeholder="nama@katalis.com" required />
      </Field>
      <Field label="Kata sandi" error={state?.kolom?.password?.[0]}>
        <SandiIn name="password" autoComplete="current-password" required />
      </Field>
      <div className="pt-1">
        <Btn type="submit" full disabled={pending}>{pending ? "Memeriksa..." : "Masuk"}</Btn>
      </div>
      <p className="text-center text-[12.5px] leading-relaxed" style={{ color: MUTED }}>
        Lupa kata sandi atau belum punya akun? Hubungi pengelola akses.
      </p>
    </form>
  );
}

export function Pesan({ children }: { children: React.ReactNode }) {
  return <div role="alert" className="rounded-2xl px-3.5 py-2.5 text-[13px]" style={{ background: "#FBE5E3", color: "#A8322B" }}>{children}</div>;
}
