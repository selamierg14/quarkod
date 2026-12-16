import Link from "next/link";
import { SearchX } from "lucide-react";
import { EmptyState, buttonClass } from "@/components/ui";

/**
 * Panel içindeki 404 — kenar çubuğu ve üst çubuk yerinde kalıyor.
 *
 * Önceden olmayan bir kayıt (ör. /admin/hesaplar/olmayan-hesap) sitenin
 * pazarlama 404'ünü açıyordu: kenar çubuğu kayboluyor, kullanıcı panelden
 * atılmış gibi oluyordu (QA #18).
 */
export default function PanelBulunamadi() {
  return (
    <EmptyState
      baslik="Kayıt bulunamadı"
      ikon={<SearchX className="h-5 w-5" aria-hidden="true" />}
      aksiyon={
        <Link href="/admin" className={buttonClass({ variant: "secondary", size: "sm" })}>
          Özete dön
        </Link>
      }
    >
      Aradığınız sayfa ya da kayıt yok, kaldırılmış olabilir veya erişiminiz dışında.
    </EmptyState>
  );
}
