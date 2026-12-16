"use client";

import { useEffect } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useToast } from "@/components/ui";

const MESAJLAR: Record<string, string> = {
  yok: "Bu sayfaya erişiminiz yok.",
  goruntuleme:
    "Bir hesabı görüntülerken platform sayfaları kapalı. Önce görüntülemeden çıkın.",
};

/**
 * Yetki kapılarının (requireModul, requireOwner...) yönlendirdiği
 * `?erisim=` parametresini bir kez bildirime çevirir ve adresten siler —
 * sayfa yenilenince bildirim tekrar çıkmasın.
 */
export function ErisimUyarisi() {
  const params = useSearchParams();
  const router = useRouter();
  const yol = usePathname();
  const { bildir } = useToast();
  const kod = params.get("erisim");

  useEffect(() => {
    if (!kod) return;
    const mesaj = MESAJLAR[kod];
    if (mesaj) bildir(mesaj, "hata");
    const kalan = new URLSearchParams(params.toString());
    kalan.delete("erisim");
    const sorgu = kalan.toString();
    router.replace(sorgu ? `${yol}?${sorgu}` : yol, { scroll: false });
  }, [kod, params, router, yol, bildir]);

  return null;
}
