import { useEffect, useState } from "react";
import { Redirect } from "expo-router";
import { tanitimGorulduMu } from "../src/ozellikler/tanitim/tanitimDurumu";

/**
 * Kök adres: ilk açılışta tanıtım, sonra her zaman Keşfet.
 *
 * Bayrak okunana kadar hiçbir şey çizilmiyor (açılış ekranı zaten
 * görünür durumda); aksi hâlde Keşfet bir kare görünüp tanıtıma atlardı.
 */
export default function Kok() {
  const [hedef, setHedef] = useState<"/kesfet" | "/tanitim" | null>(null);

  useEffect(() => {
    let iptal = false;
    void tanitimGorulduMu().then((goruldu) => {
      if (!iptal) setHedef(goruldu ? "/kesfet" : "/tanitim");
    });
    return () => {
      iptal = true;
    };
  }, []);

  if (!hedef) return null;
  return <Redirect href={hedef} />;
}
