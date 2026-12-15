// Sonuç ekranından sonra istenen tek tek işlemler ve işlem dağıtıcısı. Hepsi saf fonksiyondur; her istek bütün girdiyi yeniden verir (sunucu saklamaz).
import { BOYUT_TURLERI } from "./puanlama.js";
import { alanOf } from "./puanlama.js";
import { bolumById, degerlendir, degerlendirIc, dislama, kartVerisi, ortusmeCelisme } from "./motor.js";
import { istekDogrula } from "./dogrula.js";
import { adimOner } from "./adim.js";

// Sonuç sonrası işlemler için hesabı yeniden çalıştırır: ek soru kapıları atlanır (öğrenci onları zaten cevaplamıştır).
function yenidenHesapla(g) {
  const { donus, ic } = degerlendirIc({ ...g, kapiYok: true });
  if (donus.yetersiz || !donus.sonuc) throw { hata: "sonuc" };
  const sonuc = donus.sonuc;
  const ctx = { v: ic.pv.v, kn: ic.pv.kn, av: ic.pv.av, evd: ic.D.evd, bm: sonuc.bm, bsd: sonuc.bsd, al: ic.D.al };
  return { ic, sonuc, ctx };
}

// "Neden çıkmadı?": tek bölüm için, öğrencinin sonucuna göre dışlanma nedenleri (metni tarayıcı yazar).
function neden(g, id) {
  const { ic, sonuc, ctx } = yenidenHesapla(g),
    { D, all, sec, pv } = ic,
    x = all.find((y) => y.p.id == id),
    p = x.p;
  return {
    kart: kartVerisi({ x, ctx }),
    inShow: sonuc.show.includes(id),
    lvDisi: !g.kimlik.lv.includes(p.l),
    alanDisi: !!(D.al || []).length && !alanOf(p).some((a) => D.al.includes(a)) && !D.wants.includes(p),
    dislama: dislama(x, D.avc),
    oc: ortusmeCelisme(p, pv.v, pv.kn),
    sira: sec.pool.indexOf(x) + 1,
    havuz: sec.pool.length,
    son: Math.min(...sec.show.map((y) => y.s)),
  };
}

// İki bölümü yan yana karşılaştır: puanlar ve en çok ayrışan sekiz boyutun (bilinenlerden) ham değerleri.
function karsilastir(g, aId, bId) {
  const { ic, ctx } = yenidenHesapla(g),
    { all, pv } = ic,
    a = all.find((y) => y.p.id == aId),
    b = all.find((y) => y.p.id == bId);
  const rows = pv.v
    .map((n, i) => ({ i, a: a.p.v[i] ?? 4, b: b.p.v[i] ?? 4, d: Math.abs((a.p.v[i] ?? 4) - (b.p.v[i] ?? 4)) }))
    .filter((r) => BOYUT_TURLERI[r.i] != "T" && (!pv.kn || pv.kn[r.i]))
    .sort((x, y) => y.d - x.d)
    .slice(0, 8)
    .map(({ i, a: ra, b: rb }) => ({ i, a: ra, b: rb }));
  const k = (x) => {
    const c = kartVerisi({ x, ctx });
    return { id: c.id, s: c.s, band: c.band, band0: c.band0 };
  };
  return { a: k(a), b: k(b), rows };
}

// "Profilini düzelt" bölümündeki "bölüm: N" etiketleri: seçilen tek bölümün ham değerleri.
function bolum(g, id) {
  const { sonuc } = yenidenHesapla(g);
  if (!sonuc.show.includes(id)) throw { hata: "bolum" };
  return { v: bolumById(id).v.map((x) => x ?? 4) };
}

// Tek giriş: doğrulanmış istek -> yanıt nesnesi. Hata olursa { hata } fırlatılır.
function islemYap(b) {
  const c = istekDogrula(b);
  switch (c.islem) {
    case "sonuc":
      return degerlendir(c.g);
    case "neden":
      return neden(c.g, c.id);
    case "karsilastir":
      return karsilastir(c.g, c.a, c.b);
    case "bolum":
      return bolum(c.g, c.id);
    case "adim":
      return adimOner(c.adim);
    default:
      throw { hata: "islem" };
  }
}

export { bolum, islemYap, karsilastir, neden };
