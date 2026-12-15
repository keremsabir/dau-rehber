// Sızıntı testi: siteye giden paketin (npm run derle çıktısı) içinde gizli puanlama verisi OLMAMALI.
// Gizli veri: bölümlerin 14 boyutlu profilleri, olmazsa olmaz boyutlar (ZORUNLU_BOYUTLAR), yetenek şartları (SKREQ) ve cevap ağırlıkları.
// Arama, verinin kendisi üzerinden yapılır: sunucu/veri.js'teki her tablo aynı esbuild ayarlarıyla küçültülür, küçültülmüş metinden
// kısa pencereler alınır ve bunların siteye giden pakette bulunmaması şart koşulur (kaynakta nasıl yazıldığına ya da değişken adına bağlı değildir).
// Testin gerçekten çalıştığı, kasten sızdıran bir paketle (olumlu kontrol) kanıtlanır.
const test = require("node:test"),
  assert = require("node:assert/strict"),
  fs = require("fs"),
  os = require("os"),
  path = require("path");
const { KOK, sunucuYukle } = require("./yardimci");
const esbuild = require("esbuild");
const { V } = sunucuYukle();

// Karşılaştırma için: kaçış dizileri (\xFC, \u011F) gerçek harfe çevrilir, boşluklar atılır
const coz = (s) => String(s).replace(/\\u([0-9a-fA-F]{4})|\\x([0-9a-fA-F]{2})/g, (m, a, b) => String.fromCharCode(parseInt(a || b, 16)));
const sikistir = (s) => coz(s).replace(/\s+/g, "");
// Bir klasördeki bütün dosyaların birleşik metni
const klasorMetni = (d) =>
  fs
    .readdirSync(d)
    .filter((f) => fs.statSync(path.join(d, f)).isFile())
    .map((f) => fs.readFileSync(path.join(d, f), "utf8"))
    .join("\n");

// Siteye gidecek paket: üretim derlemesi (küçültülmüş) ve okunur derleme, temiz geçici klasörlere
function paketKur(kucult) {
  const dizin = fs.mkdtempSync(path.join(os.tmpdir(), "dau-sizinti-"));
  for (const f of ["index.html", "404.html", "_headers"])
    if (fs.existsSync(path.join(KOK, "site", f))) fs.copyFileSync(path.join(KOK, "site", f), path.join(dizin, f));
  require("../araclar/derle").derle({ outdir: dizin, kucult });
  return klasorMetni(dizin);
}
const URETIM = sikistir(paketKur(true)),
  OKUNUR = paketKur(false);

// Gizli tablolar: sunucu/veri.js'te en üst düzey tanımlar; her biri tek başına esbuild ile küçültülür (bölüm tablosunu ya da başka bir şeyi sürüklemez)
const VERI_KAYNAK = fs.readFileSync(path.join(KOK, "sunucu", "veri.js"), "utf8");
const TABLOLAR = {
  ZORUNLU_BOYUTLAR: "export const ZORUNLU_BOYUTLAR",
  SKREQ: "const SKREQ_S",
  IKILI_AGIRLIK: "export const IKILI_AGIRLIK",
  SECIM_AGIRLIK: "export const SECIM_AGIRLIK",
  KACIN_AGIRLIK: "export const KACIN_AGIRLIK",
  DETAY_AGIRLIK: "export const DETAY_AGIRLIK",
  INCE_AGIRLIK: "export const INCE_AGIRLIK",
  SENARYO_AGIRLIK: "export const SENARYO_AGIRLIK",
};
function tabloMetni(ad) {
  const bas = VERI_KAYNAK.indexOf("\n" + TABLOLAR[ad] + " =");
  assert.ok(bas >= 0, ad + " veri.js'te bulunamadı");
  const son = VERI_KAYNAK.slice(bas + 2).search(/\n(export )?const /);
  const ifade = VERI_KAYNAK.slice(bas + 1, son < 0 ? undefined : bas + 2 + son).replace(/^export /, "");
  const k = esbuild.transformSync(ifade, { minify: true, loader: "js" }).code;
  return sikistir(k.slice(k.indexOf("=") + 1));
}
// metinden 48 karakterlik pencereler (adım 24); tablonun hiçbir parçası pakette bulunmamalı
function pencereler(m, en = 48, adim = 24) {
  const l = [];
  for (let i = 0; i + en <= m.length; i += adim) l.push(m.slice(i, i + en));
  return l;
}
const bulunan = (paket, ad) => pencereler(tabloMetni(ad)).filter((p) => paket.includes(p));

test("sızıntı: üretim paketinde bölüm profil sayıları (14 haneli diziler) bulunmaz", () => {
  const sayilar = V.PROGRAMLAR.map((p) => p.v.map((x) => x ?? 4).join(""));
  assert.equal(sayilar.length, 92);
  const bulundu = V.PROGRAMLAR.filter(
    (p, i) => URETIM.includes(sayilar[i]) || URETIM.includes("[" + p.v.map((x) => x ?? 4).join(",") + "]") || URETIM.includes(sayilar[i].split("").join(","))
  );
  assert.deepEqual(
    bulundu.map((p) => p.n),
    [],
    "profil sayıları pakette"
  );
  // bölüm adları ve düzeyleri ise açık bilgidir: pakette bulunmalı (aramanın boşa çalışmadığının kanıtı)
  assert.ok(URETIM.includes("BilgisayarMühendisliği"), "bölüm adları pakette olmalı");
});

for (const ad of Object.keys(TABLOLAR)) {
  test("sızıntı: üretim paketinde " + ad + " verisi bulunmaz", () => {
    assert.ok(tabloMetni(ad).length > 40, ad + " tablosu beklenenden kısa; arama anlamsız");
    assert.deepEqual(bulunan(URETIM, ad), [], ad + " verisinin parçaları pakette");
  });
}

test("sızıntı: okunur (küçültülmemiş) pakette gizli tabloların adları ve sunucu kodu geçmez", () => {
  for (const ad of [
    ...Object.keys(TABLOLAR),
    "SKREQ_S",
    "ZORUNLU_BOYUTLAR",
    "ALAN_BONUS",
    "ALAN_KURAL",
    "CEKIRDEK_SORULU",
    "YETENEK_BOYUT_ESLESMESI",
    "BAGLAM",
    "ELEME_GRUP",
  ])
    assert.ok(!new RegExp("\\b" + ad + "\\b").test(OKUNUR), ad + " okunur pakette geçiyor");
  assert.ok(!/sunucu\/(veri|puanlama|motor|islemler|dogrula|adim)/.test(OKUNUR), "sunucu dosyası pakete girmiş");
  for (const fn of [
    "function coreState",
    "function corePen",
    "function skAdj",
    "function pickFine",
    "function ctxAdj",
    "function programlariPuanla",
    "function adaylariSec",
  ])
    assert.ok(!OKUNUR.includes(fn), fn + " tarayıcı paketinde olmamalı");
});

test("sızıntı: src/ klasörü sunucu/ klasöründen hiçbir şey içe aktarmaz", () => {
  const gez = (d) => fs.readdirSync(d).flatMap((f) => (fs.statSync(path.join(d, f)).isDirectory() ? gez(path.join(d, f)) : [path.join(d, f)]));
  const kotu = gez(path.join(KOK, "src")).filter((f) => /\.js$/.test(f) && /from\s+["'][^"']*sunucu\//.test(fs.readFileSync(f, "utf8")));
  assert.deepEqual(kotu, []);
});

test("sızıntı testinin kendisi çalışıyor: kasten sızdıran bir paket yakalanır (olumlu kontrol)", () => {
  // src/ana.js + sunucu/veri.js'i tarayıcı paketine kasten ekleyen bir giriş
  const kotuPaket = sikistir(
    esbuild.buildSync({
      stdin: {
        contents: `import "./src/ana.js"; import { ZORUNLU_BOYUTLAR, SKREQ, IKILI_AGIRLIK, PROGRAMLAR } from "./sunucu/veri.js"; globalThis.__s = [ZORUNLU_BOYUTLAR, SKREQ, IKILI_AGIRLIK, PROGRAMLAR];`,
        resolveDir: KOK,
      },
      bundle: true,
      minify: true,
      format: "iife",
      write: false,
      logLevel: "silent",
    }).outputFiles[0].text
  );
  for (const ad of ["ZORUNLU_BOYUTLAR", "SKREQ", "IKILI_AGIRLIK"]) assert.ok(bulunan(kotuPaket, ad).length > 0, ad + " kasten sızdırılınca yakalanmadı");
  const sayilar = V.PROGRAMLAR.map((p) => p.v.map((x) => x ?? 4).join(""));
  assert.ok(
    sayilar.some((s) => kotuPaket.includes(s)),
    "profil sayıları kasten sızdırılınca yakalanmadı"
  );
});
