"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { buttonClass, SilDugmesi, useToast } from "@/components/ui";
import { ImageUpload } from "@/components/ImageUpload";
import {
  fotografEkle,
  fotografSil,
  fotografTasi,
  kuponKullan,
  sadakatAyarla,
  type GaleriFormState,
  type KuponFormState,
  type SadakatFormState,
} from "./sadakat-actions";

const INPUT =
  "rounded-control border border-line bg-surface px-3 py-2 text-small text-ink outline-none placeholder:text-ink-faint transition focus:border-accent-500 focus:ring-2 focus:ring-accent-100";
const ETIKET = "text-small font-medium text-ink-soft";
const YARDIM = "text-caption text-ink-faint";

/** Eylem sonucunu bir kez bildirime çeviren küçük yardımcı. */
function useSonucBildir(state: { error?: string; saved?: string }) {
  const { bildir } = useToast();
  const son = useRef(state);
  useEffect(() => {
    if (son.current === state) return;
    son.current = state;
    if (state.error) bildir(state.error, "hata");
    else if (state.saved) bildir(state.saved);
  }, [state, bildir]);
}

export function SadakatAyari({
  business,
}: {
  business: {
    id: string;
    sadakatAktif: boolean;
    sadakatEsik: number;
    sadakatOdul: string | null;
    sadakatBaslangic: string | null;
  };
}) {
  const [state, formAction, pending] = useActionState<SadakatFormState, FormData>(
    sadakatAyarla,
    {},
  );
  useSonucBildir(state);
  const [aktif, setAktif] = useState(business.sadakatAktif);

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <input type="hidden" name="id" value={business.id} />

      <div className="rounded-control bg-canvas px-3 py-2.5">
        <p className={YARDIM}>
          Açarsanız Biyerlere kullanıcıları masadaki karekodu her okuttuklarında kartlarına bir damga
          eklenir; eşiğe ulaşınca uygulamadaki cüzdanlarına bir kupon düşer. Kuponu kasada aşağıdaki{" "}
          <strong>Kupon doğrula</strong> alanından kullanırsınız. Açtığınız günden önceki ziyaretler
          sayılmaz.
        </p>
      </div>

      <label className="flex items-center gap-2">
        <input
          type="checkbox"
          name="sadakatAktif"
          checked={aktif}
          onChange={(e) => setAktif(e.target.checked)}
          className="h-4 w-4 accent-accent-600"
        />
        <span className={ETIKET}>Sadakat kartı açık</span>
      </label>

      <div className="grid gap-3 sm:grid-cols-[10rem_1fr]">
        <label className="flex flex-col gap-1">
          <span className={ETIKET}>Kaç ziyarette bir</span>
          <input
            name="sadakatEsik"
            type="number"
            min={3}
            max={30}
            step={1}
            defaultValue={business.sadakatEsik}
            className={INPUT}
          />
        </label>
        <label className="flex flex-col gap-1">
          <span className={ETIKET}>Ödül</span>
          <input
            name="sadakatOdul"
            maxLength={60}
            defaultValue={business.sadakatOdul ?? ""}
            placeholder="ör. Ücretsiz filtre kahve"
            className={INPUT}
            required={aktif}
          />
        </label>
      </div>
      {business.sadakatAktif && business.sadakatBaslangic ? (
        <span className={YARDIM}>
          {new Date(business.sadakatBaslangic).toLocaleDateString("tr-TR", {
            day: "numeric",
            month: "long",
            year: "numeric",
          })}{" "}
          tarihinden beri açık. Eşiği ya da ödülü değiştirmek müşterilerin biriktirdiği damgaları
          silmez; kartı kapatıp yeniden açmak sıfırlar.
        </span>
      ) : null}

      <div>
        <button type="submit" disabled={pending} className={buttonClass({ variant: "primary" })}>
          {pending ? "Kaydediliyor…" : "Kaydet"}
        </button>
      </div>
    </form>
  );
}

export function KuponDogrula({ businessId }: { businessId: string }) {
  const [state, formAction, pending] = useActionState<KuponFormState, FormData>(kuponKullan, {});
  const formRef = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state.kabul) formRef.current?.reset();
  }, [state]);

  return (
    <form ref={formRef} action={formAction} className="flex flex-col gap-3">
      <input type="hidden" name="businessId" value={businessId} />
      <p className={YARDIM}>
        Müşteri uygulamadaki cüzdanında 8 haneli bir kod gösterir. Kod 15 dakikada bir yenilenir; ekran
        görüntüsü işe yaramaz.
      </p>
      <div className="flex flex-wrap items-end gap-2">
        <label className="flex flex-col gap-1">
          <span className={ETIKET}>Kod</span>
          <input
            name="kod"
            required
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            maxLength={10}
            placeholder="ör. 7KQ2M9XA"
            className={`${INPUT} w-44 font-mono uppercase tracking-widest`}
          />
        </label>
        <button type="submit" disabled={pending} className={buttonClass({ variant: "primary" })}>
          {pending ? "Kontrol ediliyor…" : "Kuponu kullan"}
        </button>
      </div>
      {state.error ? (
        <p role="alert" className="text-small text-red-700">
          {state.error}
        </p>
      ) : null}
      {state.kabul ? (
        <p role="status" className="rounded-control bg-emerald-50 px-3 py-2 text-small text-emerald-900">
          ✓ Geçerli — <strong>{state.kabul.indirim}</strong>
          {state.kabul.musteri ? ` · ${state.kabul.musteri}` : ""}. Kupon kullanıldı olarak işaretlendi.
        </p>
      ) : null}
    </form>
  );
}

export function Galeri({
  businessId,
  fotograflar,
  enFazla,
}: {
  businessId: string;
  fotograflar: { id: string; adres: string }[];
  enFazla: number;
}) {
  const [state, formAction, pending] = useActionState<GaleriFormState, FormData>(fotografEkle, {});
  useSonucBildir(state);
  // Başarılı eklemeden sonra yükleme alanı boşalsın diye yeniden kuruluyor.
  const [anahtar, setAnahtar] = useState(0);
  const son = useRef(state);
  useEffect(() => {
    if (son.current !== state && state.saved) setAnahtar((a) => a + 1);
    son.current = state;
  }, [state]);

  const dolu = fotograflar.length >= enFazla;

  return (
    <div className="flex flex-col gap-4">
      {fotograflar.length > 0 ? (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {fotograflar.map((f, i) => (
            <li key={f.id} className="flex flex-col gap-1.5">
              {/* eslint-disable-next-line @next/next/no-img-element -- data URI'den sunulan küçük önizleme */}
              <img
                src={f.adres}
                alt={`Galeri fotoğrafı ${i + 1}`}
                className="aspect-[4/3] w-full rounded-control border border-line object-cover"
              />
              <div className="flex items-center gap-1">
                <form action={fotografTasi}>
                  <input type="hidden" name="businessId" value={businessId} />
                  <input type="hidden" name="fotoId" value={f.id} />
                  <input type="hidden" name="yon" value="geri" />
                  <button
                    type="submit"
                    disabled={i === 0}
                    aria-label="Öne al"
                    className={buttonClass({ variant: "ghost", size: "sm" })}
                  >
                    ←
                  </button>
                </form>
                <form action={fotografTasi}>
                  <input type="hidden" name="businessId" value={businessId} />
                  <input type="hidden" name="fotoId" value={f.id} />
                  <input type="hidden" name="yon" value="ileri" />
                  <button
                    type="submit"
                    disabled={i === fotograflar.length - 1}
                    aria-label="Arkaya al"
                    className={buttonClass({ variant: "ghost", size: "sm" })}
                  >
                    →
                  </button>
                </form>
                <form action={fotografSil} className="ml-auto">
                  <input type="hidden" name="businessId" value={businessId} />
                  <input type="hidden" name="fotoId" value={f.id} />
                  <SilDugmesi className={buttonClass({ variant: "ghost", size: "sm" })}>Sil</SilDugmesi>
                </form>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className={YARDIM}>Henüz fotoğraf yok. İlk fotoğraf mekan sayfasında en başta görünür.</p>
      )}

      {dolu ? (
        <p className={YARDIM}>
          {enFazla} fotoğraf sınırına ulaştınız. Yenisini eklemek için birini silin.
        </p>
      ) : (
        <form action={formAction} className="flex flex-col gap-3 border-t border-line pt-4">
          <input type="hidden" name="businessId" value={businessId} />
          <ImageUpload
            key={anahtar}
            name="veri"
            kind="cover"
            label="Fotoğraf ekle"
            hint="Mekanın içinden, yemeklerden, manzaradan. Kendiliğinden küçültülür."
            initial={null}
            brandColor="#4f46e5"
          />
          <div>
            <button type="submit" disabled={pending} className={buttonClass({ variant: "primary" })}>
              {pending ? "Yükleniyor…" : "Galeriye ekle"}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
