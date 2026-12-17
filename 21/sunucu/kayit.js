// İzinli kayıt: öğrenci ayrıca izin verdiyse, doğrulanmış cevapları ve hesaplanan önerileri (serbest yazı HARİÇ) doğruluk testi için saklamak üzere hazırlar.
// Saf fonksiyon: depoya yazmaz. Saklama, süre ve sınırlar worker.js'tedir. Kayıtta ad, IP, jeton ve öğrencinin yazdığı metin bulunmaz.
import { istekDogrula } from "./dogrula.js";

const KAYIT_SURUM = 1; // kayıt biçimi değişirse artır (eski kayıtlar yine okunabilsin diye)
const yuvarla = (x) => Math.round(x * 10) / 10;

// b: istek gövdesi, yanit: islemYap(b)'nin sonucu. Sonuç ekranı verilmediyse (ek soru, bilgi yetersiz vb.) null döner: o durumda kaydedilecek öneri yoktur.
function kayitOlustur(b, yanit) {
  if (!b || b.islem !== "sonuc" || !yanit || !yanit.sonuc || !yanit.profil) return null;
  const { g } = istekDogrula(b),
    S = yanit.sonuc,
    P = yanit.profil;
  // Serbest yazı (txtAll) ve "kapı yok" bayrağı kayda girmez. Geri kalan her şey sayı, seçenek numarası veya bölüm kimliğidir.
  const girdi = { ...g };
  delete girdi.txtAll;
  delete girdi.kapiYok;
  return {
    sv: KAYIT_SURUM,
    g: girdi,
    tk: g.kapiYok ? 1 : 0, // 1 = sonuç ekranında profil düzeltilerek yeniden hesaplanmış
    p: { v: P.v.map(yuvarla), k: P.kn.map((x) => (x ? 1 : 0)).join(""), a: P.av },
    o: S.show.map((id) => [id, yuvarla(S.kart[id].s), S.kart[id].band]), // önerilen bölümler: [kimlik, puan, uyum etiketi]
    w: S.wxs, // öğrencinin belirttiği hayal bölümler
    bm: yuvarla(S.bm),
    bsd: yuvarla(S.bsd),
  };
}

export { KAYIT_SURUM, kayitOlustur };
