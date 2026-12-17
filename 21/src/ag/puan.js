import { API, istekJetonu, setIstekJetonu, yoneticiOturumu } from "./api.js";
import { kayitIzni } from "../arayuz/onay.js";

// Puanlama sunucusuna istek ("puan": 1). Bölüm profilleri ve puan ağırlıkları tarayıcıda yoktur; sonuç, ek sorular, "neden çıkmadı",
// karşılaştırma ve sihirbaz adım kararı sunucuda hesaplanır. Her yanıtla yenilenmiş jeton gelir.
// Hata olursa { puan: true, code, ... } fırlatılır; tarayıcıda yedek hesap YOKTUR (cevaplar kaybolmaz, çağıran "Tekrar dene" gösterir).
async function puanIstegi(islem, govde = {}, zamanAsimi = 30000) {
  if (!istekJetonu) throw { puan: true, code: "token" };
  let r;
  try {
    r = await fetch(API, {
      method: "POST",
      headers: { "content-type": "application/json" },
      // kayit: öğrenci ayrı kayıt kutusunu işaretlediyse sunucu seçilen cevapları ve önerileri saklar (yazı hariç); işaretlemediyse alan hiç gönderilmez
      body: JSON.stringify({ puan: 1, islem, token: istekJetonu, ses: yoneticiOturumu, ...(islem == "sonuc" && kayitIzni() ? { kayit: true } : {}), ...govde }),
      signal: AbortSignal.timeout(zamanAsimi),
    });
  } catch (x) {
    throw { puan: true, code: x && x.name == "TimeoutError" ? "timeout" : "net", message: "hesaplama sunucusuna ulaşılamadı" };
  }
  const d = await r.json().catch(() => ({}));
  if (r.status == 403 && d.error == "token") throw { puan: true, code: "token" };
  if (r.status == 429) throw { puan: true, code: "puan_limit", retry: d.retry };
  if (!r.ok) throw { puan: true, code: "err", message: "HTTP " + r.status + " · " + (d.error || "") + (d.alan ? " · " + d.alan : "") };
  if (d.token) setIstekJetonu(d.token);
  return d;
}

export { puanIstegi };
