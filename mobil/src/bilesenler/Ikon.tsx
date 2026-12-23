import {
  ArrowUpDown,
  Award,
  BadgeCheck,
  Bell,
  Camera,
  Check,
  CircleCheck,
  Clock,
  Coffee,
  Compass,
  Crown,
  Fish,
  Flame,
  Flashlight,
  FlashlightOff,
  Footprints,
  Gift,
  Heart,
  KeyRound,
  Leaf,
  LogOut,
  Lock,
  MapPin,
  Martini,
  Map as HaritaCizimi,
  Route,
  Wallet,
  User,
  Users,
  Megaphone,
  Moon,
  Music,
  Navigation,
  PartyPopper,
  PawPrint,
  Plug,
  ScanLine,
  Search,
  ShieldCheck,
  Smartphone,
  Sparkles,
  SquareParking,
  QrCode,
  ChevronRight,
  Star,
  Ticket,
  TriangleAlert,
  Trophy,
  Tv,
  Utensils,
  Wifi,
  Wind,
  Wine,
  X,
  Zap,
  BadgePercent,
  CalendarDays,
  type LucideIcon,
} from "lucide-react-native";
import { renkler } from "../tasarim";

/**
 * Uygulamanın tek ikon kaynağı.
 *
 * Neden emoji değil: emoji her platformda farklı çiziliyor (iOS'ta parlak
 * 3B, Android'de düz), rengi temaya uymuyor ve ekran okuyucuya "yüzen
 * kalp" gibi anlamsız adlar okutuyor. Çizgi ikon temanın rengini alıyor,
 * boyutu metne hizalanıyor. "Vapur" tasarımının parçası.
 *
 * Ad listesi bilinçli olarak kapalı: ekranlar lucide'ı doğrudan içe
 * aktarmıyor, böylece aynı kavram (ör. "ödül") her yerde aynı çizimle
 * görünüyor ve paket boyutu yalnızca burada kullanılanlarla sınırlı.
 */
const IKONLAR = {
  bildirim: Bell,
  sirala: ArrowUpDown,
  kamera: Camera,
  tik: Check,
  tikDaire: CircleCheck,
  dogrulandi: BadgeCheck,
  saat: Clock,
  kahve: Coffee,
  pusula: Compass,
  tac: Crown,
  balik: Fish,
  alev: Flame,
  fener: Flashlight,
  fenerKapali: FlashlightOff,
  ayakIzi: Footprints,
  hediye: Gift,
  kalp: Heart,
  anahtar: KeyRound,
  yaprak: Leaf,
  cikis: LogOut,
  kilit: Lock,
  konum: MapPin,
  kokteyl: Martini,
  harita: HaritaCizimi,
  rota: Route,
  cuzdan: Wallet,
  kisi: User,
  kisiler: Users,
  duyuru: Megaphone,
  ay: Moon,
  muzik: Music,
  yolTarifi: Navigation,
  kutlama: PartyPopper,
  pati: PawPrint,
  priz: Plug,
  tara: ScanLine,
  ara: Search,
  kalkan: ShieldCheck,
  telefon: Smartphone,
  parilti: Sparkles,
  otopark: SquareParking,
  qr: QrCode,
  ileri: ChevronRight,
  yildiz: Star,
  bilet: Ticket,
  uyari: TriangleAlert,
  kupa: Trophy,
  rozet: Award,
  ekran: Tv,
  yemek: Utensils,
  wifi: Wifi,
  ruzgar: Wind,
  sarap: Wine,
  kapat: X,
  simsek: Zap,
  indirim: BadgePercent,
  takvim: CalendarDays,
} satisfies Record<string, LucideIcon>;

export type IkonAdi = keyof typeof IKONLAR;

export function Ikon({
  ad,
  boyut = 18,
  renk = renkler.metin.ana,
  kalinlik = 2,
  dolu = false,
}: {
  ad: IkonAdi;
  boyut?: number;
  renk?: string;
  kalinlik?: number;
  /** Yıldız/kalp gibi "seçili" hâlleri dolu çizmek için. */
  dolu?: boolean;
}) {
  const Cizim = IKONLAR[ad];
  return (
    <Cizim
      size={boyut}
      color={renk}
      strokeWidth={kalinlik}
      fill={dolu ? renk : "none"}
      // Dekoratif: anlamı yanındaki metin ya da düğmenin etiketi taşıyor.
      // Erişilebilirlik özelliği verilmiyor — SVG ekran okuyucuya zaten
      // odaklanabilir bir öğe olarak görünmüyor; web'de ise bu özellikler
      // DOM'a bilinmeyen öznitelik olarak sızıp uyarı üretiyordu.
    />
  );
}

/** Mekan türünün ikonu — kartlar, harita sayfası ve mekan başlığı aynı dili konuşsun. */
export const TUR_IKONLARI: Record<string, IkonAdi> = {
  yeme_icme: "kahve",
  balikci: "balik",
  gece_kulubu: "kokteyl",
};

export function turIkonu(tur: string): IkonAdi {
  return TUR_IKONLARI[tur] ?? "konum";
}
