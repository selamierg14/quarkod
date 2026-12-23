import AsyncStorage from "@react-native-async-storage/async-storage";
import { create } from "zustand";

/**
 * Kullanıcının kendi ekranından kaldırdığı yorumlar ve engellediği kişiler.
 *
 * App Store kullanıcı içeriği kuralı (1.2) iki şey istiyor: içeriği
 * şikayet edebilmek ve yazanı engelleyebilmek. Şikayet sunucuya gidiyor
 * (platform yöneticisi inceliyor); engelleme ise kişisel bir tercih:
 * "bu kişinin yazdıklarını BANA gösterme". Bu yüzden cihazda tutuluyor ve
 * girişsiz kullanıcı için de çalışıyor.
 *
 * Şikayet edilen yorum da şikayet edenin ekranından hemen kalkıyor —
 * kullanıcı "şikayet ettim ama hâlâ karşımda" durumunda kalmamalı.
 */

const ANAHTAR = "biyerlere.engellenenler.v1";

type Kayit = { yazarlar: string[]; yorumlar: string[] };

type EngellenenStore = Kayit & {
  yuklendi: boolean;
  yukle: () => Promise<void>;
  yazariEngelle: (yazar: string) => void;
  yorumuGizle: (yorumId: string) => void;
};

function kaydet(kayit: Kayit) {
  void AsyncStorage.setItem(ANAHTAR, JSON.stringify(kayit)).catch(() => {});
}

export const useEngellenenler = create<EngellenenStore>((set, get) => ({
  yazarlar: [],
  yorumlar: [],
  yuklendi: false,

  yukle: async () => {
    if (get().yuklendi) return;
    try {
      const ham = await AsyncStorage.getItem(ANAHTAR);
      const kayit = ham ? (JSON.parse(ham) as Partial<Kayit>) : {};
      set({
        yazarlar: Array.isArray(kayit.yazarlar) ? kayit.yazarlar : [],
        yorumlar: Array.isArray(kayit.yorumlar) ? kayit.yorumlar : [],
        yuklendi: true,
      });
    } catch {
      set({ yuklendi: true });
    }
  },

  yazariEngelle: (yazar) => {
    if (get().yazarlar.includes(yazar)) return;
    const yazarlar = [...get().yazarlar, yazar];
    set({ yazarlar });
    kaydet({ yazarlar, yorumlar: get().yorumlar });
  },

  yorumuGizle: (yorumId) => {
    if (get().yorumlar.includes(yorumId)) return;
    // Sınırsız büyümesin: en eski gizlenenler düşüyor (yorum zaten
    // platformca incelenmiş ya da kaybolmuş olur).
    const yorumlar = [...get().yorumlar, yorumId].slice(-500);
    set({ yorumlar });
    kaydet({ yazarlar: get().yazarlar, yorumlar });
  },
}));
