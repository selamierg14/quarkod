"use client";

import Link from "next/link";
import { useActionState } from "react";
import { buttonClass } from "@/components/ui";
import { biyerlereyeBasvur, type BasvuruState } from "./actions";

export function BasvuruFormu({ enUzun, yeniden }: { enUzun: number; yeniden: boolean }) {
  const [state, formAction, pending] = useActionState<BasvuruState, FormData>(biyerlereyeBasvur, {});

  if (state.saved) {
    return <p className="text-body font-medium text-success-ink">{state.saved}</p>;
  }

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <label htmlFor="not" className="text-small font-medium text-ink-muted">
          Bize iletmek istediğin bir not <span className="font-normal text-ink-faint">(isteğe bağlı)</span>
        </label>
        <textarea
          id="not"
          name="not"
          rows={3}
          maxLength={enUzun}
          placeholder="Ör. Moda'da üçüncü dalga kahveci, hafta sonu canlı müzik yapıyoruz."
          className="rounded-control border border-line bg-surface px-3 py-2 text-body text-ink"
        />
      </div>
      <label className="flex items-start gap-2.5 text-body text-ink-soft">
        <input type="checkbox" name="kosul" required className="mt-1 h-4 w-4 accent-[var(--color-ink)]" />
        <span>
          İşletme bilgilerimin, fotoğraflarımın ve müşteri yorumlarının Biyerlere uygulamasında herkese açık
          gösterilmesini kabul ediyorum.{" "}
          <Link href="/kullanim-kosullari" className="font-medium text-brand underline" target="_blank">
            Kullanım koşulları
          </Link>
        </span>
      </label>
      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" disabled={pending} className={buttonClass()}>
          {pending ? "Gönderiliyor…" : yeniden ? "Yeniden başvur" : "Başvur"}
        </button>
        {state.error ? <p className="text-small text-danger-ink">{state.error}</p> : null}
      </div>
    </form>
  );
}
