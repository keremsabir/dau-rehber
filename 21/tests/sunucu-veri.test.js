// Tarayıcıdaki (herkese açık) tablolar ile sunucudaki (gizli) tabloların birbiriyle tutarlı olduğunu denetler.
// Sunucu verisi yalnızca sunucu/ klasöründedir; tarayıcıda yalnızca metinler ve herkese açık kurallar kalır. İkisi ayrı değişirse bu testler yakalar.
const test = require("node:test"),
  assert = require("node:assert/strict");
const { appYukle, sunucuYukle } = require("./yardimci");
const { V, Pz } = sunucuYukle();
const { T } = appYukle();
const js = (x) => JSON.parse(JSON.stringify(x === undefined ? null : x)); // farklı JS ortamlarından gelen nesneleri düz veriye çevirir

test("sunucudaki bölüm listesi tarayıcıdakiyle aynı sırada ve aynı ad/düzey/işaretlerle durur", () => {
  assert.equal(V.PROGRAMLAR.length, T.P.length);
  V.PROGRAMLAR.forEach((s, i) => {
    const c = T.P[i];
    assert.equal(s.n, c.n, "ad " + i);
    assert.equal(s.l, c.l, "düzey " + c.n);
    assert.equal(s.id, c.id, "kimlik " + c.n);
    assert.equal(s.f || "", c.f || "", "işaret " + c.n);
  });
});

test("baraj kuralları: tarayıcı ve sunucu her bölüm, puan türü ve sıra için aynı sonucu verir", () => {
  const sirlar = [0, 1, 5000, 40000, 100000, 150000, 250000, 300000, 450000, 600000, 1200000],
    turler = ["", "SAY", "EA", "SÖZ", "DİL", "TYT"];
  T.P.forEach((p, i) => {
    for (const sr of sirlar)
      for (const pt of turler) assert.deepEqual(js(Pz.barajDurumu(V.PROGRAMLAR[i], sr, pt)), js(T.bl(p, sr, pt)), p.n + " " + sr + " " + pt);
  });
});

test("eleme grubu eşlemesi: her bölüm aynı gruba düşer", () => {
  T.P.forEach((p, i) => assert.equal(Pz.elemeGrubu(V.PROGRAMLAR[i])[0], T.egOf(p)[1], p.n));
});

test("alan eşlemesi: sunucunun alan kimlikleri tarayıcıdaki alan listesiyle aynı sırada (alan kuralı yalnız sunucuda durur)", () => {
  assert.deepEqual(js(V.ALAN_KIMLIKLERI), js(T.ALAN.map((a) => a[0])));
  T.P.forEach((p, i) => assert.ok(Pz.alanOf(V.PROGRAMLAR[i]).length >= 1, p.n));
});

test("ağırlık tabloları ile soru metni tabloları aynı boyutta (soru/seçenek sayıları uyuşur)", () => {
  const X = T.istemci; // tarayıcıdaki ham tablolar: yalnız soru ve seçenek metinleri
  assert.equal(V.IKILI_AGIRLIK.length, X.AB.length, "ikili sorular");
  X.AB.forEach((q, i) => {
    assert.equal(q.length, 3, "ikili soru metni: [soru, A, B] " + i);
    assert.equal(typeof q[1], "string");
    assert.equal(typeof q[2], "string");
    assert.equal(V.IKILI_AGIRLIK[i].length, 2, "ikili soru iki taraflı " + i);
  });
  assert.equal(V.SECIM_AGIRLIK.length, X.CH.length, "seçim sayısı");
  assert.equal(V.KACIN_AGIRLIK.length, X.AV.length, "kaçınılanlar");
  assert.equal(V.SECIM_GRUPLARI.length, X.CHG.length, "seçim grupları");
  X.CHG.forEach(([ad, o], i) => assert.equal(V.SECIM_GRUPLARI[i][1].length, o.length, "seçim grubu boyutu " + ad));
  assert.equal(V.INCE_AGIRLIK.length, X.FQ.length, "ince sorular");
  X.FQ.forEach((q, i) => assert.equal(V.INCE_AGIRLIK[i].length, q[1].length, "ince soru seçenek sayısı " + i));
  assert.equal(V.SENARYO_AGIRLIK.length, X.SQ.length, "senaryo soruları");
  X.SQ.forEach((q, i) => assert.equal(V.SENARYO_AGIRLIK[i].length, q[1].length, "senaryo soru seçenek sayısı " + i));
  assert.equal(V.BAGLAM.length, X.CQ.length, "bağlam soruları");
  X.CQ.forEach((q, i) => {
    assert.equal(V.BAGLAM[i][0], q[0], "bağlam kimliği " + i);
    assert.equal(V.BAGLAM[i][2].length, q[2].length, "bağlam seçenek sayısı " + i);
  });
  assert.equal(V.DETAY_AGIRLIK.length, X.DQ.length, "detay soru grupları");
  X.DQ.forEach((g, i) => {
    const w = V.DETAY_AGIRLIK[i];
    if (g.m) assert.equal(w.o.length, g.o.length, "detay çoklu seçenek " + i);
    else if (g.e) assert.ok(w.e, "detay 'e' grubu " + i);
    else {
      assert.equal(w.r.length, g.r.length, "detay satır " + i);
      assert.equal(w.W.length, g.L.length, "detay ağırlık " + i);
    }
  });
});

test("Türkçe küçük harf dönüşümü: sunucunun kendi trKucuk'ü tarayıcıdakiyle aynı sonucu verir", () => {
  for (const s of ["IŞIK", "İSTANBUL", "ı", "I", "İ", "Öğretmen ÇOCUK", "ŞÜĞÖÇ", "Iİıi", "kimya MÜHENDİSLİĞİ"])
    assert.equal(Pz.trKucuk(s), s.toLocaleLowerCase("tr"), s);
});
