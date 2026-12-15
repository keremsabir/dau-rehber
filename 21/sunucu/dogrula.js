// İstek doğrulama: tarayıcıdan gelen her alanın türü, uzunluğu ve aralığı denetlenir. Geçersiz tek bir alan bütün isteği reddettirir ({ hata: "alan adı" } fırlatır).
// Doğrulama sonucu temizlenmiş (yalnızca beklenen alanları taşıyan) yeni bir nesnedir; gelen nesne olduğu gibi kullanılmaz.
import {
  ALAN_KIMLIKLERI,
  BAGLAM,
  DETAY_AGIRLIK,
  IKILI_AGIRLIK,
  INCE_AGIRLIK,
  KACIN_AGIRLIK,
  PROGRAMLAR,
  SECIM_AGIRLIK,
  SECIM_GRUPLARI,
  SENARYO_AGIRLIK,
} from "./veri.js";

const hata = (ad) => {
  throw { hata: ad };
};
const obje = (x, ad) => (x && typeof x == "object" && !Array.isArray(x) ? x : hata(ad));
const dizi = (x, ad, en = 100) => (Array.isArray(x) && x.length <= en ? x : hata(ad));
const tamDizi = (x, ad, n) => (Array.isArray(x) && x.length == n ? x : hata(ad));
const tam = (x, ad, a, b) => (Number.isInteger(x) && x >= a && x <= b ? x : hata(ad));
const metin = (x, ad, en) => (typeof x == "string" && x.length <= en ? x : hata(ad));
const sayiVeyaNull = (x, ad, a, b) => (x == null ? null : tam(x, ad, a, b));
const tekil = (l) => [...new Set(l)];

const PUAN_TURLERI = ["", "SAY", "EA", "SÖZ", "DİL", "TYT"];
const UYRUKLAR = ["TC", "KKTC", "KKTC4", "D"];
const DUZEYLER = ["LO", "L", "O"];
// Satırlı detay sorularının cevap anahtarları ("grup_satır") ve seçenek sayıları. "e" grubu (ders dili sorusu) puanı etkilemez, yalnızca kabul edilir.
const DQ_SECENEK = {};
DETAY_AGIRLIK.forEach((g, gi) => {
  if (g.r) g.r.forEach((_, k) => (DQ_SECENEK[gi + "_" + k] = g.W.length));
  else if (g.e) DQ_SECENEK[gi + "_0"] = 3;
});

const kimlikDogrula = (k) => {
  k = obje(k, "kimlik");
  const wants = dizi(k.wants, "kimlik.wants", 2).map((id) => (PROGRAMLAR.some((p) => p.id == id) ? id : hata("kimlik.wants")));
  return {
    u: UYRUKLAR.includes(k.u) ? k.u : hata("kimlik.u"),
    lv: DUZEYLER.includes(k.lv) ? k.lv : hata("kimlik.lv"),
    wants: tekil(wants),
    pt: PUAN_TURLERI.includes(k.pt) ? k.pt : hata("kimlik.pt"),
    sr: k.sr == null || k.sr === 0 ? 0 : tam(k.sr, "kimlik.sr", 1, 3000000),
  };
};

const cevapDogrula = (R) => {
  R = obje(R, "R");
  const sa = dizi(R.sa, "R.sa", 14).map((x) => sayiVeyaNull(x, "R.sa", 0, 4)),
    ab = dizi(R.ab, "R.ab", 8).map((x) => sayiVeyaNull(x, "R.ab", 0, 1));
  if (sa.length != 14 || ab.length != IKILI_AGIRLIK.length) hata("R.uzunluk");
  const sirali = (l, ad, en, ust) => tekil(dizi(l, ad, en).map((x) => tam(x, ad, 0, ust - 1))).sort((a, b) => a - b);
  const al = tekil(dizi(R.al, "R.al", 11).map((x) => (ALAN_KIMLIKLERI.includes(x) ? x : hata("R.al")))).sort(
    (a, b) => ALAN_KIMLIKLERI.indexOf(a) - ALAN_KIMLIKLERI.indexOf(b)
  );
  const dqmIn = obje(R.dqm || {}, "R.dqm"),
    dqm = {};
  Object.keys(dqmIn).forEach((g) => {
    const gi = tam(+g, "R.dqm", 0, DETAY_AGIRLIK.length - 1);
    if (!DETAY_AGIRLIK[gi].m) hata("R.dqm");
    dqm[gi] = sirali(dqmIn[g], "R.dqm", 20, DETAY_AGIRLIK[gi].o.length);
  });
  const dqIn = obje(R.dq || {}, "R.dq"),
    dq = {};
  Object.keys(dqIn).forEach((k) => {
    if (!(k in DQ_SECENEK)) hata("R.dq");
    dq[k] = tam(dqIn[k], "R.dq", 0, DQ_SECENEK[k] - 1);
  });
  return {
    sa,
    ab,
    al,
    ch: sirali(R.ch, "R.ch", 7, SECIM_AGIRLIK.length),
    av: sirali(R.av, "R.av", 5, KACIN_AGIRLIK.length),
    dqm,
    dq,
  };
};

const sozlukDogrula = (o, ad, anahtarAz, anahtarCok, degerAz, degerCok) => {
  o = obje(o || {}, ad);
  const cikti = {};
  Object.keys(o).forEach((k) => {
    cikti[tam(+k, ad, anahtarAz, anahtarCok)] = tam(o[k], ad, degerAz, degerCok);
  });
  return cikti;
};

// {yetenek: ağırlık} tablosu (yapay zekâ çıktısından türeyen küçük ağırlıklar; en çok 2 anahtar)
const agirlikDogrula = (o, ad, enCok) => {
  o = obje(o || {}, ad);
  const ks = Object.keys(o);
  if (ks.length > 2) hata(ad);
  const c = {};
  ks.forEach((k) => (c[tam(+k, ad, 0, 27)] = tam(o[k], ad, -enCok, enCok)));
  return c;
};

const kapiDurumuDogrula = (G) => {
  G = obje(G, "G");
  const ctx = {},
    ctxIn = obje(G.ctx || {}, "G.ctx");
  Object.keys(ctxIn).forEach((id) => {
    const q = BAGLAM.find((x) => x[0] == id);
    if (!q) hata("G.ctx");
    ctx[id] = tam(ctxIn[id], "G.ctx", -1, q[2].length - 1);
  });
  const seviyeler = (o, ad, tablo) => {
    const c = {},
      i = obje(o || {}, ad);
    Object.keys(i).forEach((k) => {
      const qi = tam(+k, ad, 0, tablo.length - 1);
      c[qi] = tam(i[k], ad, 0, tablo[qi].length - 1);
    });
    return c;
  };
  let el = null;
  if (G.el != null) {
    el = {};
    const e = obje(G.el, "G.el");
    Object.keys(e).forEach((g) => {
      if (!/^[a-z0-9]{2,6}$/.test(g)) hata("G.el");
      const l = dizi(e[g], "G.el", 2);
      el[g] = l.map((x) => (x === "0" || x === "1" || x === "" ? x : hata("G.el")));
    });
  }
  return {
    coreRound: tam(G.coreRound ?? 0, "G.coreRound", 0, 10),
    fineDone: tam(G.fineDone ?? 0, "G.fineDone", 0, 1),
    scenDone: tam(G.scenDone ?? 0, "G.scenDone", 0, 1),
    round: tam(G.round ?? 0, "G.round", 0, 1),
    e: tam(G.e ?? 0, "G.e", 0, 1),
    ctx,
    ctxDone: tekil(dizi(G.ctxDone || [], "G.ctxDone", 20).map((id) => (BAGLAM.some((x) => x[0] == id) ? id : hata("G.ctxDone")))),
    fqDone: tekil(dizi(G.fqDone || [], "G.fqDone", 60).map((x) => tam(x, "G.fqDone", 0, INCE_AGIRLIK.length - 1))),
    sqDone: tekil(dizi(G.sqDone || [], "G.sqDone", 60).map((x) => tam(x, "G.sqDone", 0, SENARYO_AGIRLIK.length - 1))),
    fqA: seviyeler(G.fqA, "G.fqA", INCE_AGIRLIK),
    sqA: seviyeler(G.sqA, "G.sqA", SENARYO_AGIRLIK),
    sqaA: sozlukDogrula(G.sqaA, "G.sqaA", 0, 1, 0, 3),
    el,
  };
};

// Girdinin tamamı. kapiYok: sonuç sonrası işlemlerde (neden çıkmadı vb.) ek soru kapıları atlanır.
function girdiDogrula(g) {
  g = obje(g, "g");
  const yazili = g.yazili === true ? true : g.yazili === false ? false : hata("yazili"),
    r2 = obje(g.r2, "r2"),
    pr = obje(g.pr, "pr");
  const sqxW = dizi(pr.sqxW || [], "pr.sqxW", 2).map((o) => dizi(o, "pr.sqxW", 4).map((w) => agirlikDogrula(w, "pr.sqxW", 2)));
  const skxIn = obje(pr.skx || {}, "pr.skx"),
    skx = {};
  Object.keys(skxIn).forEach((k) => (skx[tam(+k, "pr.skx", 0, 27)] = tam(skxIn[k], "pr.skx", -3, 3)));
  const G = kapiDurumuDogrula(g.G);
  const sa = cevapDogrula(g.R);
  // sqaA anahtarları pr.sqxW içinde olmalı
  Object.keys(G.sqaA).forEach((i) => {
    if (!sqxW[i] || G.sqaA[i] >= sqxW[i].length) hata("G.sqaA");
  });
  const rv = tamDizi(r2.v, "r2.v", 14).map((x) => (x == null || x === "" ? null : Number.isFinite(+x) && Math.abs(+x) <= 1000 ? +x : hata("r2.v")));
  return {
    kimlik: kimlikDogrula(g.kimlik),
    yazili,
    txtAll: metin(g.txtAll, "txtAll", 20000),
    v1: tamDizi(g.v1, "v1", 14).map((x) => tam(x, "v1", 0, 9)),
    r2: { v: rv, avoid: dizi(r2.avoid || [], "r2.avoid", 14).map((x) => tam(x, "r2.avoid", 0, 13)) },
    pr: {
      g: pr.g == null ? null : tamDizi(pr.g, "pr.g", 14).map((x) => tam(x, "pr.g", 0, 2)),
      avoid: dizi(pr.avoid || [], "pr.avoid", 14).map((x) => tam(x, "pr.avoid", 0, 13)),
      skx,
      sqxW,
    },
    R: sa,
    ve: g.ve == null ? null : tamDizi(g.ve, "ve", 14).map((x) => sayiVeyaNull(x, "ve", 0, 9)),
    G,
    kapiYok: g.kapiYok === true,
  };
}

const ISLEMLER = ["sonuc", "neden", "karsilastir", "bolum", "adim"];

// İstek gövdesi: { puan:1, islem, token, g, ...işleme özel alanlar }. Dönen nesne temizlenmiştir.
function istekDogrula(b) {
  const islem = ISLEMLER.includes(b.islem) ? b.islem : hata("islem");
  const bolumId = (x, ad) => (PROGRAMLAR.some((p) => p.id == x) ? x : hata(ad));
  const c = { islem };
  if (islem == "adim") {
    c.adim = adimDogrula(b.adim);
    return c;
  }
  c.g = girdiDogrula(b.g);
  if (islem == "neden" || islem == "bolum") c.id = bolumId(b.id, "id");
  if (islem == "karsilastir") {
    c.a = bolumId(b.a, "a");
    c.b = bolumId(b.b, "b");
  }
  return c;
}

// Sihirbaz adım uyarlaması isteği: o ana kadarki cevaplar (kısmi) ve hangi adım için soruluyor.
function adimDogrula(a) {
  a = obje(a, "adim");
  const R = cevapDogrula(a.R);
  const tur = ["ab", "av", "ch", "dqm"].includes(a.tur) ? a.tur : hata("adim.tur");
  const sira = tam(a.sira ?? 0, "adim.sira", 0, 30);
  const pr = obje(a.pr || {}, "adim.pr");
  const gs =
    a.grupSirasi == null
      ? null
      : dizi(a.grupSirasi, "adim.grupSirasi", SECIM_GRUPLARI.length).map((x) => tam(x, "adim.grupSirasi", 0, SECIM_GRUPLARI.length - 1));
  if (gs && tekil(gs).length != gs.length) hata("adim.grupSirasi");
  return {
    tur,
    sira,
    grupSirasi: gs,
    R,
    wants: tekil(dizi(a.wants || [], "adim.wants", 2).map((id) => (PROGRAMLAR.some((p) => p.id == id) ? id : hata("adim.wants")))),
    avoid: dizi(pr.avoid || [], "adim.pr", 14).map((x) => tam(x, "adim.pr", 0, 13)),
  };
}

export { girdiDogrula, istekDogrula, ISLEMLER };
