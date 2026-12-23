"use client";

import { useActionState } from "react";
import { acikYanitYaz, type AcikYanitState } from "./actions";
import { buttonClass } from "@/components/ui";

/**
 * Yoruma herkese açık yanıt — Biyerlere'de yorumun hemen altında görünür.
 *
 * Kötü bir yorum cevapsız kaldığında okuyan herkes yalnızca yorumu
 * görüyordu; işletmenin "haklısınız, şunu düzelttik" demesinin yolu yoktu.
 */
export function AcikYanitForm({
  id,
  mevcut,
  enUzun,
}: {
  id: string;
  mevcut: string | null;
  enUzun: number;
}) {
  const [state, formAction, pending] = useActionState<AcikYanitState, FormData>(acikYanitYaz, {});

  return (
    <form action={formAction} className="flex flex-col gap-2">
      <input type="hidden" name="id" value={id} />
      <label htmlFor="acikYanit" className="text-small font-medium text-ink-muted">
        Herkese açık yanıtınız
      </label>
      <textarea
        id="acikYanit"
        name="acikYanit"
        defaultValue={mevcut ?? ""}
        maxLength={enUzun}
        rows={3}
        placeholder="Teşekkür edin, varsa düzelttiğiniz şeyi söyleyin. Müşterinin kişisel bilgilerini yazmayın."
        className="rounded-control border border-line bg-surface px-3 py-2 text-body text-ink"
      />
      <div className="flex flex-wrap items-center gap-2">
        <button type="submit" disabled={pending} className={buttonClass({ size: "sm" })}>
          {pending ? "Kaydediliyor…" : mevcut ? "Yanıtı güncelle" : "Yanıtı yayınla"}
        </button>
        <span className="text-caption text-ink-faint">Boş bırakıp kaydetmek yanıtı kaldırır.</span>
      </div>
      {state.error ? <p className="text-caption text-danger-ink">{state.error}</p> : null}
      {state.saved ? <p className="text-caption text-success-ink">{state.saved}</p> : null}
    </form>
  );
}
