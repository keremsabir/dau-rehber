// Yerleştirme verisi: CSV okuma, doğrulama, src/veri/veri.js üretimi ve fark raporu. Komut satırı: araclar/veri.js
const BOM = /^\uFEFF/; // CSV başındaki görünmez BOM işareti (Excel ekler)
const PUAN_TURU = ["SAY", "EA", "SÖZ", "DİL", "TYT", "Y"];
const KOD = /^[abcden]\+?$/;

// CSV'yi satırlara böler. Ayırıcı ; (Türkçe Excel) ya da , olabilir; tırnaklı alanlar desteklenir. İlk satır başlıktır.
function csvOku(metin) {
  const t = metin.replace(BOM, "").replace(/\r/g, "");
  const ilk = t.split("\n")[0] || "";
  const ay = ilk.split(";").length >= ilk.split(",").length ? ";" : ",";
  const sat = [];
  let alan = "",
    satir = [],
    tirnak = false;
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (tirnak) {
      if (c === '"' && t[i + 1] === '"') ((alan += '"'), i++);
      else if (c === '"') tirnak = false;
      else alan += c;
    } else if (c === '"') tirnak = true;
    else if (c === ay) (satir.push(alan), (alan = ""));
    else if (c === "\n") (satir.push(alan), sat.push(satir), (satir = []), (alan = ""));
    else alan += c;
  }
  if (alan !== "" || satir.length) (satir.push(alan), sat.push(satir));
  return sat
    .slice(1)
    .map((s, i) => ({ no: i + 2, h: s.map((x) => x.trim()) }))
    .filter((r) => r.h.some((x) => x));
}
// "360,33" -> "360.33"; "133.398" (binlik nokta) -> "133398"; boş kalabilir
function sayi(x, sira) {
  x = (x || "").trim();
  if (!x) return "";
  if (sira) {
    if (/^\d{1,3}(\.\d{3})+$/.test(x)) x = x.replace(/\./g, "");
    return /^\d+$/.test(x) ? x : null;
  }
  x = x.replace(",", ".");
  return /^\d+(\.\d+)?$/.test(x) ? x : null;
}

// yerlestirme.csv + indirim.csv + surum.csv -> {puan, inf, surum, hata, uyari}
function coz({ yerlestirme, indirim, surum }, programAdlari) {
  const hata = [],
    uyari = [],
    bil = new Set(programAdlari || []);
  const puanSatir = [],
    gorulen = new Set();
  csvOku(yerlestirme).forEach(({ no, h }) => {
    const yer = `yerlestirme.csv satır ${no}`;
    if (h.length < 8) return hata.push(`${yer}: 8 sütun olmalı (${h.length} var)`);
    const [ad, tur, pt, dil, bp, up, bs, us] = h;
    if (!ad) return hata.push(`${yer}: bölüm adı boş`);
    if (bil.size && !bil.has(ad)) uyari.push(`${yer}: "${ad}" uygulamada tanımlı bir bölüm değil; yazım hatası olabilir (kullanılmaz)`);
    if (tur !== "L" && tur !== "O") hata.push(`${yer}: ${ad}: tür L veya O olmalı ("${tur}")`);
    if (!PUAN_TURU.includes(pt)) hata.push(`${yer}: ${ad}: puan türü ${PUAN_TURU.join("/")} olmalı ("${pt}")`);
    const k = [ad, tur, dil].join("|");
    if (gorulen.has(k)) hata.push(`${yer}: ${ad} (${dil || "tek program"}) iki kez yazılmış`);
    gorulen.add(k);
    const b = sayi(bp),
      u = sayi(up),
      sb = sayi(bs, 1),
      su = sayi(us, 1);
    [
      ["burslu puan", b, bp],
      ["ücretli puan", u, up],
      ["burslu sıra", sb, bs],
      ["ücretli sıra", su, us],
    ].forEach(([n, v, ham]) => {
      if (v === null) hata.push(`${yer}: ${ad}: ${n} sayı olmalı ("${ham}")`);
    });
    if (b === "" && u === "") hata.push(`${yer}: ${ad}: burslu ve ücretli puan ikisi de boş`);
    [
      ["burslu puan", b],
      ["ücretli puan", u],
    ].forEach(([n, v]) => {
      if (v && (+v < 100 || +v > 560)) hata.push(`${yer}: ${ad}: ${n} ${v} makul aralıkta değil (100–560)`);
    });
    [
      ["burslu sıra", sb],
      ["ücretli sıra", su],
    ].forEach(([n, v]) => {
      if (v && (+v < 1 || +v > 3000000)) hata.push(`${yer}: ${ad}: ${n} ${v} makul aralıkta değil`);
    });
    if (b && u && +u > +b) uyari.push(`${yer}: ${ad}: ücretli puan (${u}) burslu puandan (${b}) yüksek; ters yazılmış olabilir`);
    if (sb && su && +sb > +su) uyari.push(`${yer}: ${ad}: burslu sıra (${sb}) ücretli sıradan (${su}) büyük; ters yazılmış olabilir`);
    puanSatir.push([ad, tur, pt, dil, b ?? "", u ?? "", sb ?? "", su ?? ""].join("|"));
  });
  const infSatir = [],
    infGor = new Set();
  csvOku(indirim).forEach(({ no, h }) => {
    const yer = `indirim.csv satır ${no}`;
    if (h.length < 4) return hata.push(`${yer}: 4 sütun olmalı`);
    const [ad, tur, pt, kod] = h;
    if (!ad) return hata.push(`${yer}: bölüm adı boş`);
    if (bil.size && !bil.has(ad)) uyari.push(`${yer}: "${ad}" uygulamada tanımlı bir bölüm değil (kullanılmaz)`);
    if (tur !== "L" && tur !== "O") hata.push(`${yer}: ${ad}: tür L veya O olmalı`);
    if (!PUAN_TURU.includes(pt)) hata.push(`${yer}: ${ad}: puan türü ${PUAN_TURU.join("/")} olmalı ("${pt}")`);
    if (!KOD.test(kod)) hata.push(`${yer}: ${ad}: indirim kodu a, b, c, d, e veya n olmalı, istersen sonuna + ("${kod}")`);
    if (infGor.has(ad + tur)) hata.push(`${yer}: ${ad} iki kez yazılmış`);
    infGor.add(ad + tur);
    infSatir.push([ad, tur, pt, kod].join("|"));
  });
  // yerleştirme tablosunda olup indirim tablosunda olmayanlar (ve tersi)
  const pAd = new Set(puanSatir.map((s) => s.split("|").slice(0, 2).join("|")));
  const iAd = new Set(infSatir.map((s) => s.split("|").slice(0, 2).join("|")));
  [...pAd].filter((x) => !iAd.has(x)).forEach((x) => uyari.push(`${x.replace("|", " (")}) yerleştirme tablosunda var, indirim tablosunda yok`));
  [...iAd].filter((x) => !pAd.has(x)).forEach((x) => uyari.push(`${x.replace("|", " (")}) indirim tablosunda var, yerleştirme tablosunda yok`));
  const sv = {};
  csvOku(surum).forEach(({ h }) => (sv[h[0]] = h[1] || ""));
  if (!sv.ad) hata.push("surum.csv: 'ad' satırı eksik");
  if (!/^\d{2}\.\d{2}\.\d{4}$/.test(sv.tarih || "")) hata.push(`surum.csv: 'tarih' GG.AA.YYYY biçiminde olmalı ("${sv.tarih || ""}")`);
  if (!puanSatir.length) hata.push("yerlestirme.csv boş");
  return { puan: puanSatir, inf: infSatir, surum: { ad: sv.ad || "", tarih: sv.tarih || "" }, hata, uyari };
}

// src/veri/veri.js içeriği (elle düzenlenmez; ES modülü olarak dışa aktarır)
function uret({ puan, inf, surum }) {
  return `// BU DOSYA ELLE DÜZENLENMEZ. veri/*.csv dosyalarından "npm run veri-yaz" ile üretilir (bkz. veri/OKU-BENI.md).
export const DATA_SURUM = ${JSON.stringify(surum)};
// Satır: Program adı|L veya O|SAY/EA/SÖZ/DİL/TYT/Y|dil/varyant (tek programsa boş)|burslu puan|ücretli veya %50 indirimli en düşük puan|burslu sıra|ücretli veya %50 indirimli en yüksek sıra (bilinmeyen boş kalır)
export const PUAN = \`${puan.join("\n")}\`;
// Satır: Ad|L/O|puan türü|ücretli indirim kodu (a=ilk 3 tercihe %75 ve 4-5. tercihe %50; b=ilk 3 tercihe %25; c=%75; d=ilk 3 tercihe %50; e=İngilizce/Türkçe farklı; n=ücretli kontenjan yok; sonundaki + = %50 indirimli kontenjanda ilk 3 tercihe ek %25)
export const INF_RAW = \`${inf.join("\n")}\`;
`;
}

// Eski src/veri/veri.js'ten (veya aynı biçimli metinden) satırları geri okur: fark raporu için
function eskiOku(js) {
  const g = (ad) => {
    const m = new RegExp("const " + ad + " = `([^`]*)`").exec(js || "");
    return m ? m[1].split("\n").filter(Boolean) : [];
  };
  const sv = /const DATA_SURUM = (\{[^}]*\})/.exec(js || "");
  return { puan: g("PUAN"), inf: g("INF_RAW"), surum: sv ? JSON.parse(sv[1]) : null };
}
// Eski ve yeni veri arasındaki farkları okunur satırlara çevirir; büyük değişimler "⚠" ile işaretlenir
function fark(eski, yeni) {
  const out = [];
  const dene = (basl, e, y, anahtar, alanlar) => {
    const harita = (l) => new Map(l.map((s) => [anahtar(s.split("|")), s.split("|")]));
    const em = harita(e),
      ym = harita(y);
    ym.forEach((v, k) => {
      if (!em.has(k)) return out.push(`+ ${basl}: ${k} eklendi`);
      const o = em.get(k);
      alanlar.forEach(([i, ad, sayisal]) => {
        if ((o[i] || "") === (v[i] || "")) return;
        let isr = "";
        if (sayisal && o[i] && v[i]) {
          const oran = Math.abs(+v[i] - +o[i]) / Math.abs(+o[i]);
          if (oran > (ad.includes("sıra") ? 0.35 : 0.06)) isr = "  ⚠ büyük değişim";
        }
        out.push(`~ ${basl}: ${k} · ${ad}: ${o[i] || "(boş)"} → ${v[i] || "(boş)"}${isr}`);
      });
    });
    em.forEach((_, k) => !ym.has(k) && out.push(`- ${basl}: ${k} silindi`));
  };
  dene("yerleştirme", eski.puan, yeni.puan, (a) => `${a[0]} (${a[1]}${a[3] ? ", " + a[3] : ""})`, [
    [2, "puan türü", 0],
    [4, "burslu puan", 1],
    [5, "ücretli puan", 1],
    [6, "burslu sıra", 1],
    [7, "ücretli sıra", 1],
  ]);
  dene("indirim", eski.inf, yeni.inf, (a) => `${a[0]} (${a[1]})`, [
    [2, "puan türü", 0],
    [3, "indirim kodu", 0],
  ]);
  return out;
}
module.exports = { csvOku, sayi, coz, uret, eskiOku, fark };
