import { LANG } from "../dil/dil.js";

// Ek özellikler: aydınlatma/onay, kaldığı yerden devam, sonucu kaydet/paylaş, iki bölüm karşılaştırma, yönetici yardımcıları.
// app.js'ten ÖNCE yüklenir; yalnızca fonksiyon tanımlar, app.js'in değişkenlerini (S, TOK, STEP, P, D...) çağrı anında kullanır.
// DATA_SURUM site/veri.js'tedir (veri/surum.csv'den üretilir)

// ---- Yapay zekâ çıktısı denetimi ----
// DeepSeek'in yazdığı serbest metin ekrana basılmadan önce süzülür. Süzmeye takılan madde ekranda gösterilmez (sessizce atılır);
// atılan sayısı AIG.red'de tutulur. Denetlenenler: bağlantı/kod, başka alfabe (Çince, Kiril), İngilizce talimat sızıntısı,
// "garanti" türü vaatler, kaynakta olmayan sayısal iddia (kontenjan, ücret, maaş, yüzde...), aşırı uzunluk.
const aiDenetimDurumu = { red: 0, son: [] };

const AI_YASAK = /https?:\/\/|www\.|[<>{}]|```|[Ѐ-ӿ一-鿿぀-ヿ가-힯؀-ۿ]|\b(ignore|previous instructions|system prompt|as an ai|language model|assistant)\b/i;

const AI_VAAT =
  /garanti|kesin(likle)? (iş|işe|bul|kazan|yerleş|başar)|mutlaka (iş|işe|bul|kazan|başar)|yüzde yüz|%\s*100\b|iş bulursun|işsiz kalmazsın|en iyi (okul|üniversite)|dünyanın en|türkiye'nin en/i;

const AI_VAAT_OLUMSUZ = /(yok|değil|vermez|verilmez|vermiyor|olmaz|sunmaz|sunulmaz|söz(ü)? verilemez|verme)\b/i;

const AI_IDDIA = /kontenjan|ücret|harç|burs|maaş|\bTL\b|₺|dolar|euro|€|%|yüzde|istihdam|mezun(lar)?ının|ünlü mezun|sıralama|taban|puan/i;

// İngilizce arayüzde AI cevapları İngilizce gelir; aynı denetimin İngilizce karşılıkları
const AI_VAAT_EN =
  /guarantee|(definitely|certainly|surely) (get|find|win|succeed|be placed)|100\s?%|you will (definitely|certainly|surely)|never (be )?unemployed|best (school|university)|world'?s (best|top)|turkey'?s (best|top)/i;

const AI_VAAT_OLUMSUZ_EN = /\b(no|not|never|cannot|without)\b|n't/i;

const AI_IDDIA_EN = /quota|tuition|\bfees?\b|scholarship|salary|\bTL\b|₺|dollar|euro|€|%|percent|employment rate|alumni|ranking|cut-?off|\bscores?\b/i;

const aiSayi = (s) => (String(s).match(/\d+(?:[.,]\d+)?/g) || []).map((x) => x.replace(",", "."));

// s: denetlenecek metin; izin: bu metinde geçmesine izin verilen kaynak (okul notu, hesaplanan gerçekler, öğrencinin yazdıkları)
function aiOk(s, izin, max) {
  if (typeof s != "string") return false;
  const t = s.trim();
  if (!t || t.length > (max || 400)) return false;
  if (AI_YASAK.test(t)) return false;
  const en = typeof LANG != "undefined" && LANG === "en";
  if ((en ? AI_VAAT_EN : AI_VAAT).test(t) && !(en ? AI_VAAT_OLUMSUZ_EN : AI_VAAT_OLUMSUZ).test(t)) return false;
  if ((en ? AI_IDDIA_EN : AI_IDDIA).test(t)) {
    const var_ = new Set(aiSayi(izin || ""));
    if (aiSayi(t).some((n) => !var_.has(n))) return false;
  }
  return true;
}

// Tek metin: geçerse temizlenmiş metin, geçmezse "" döner.
function aiTxt(s, izin, max) {
  const t = typeof s == "string" ? s.replace(/\s+/g, " ").trim() : "";
  if (aiOk(t, izin, max)) return t;
  if (t) {
    aiDenetimDurumu.red++;
    if (aiDenetimDurumu.son.length < 20) aiDenetimDurumu.son.push(t.slice(0, 120));
  }
  return "";
}

// Liste: yalnızca geçen maddeler kalır.
function aiList(a, izin, max, n) {
  return (Array.isArray(a) ? a : [])
    .map((x) => aiTxt(x, izin, max))
    .filter(Boolean)
    .slice(0, n || 6);
}

export { aiDenetimDurumu, aiList, aiOk, aiTxt };
