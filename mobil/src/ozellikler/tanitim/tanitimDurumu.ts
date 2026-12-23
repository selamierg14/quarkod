import AsyncStorage from "@react-native-async-storage/async-storage";

/**
 * Tanıtım ekranlarının görülüp görülmediği — cihaz başına bir kez.
 *
 * Anahtar sürümlü: tanıtım ileride baştan yazılırsa `v2` ile herkese
 * yeniden gösterilebilir, eski bayrak onu engellemez.
 */
const ANAHTAR = "biyerlere.tanitim.v1";

export async function tanitimGorulduMu(): Promise<boolean> {
  try {
    return (await AsyncStorage.getItem(ANAHTAR)) === "1";
  } catch {
    // Depolama okunamazsa tanıtımı her açılışta göstermek, ana ekrana
    // hiç ulaşamamaktan iyidir — ama kullanıcıyı da bıktırır. Görülmüş
    // say: tanıtım bir kolaylık, uygulamanın çalışması için şart değil.
    return true;
  }
}

export async function tanitimiGorulduIsaretle(): Promise<void> {
  try {
    await AsyncStorage.setItem(ANAHTAR, "1");
  } catch {
    // Yazılamazsa bir sonraki açılışta tekrar görünür; zararsız.
  }
}
