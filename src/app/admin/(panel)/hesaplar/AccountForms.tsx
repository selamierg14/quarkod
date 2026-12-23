"use client";

import { MODULLER, MODUL_ANAHTARLARI } from "@/lib/kimlik/moduller";
import { useActionState, useState } from "react";
import {
  Dialog,
  GonderDugmesi,
  KorunanForm,
  SifreAlani,
  SilDugmesi,
  TarihGirdisi,
  buttonClass,
} from "@/components/ui";
import {
  createAccount,
  enterAccount,
  toggleAccount,
  updateSubscription,
  type AccountFormState,
} from "./actions";
import { alanOzellikleri } from "@/lib/cekirdek/desenler";

const INPUT =
  "rounded-control border border-line bg-surface px-3 py-2 text-small text-ink outline-none placeholder:text-ink-faint transition focus:border-accent-500 focus:ring-2 focus:ring-accent-100";

export function NewAccountForm({ acikBasla = false }: { acikBasla?: boolean }) {
  const [open, setOpen] = useState(acikBasla);
  const [state, formAction, pending] = useActionState<AccountFormState, FormData>(
    createAccount,
    {},
  );

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={buttonClass({ size: "sm" })}
      >
        + Yeni hesap
      </button>
    );
  }

  return (
    <KorunanForm
      action={formAction}
      sonuc={state}
      sifirla
      className="flex flex-col gap-3 rounded-card bg-surface p-4 shadow-card ring-1 ring-line"
    >
      <h2 className="text-body font-semibold text-ink">Yeni hesap</h2>
      <p className="text-small text-ink-muted">
        Hesap ve ilk sahibi birlikte açılır. Sahibi daha sonra kendi
        işletmelerini ve sorumlularını kendisi ekler.
      </p>

      <div className="grid gap-3 sm:grid-cols-2">
        <label className="flex flex-col gap-1">
          <span className="text-caption text-ink-muted">Hesap adı (firma/zincir)</span>
          <input name="name" {...alanOzellikleri("isletmeAdi")} className={INPUT} />
        </label>

        <label className="flex flex-col gap-1">
          <span className="text-caption text-ink-muted">Sahibinin adı</span>
          <input name="ownerName" {...alanOzellikleri("kisiAdi")} className={INPUT} />
        </label>

        <label className="flex flex-col gap-1">
          <span className="text-caption text-ink-muted">Sahibinin e-postası</span>
          <input name="ownerEmail" {...alanOzellikleri("eposta")} className={INPUT} />
        </label>

        <label className="flex flex-col gap-1">
          <span className="text-caption text-ink-muted">Kullanıcı adı (giriş için)</span>
          <input
            name="ownerUsername"
            {...alanOzellikleri("kullaniciAdi", { zorunlu: false })}
            autoCapitalize="none"
            spellCheck={false}
            placeholder="boş bırakılırsa e-postadan türetilir"
            className={INPUT}
          />
        </label>

        <label className="flex flex-col gap-1">
          <span className="text-caption text-ink-muted">
            Cep telefonu (doğrulama kodu)
          </span>
          <input
            name="ownerPhone"
            {...alanOzellikleri("telefon")}
            placeholder="05XX XXX XX XX"
            className={INPUT}
          />
        </label>

        <label className="flex flex-col gap-1">
          <span className="text-caption text-ink-muted">Başlangıç şifresi</span>
          {/* Gizli + göster/üret (QA: şifre ekranda açık duruyordu). */}
          <SifreAlani className={INPUT} />
        </label>

        <GecerlilikAlani ad="yeni-hesap" />

        <fieldset className="flex flex-col gap-1 sm:col-span-2">
          <legend className="text-caption text-ink-muted">Satılan modüller</legend>
          <div className="flex flex-wrap gap-x-4 gap-y-1.5">
            {MODUL_ANAHTARLARI.map((modul) => (
              <label key={modul} className="flex items-center gap-1.5 text-small">
                <input
                  type="checkbox"
                  name="moduller"
                  value={modul}
                  defaultChecked={modul === "anket"}
                  className="h-4 w-4 accent-[var(--color-ink)]"
                />
                {MODULLER[modul]}
              </label>
            ))}
          </div>
        </fieldset>
      </div>

      {state.error ? (
        <p className="rounded-chip bg-danger-soft px-3 py-2 text-small text-danger-ink" role="alert">
          {state.error}
        </p>
      ) : null}
      {state.saved ? (
        <p className="rounded-chip bg-success-soft px-3 py-2 text-small text-success-ink" role="status">
          {state.saved}
        </p>
      ) : null}

      <div className="flex gap-2">
        <button
          type="submit"
          disabled={pending}
          className={buttonClass({ size: "md" })}
        >
          {pending ? "Açılıyor..." : "Hesabı aç"}
        </button>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className={buttonClass({ variant: "secondary", size: "md" })}
        >
          Kapat
        </button>
      </div>
    </KorunanForm>
  );
}

/** Bu hesabın paneline geç. */
export function EnterAccountButton({
  accountId,
  active,
  etiket = "Görüntüle",
}: {
  accountId: string;
  active: boolean;
  etiket?: string;
}) {
  return (
    <form action={enterAccount}>
      <input type="hidden" name="accountId" value={accountId} />
      {/* İkincil düğme: her satırda dolu mor bir düğme tekrar ettiğinde
          sayfanın asıl eylemi kayboluyordu (UI incelemesi). */}
      <GonderDugmesi
        disabled={!active}
        title={active ? "Paneli bu müşterinin gözünden aç" : "Askıdaki hesabın paneline girilemez"}
        className={buttonClass({ variant: "secondary", size: "sm" })}
      >
        {etiket}
      </GonderDugmesi>
    </form>
  );
}

export function ToggleAccountButton({
  accountId,
  accountName,
  active,
}: {
  accountId: string;
  accountName: string;
  active: boolean;
}) {
  const [acik, setAcik] = useState(false);
  const [state, formAction, pending] = useActionState<AccountFormState, FormData>(
    toggleAccount,
    {},
  );

  if (!active) {
    return (
      <form action={formAction} className="flex items-center gap-2">
        <input type="hidden" name="accountId" value={accountId} />
        <input type="hidden" name="hedef" value="aktif" />
        <GonderDugmesi
          title="Hesabı yeniden aktif et"
          className={buttonClass({ variant: "secondary", size: "sm" })}
        >
          Aktifleştir
        </GonderDugmesi>
        {state.error ? <span className="text-caption text-danger">{state.error}</span> : null}
      </form>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setAcik(true)}
        title="Askıya alınınca kullanıcılar giremez ve QR'lar çalışmaz; veri silinmez."
        className={buttonClass({ variant: "secondary", size: "sm", className: "text-danger-ink" })}
      >
        Askıya al
      </button>
      {/* Hesabın bütün kullanıcılarını dışarıda bırakıp QR'larını durduran
          işlem: ad yazdırılarak onaylanıyor, sebep denetim kaydına düşüyor
          (QA #10). Satır içi iki adımlı düğme bunun için fazla hafifti. */}
      <Dialog
        acik={acik}
        onClose={() => setAcik(false)}
        baslik={`${accountName} askıya alınsın mı?`}
        aciklama="Hesabın bütün kullanıcıları panele giremez, QR'lar ve Biyerlere görünürlüğü durur. Veri silinmez; istediğiniz an yeniden açabilirsiniz."
      >
        <KorunanForm
          id="askiya-al-formu"
          action={formAction}
          sonuc={state}
          className="flex flex-col gap-3"
        >
          <input type="hidden" name="accountId" value={accountId} />
          <input type="hidden" name="hedef" value="askiya" />
          <label className="flex flex-col gap-1 text-small">
            <span className="font-medium text-ink">Sebep</span>
            <textarea
              name="sebep"
              required
              minLength={3}
              maxLength={300}
              rows={2}
              placeholder="Örn. ödeme 30 gündür gecikmede"
              className={INPUT}
            />
          </label>
          <label className="flex flex-col gap-1 text-small">
            <span className="font-medium text-ink">
              Onaylamak için hesap adını yazın: <strong>{accountName}</strong>
            </span>
            <input name="onayAdi" required autoComplete="off" className={INPUT} />
          </label>
          {state.error ? <p className="text-small text-danger">{state.error}</p> : null}
        </KorunanForm>
        <div className="mt-4 flex justify-end gap-2">
          <button
            type="button"
            onClick={() => setAcik(false)}
            className={buttonClass({ variant: "secondary", size: "sm" })}
          >
            Vazgeç
          </button>
          <button
            type="submit"
            form="askiya-al-formu"
            disabled={pending}
            className={buttonClass({ variant: "destructive", size: "sm" })}
          >
            {pending ? "Askıya alınıyor…" : "Askıya al"}
          </button>
        </div>
      </Dialog>
    </>
  );
}

export function SubscriptionForm({
  accountId,
  expiresAt,
  moduller,
  iysCode,
}: {
  accountId: string;
  /** yyyy-aa-gg biçiminde ya da boş. */
  expiresAt: string;
  /** Hesabın sahibine (patron) açık modüller. */
  moduller: string[];
  iysCode: string;
}) {
  const [state, formAction, pending] = useActionState<AccountFormState, FormData>(
    updateSubscription,
    {},
  );

  return (
    <KorunanForm
      action={formAction}
      sonuc={state}
      className="flex flex-wrap items-end gap-3 border-t border-line bg-canvas/60 px-4 py-3"
    >
      <input type="hidden" name="accountId" value={accountId} />

      <GecerlilikAlani ad={accountId} baslangic={expiresAt} />

      {/* Modüller hesabın SAHİBİNE veriliyor; patron bunları kendi ekibine
          dağıtıyor (bkz. lib/moduller.ts). Önceden burada yalnızca "QR menü"
          vardı ve diğer dördü hiçbir ekrandan açılamıyordu — sysadmin bir
          müşteriye İYS ya da personel operasyonu satmak istediğinde
          dokunacağı bir yer yoktu. */}
      <fieldset className="flex flex-col gap-1 pb-1">
        <legend className="text-caption text-ink-muted">Açık modüller</legend>
        <div className="flex flex-wrap gap-x-4 gap-y-1">
          {MODUL_ANAHTARLARI.map((modul) => (
            <label key={modul} className="flex items-center gap-1.5 text-small">
              <input
                type="checkbox"
                name="moduller"
                value={modul}
                defaultChecked={moduller.includes(modul)}
                className="h-4 w-4 accent-[var(--color-ink)]"
              />
              {MODULLER[modul]}
            </label>
          ))}
        </div>
      </fieldset>

      <label className="flex flex-col gap-1 pb-2">
        <span className="text-caption text-ink-muted">İYS hizmet sağlayıcı kodu</span>
        <input
          name="iysCode"
          {...alanOzellikleri("iysKodu", { zorunlu: false })}
          defaultValue={iysCode}
          placeholder="ör. 123456"
          className={`${INPUT} w-36 py-1.5`}
        />
      </label>

      {state.gecmisOnayGerek ? (
        <label className="flex items-center gap-1.5 pb-2 text-small font-medium text-danger-ink">
          <input type="checkbox" name="gecmisOnay" value="1" required className="h-4 w-4" />
          Evet, süre hemen dolsun
        </label>
      ) : null}

      <button
        type="submit"
        disabled={pending}
        className="rounded-chip border border-line-strong bg-surface px-3 py-1.5 text-caption font-medium text-ink-soft hover:bg-canvas disabled:opacity-50"
      >
        {pending ? "Kaydediliyor…" : "Kaydet"}
      </button>

      <span className="pb-2 text-caption" role="alert">
        {state.error ? <span className="text-danger" role="alert">{state.error}</span> : null}
        {state.saved ? <span className="text-success-ink" role="status">{state.saved}</span> : null}
        {!state.error && !state.saved ? (
          <span className="text-ink-faint">
            Boş bırakılırsa süresiz. Tarih geçince QR kodları çalışmaz.
          </span>
        ) : null}
      </span>
    </KorunanForm>
  );
}


/** Bugünden itibaren ay ekleyen kısayol; girilen gün dahil sayılır. */
function ayEkle(ay: number): string {
  const t = new Date();
  t.setMonth(t.getMonth() + ay);
  const iki = (n: number) => String(n).padStart(2, "0");
  return `${t.getFullYear()}-${iki(t.getMonth() + 1)}-${iki(t.getDate())}`;
}

const KISAYOLLAR = [
  { etiket: "1 ay", ay: 1 },
  { etiket: "3 ay", ay: 3 },
  { etiket: "6 ay", ay: 6 },
  { etiket: "1 yıl", ay: 12 },
];

/**
 * Hesabın geçerlilik tarihi.
 *
 * Satış konuşması "31 Aralık" diye değil "bir yıllık" diye geçiyor; takvimden
 * gün saymak yerine süreyi seçip tarihi otomatik doldurmak hatayı azaltıyor.
 * Tarih yine görünür ve elle değiştirilebilir kalıyor.
 */
function GecerlilikAlani({
  ad,
  baslangic = "",
}: {
  ad: string;
  baslangic?: string;
}) {
  const [deger, setDeger] = useState(baslangic);
  const alanId = `gecerlilik-${ad}`;

  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={alanId} className="text-caption text-ink-muted">
        Hesap geçerlilik tarihi
      </label>
      <div className="flex flex-wrap items-center gap-1.5">
        <TarihGirdisi
          id={alanId}
          name="expiresAt"
          deger={deger}
          onDegisim={setDeger}
          className={`${INPUT} py-1.5`}
        />
        {KISAYOLLAR.map((k) => (
          <button
            key={k.ay}
            type="button"
            onClick={() => setDeger(ayEkle(k.ay))}
            className={buttonClass({ variant: "secondary", size: "sm" })}
          >
            +{k.etiket}
          </button>
        ))}
        {deger ? (
          <button
            type="button"
            onClick={() => setDeger("")}
            className="rounded-chip px-2 py-1 text-caption text-ink-muted underline underline-offset-2"
          >
            süresiz yap
          </button>
        ) : null}
      </div>
    </div>
  );
}
