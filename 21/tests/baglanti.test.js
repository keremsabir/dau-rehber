// DAÜ program sayfası bağlantıları (src/bilgi/dau-sayfalari.js): her program için okulun kendi alan adında, doğru biçimde bir adres olmalı.
// Not: adreslerin hâlâ açıldığını bu test KONTROL ETMEZ (internet gerekir). Okul sitesini düzenlerse adres bozulabilir; sayfaları arada elle aç.
const test = require("node:test"),
  assert = require("node:assert/strict"),
  fs = require("fs"),
  path = require("path");
const { appYukle } = require("./yardimci");
const { T } = appYukle();
const { BAGLANTISIZ, DAU_SAYFALARI, DAU_TEMEL, dauSayfalari } = T.DAUS;
const anahtar = (p) => p.n + p.l;
const duz = (h) => h.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");

// veri/yerlestirme.csv: program -> dil/varyant listesi (boş varyant = tek sayfa)
function yerlestirmeVaryantlari() {
  const t = fs.readFileSync(path.join(__dirname, "..", "veri", "yerlestirme.csv"), "utf8").replace(/^\uFEFF/, "");
  const m = {};
  t.split(/\r?\n/)
    .slice(1)
    .filter(Boolean)
    .forEach((satir) => {
      const [n, l, , d] = satir.split(";");
      (m[n + l] = m[n + l] || new Set()).add(d || "");
    });
  return m;
}

test("her program için DAÜ sayfası vardır (ya da bilerek bağlantısızdır)", () => {
  const eksik = T.P.filter((p) => !DAU_SAYFALARI[anahtar(p)] && !BAGLANTISIZ.includes(anahtar(p))).map(anahtar);
  assert.equal(eksik.length, 0, "DAÜ sayfası eklenmemiş program(lar): " + eksik.join(", "));
});

test("bağlantısız listesindeki programlar gerçekten var ve gerçekten bağlantısız", () => {
  BAGLANTISIZ.forEach((k) => {
    assert.ok(
      T.P.some((p) => anahtar(p) == k),
      "listede olmayan program: " + k
    );
    assert.ok(!DAU_SAYFALARI[k], "hem bağlantısız hem bağlantılı: " + k);
  });
});

test("bağlantı tablosunda listede olmayan (yazım hatalı) program adı yok", () => {
  const var_ = new Set(T.P.map(anahtar));
  const yok = Object.keys(DAU_SAYFALARI).filter((k) => !var_.has(k));
  assert.equal(yok.length, 0, "tabloda olup programlarda olmayan: " + yok.join(", "));
});

test("her adres okulun kendi alan adında, https ve beklenen biçimde", () => {
  Object.entries(DAU_SAYFALARI).forEach(([k, liste]) =>
    liste.forEach((s) => {
      assert.match(s.yol, /^[a-z0-9-]+(\/c)?\/\d+$/, "yol biçimi bozuk: " + k + " -> " + s.yol);
      const u = new URL(DAU_TEMEL + s.yol);
      assert.equal(u.protocol, "https:");
      assert.equal(u.hostname, "www.emu.edu.tr");
      assert.ok(u.pathname.startsWith("/tr/programlar/"));
      assert.equal(u.search + u.hash, "");
    })
  );
});

test("aynı sayfa numarası iki farklı programa verilmemiş (kopyala-yapıştır hatası)", () => {
  const goren = new Map();
  Object.entries(DAU_SAYFALARI).forEach(([k, liste]) =>
    liste.forEach((s) => {
      const no = s.yol.split("/").pop();
      assert.ok(!goren.has(no) || goren.get(no) == k, "sayfa " + no + " hem " + goren.get(no) + " hem " + k + " için yazılmış");
      goren.set(no, k);
    })
  );
});

test("dil/varyant: tablodaki sayfalar, yerlestirme.csv'deki varyantlarla aynı", () => {
  const v = yerlestirmeVaryantlari();
  Object.entries(DAU_SAYFALARI).forEach(([k, liste]) => {
    const beklenen = v[k] ? [...v[k]].sort() : [""]; // satırı olmayan program tek sayfa sayılır
    assert.deepEqual(Array.from(liste, (s) => s.d).sort(), beklenen, "varyantlar uyuşmuyor: " + k);
  });
});

test("bilgi kutusu: iki dilli programda iki bağlantı, tek sayfalı programda tek bağlantı", () => {
  const iki = duz(T.infoBox({ n: "Bilgisayar Mühendisliği", l: "L" }));
  assert.match(iki, /DAÜ'nün resmi program sayfası/);
  assert.match(iki, /Türkçe programı/);
  assert.match(iki, /İngilizce programı/);
  const h = T.infoBox({ n: "Bilgisayar Mühendisliği", l: "L" });
  assert.equal((h.match(/<a href="https:\/\/www\.emu\.edu\.tr\/tr\/programlar\//g) || []).length, 2);
  assert.match(h, /href="https:\/\/www\.emu\.edu\.tr\/tr\/programlar\/bilgisayar-muhendisligi-lisans-programi\/907"/);
  const tek = T.infoBox({ n: "Yazılım Mühendisliği", l: "L" });
  assert.equal((tek.match(/<a href=/g) || []).length, 1);
  assert.match(duz(tek), /Program sayfasını aç/);
});

test("bilgi kutusu bağlantısı güvenli açılır: yeni sekme, noopener noreferrer", () => {
  T.P.filter((p) => DAU_SAYFALARI[anahtar(p)]).forEach((p) => {
    const h = T.infoBox({ n: p.n, l: p.l });
    const a = h.match(/<a [^>]*>/g) || [];
    assert.equal(a.length, DAU_SAYFALARI[anahtar(p)].length, "bağlantı sayısı: " + p.n);
    a.forEach((e) => {
      assert.match(e, /target="_blank"/, p.n);
      assert.match(e, /rel="noopener noreferrer"/, p.n);
    });
  });
});

test("bağlantısız program ve bilinmeyen program için bağlantı yazılmaz, kutu bozulmaz", () => {
  assert.equal(dauSayfalari({ n: "Olmayan Bölüm", l: "L" }).length, 0);
  BAGLANTISIZ.forEach((k) => {
    const q = { n: k.slice(0, -2), l: k.slice(-1) };
    assert.ok(!/<a href=/.test(T.infoBox(q)), "bağlantı olmamalı: " + k);
  });
});
