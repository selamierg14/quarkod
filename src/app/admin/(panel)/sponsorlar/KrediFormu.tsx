"use client";

import { useActionState, useEffect } from "react";
import { KorunanForm, buttonClass, useToast } from "@/components/ui";
import { krediEkle, type KrediDurumu } from "./actions";

/** Push kredisi ekleme — sonuç (hata ya da yeni bakiye) bildirimle dönüyor. */
export function KrediFormu({ businessId, bakiye }: { businessId: string; bakiye: number }) {
  const [state, formAction, pending] = useActionState<KrediDurumu, FormData>(krediEkle, {});
  const { bildir } = useToast();

  useEffect(() => {
    if (state.error) bildir(state.error, "hata");
    else if (state.saved) bildir(state.saved, "basari");
  }, [state, bildir]);

  return (
    <KorunanForm action={formAction} sonuc={state} sifirla className="flex items-center gap-2">
      <input type="hidden" name="businessId" value={businessId} />
      <span className="font-semibold tabular text-ink">{bakiye}</span>
      <input
        type="number"
        name="adet"
        min={1}
        max={100000}
        step={1}
        required
        placeholder="adet"
        aria-label="Eklenecek kredi adedi"
        aria-invalid={state.error ? true : undefined}
        className="w-20 rounded-chip border border-line bg-surface px-2 py-1 text-caption outline-none focus:border-accent-500 focus:ring-2 focus:ring-accent-100 aria-invalid:border-danger"
      />
      <button
        type="submit"
        disabled={pending}
        className={buttonClass({ variant: "secondary", size: "sm" })}
      >
        {pending ? "Ekleniyor…" : "Kredi ekle"}
      </button>
    </KorunanForm>
  );
}
