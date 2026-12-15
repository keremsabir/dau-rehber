// İzleme (cron) davranışı: worker.js içindeki monitor() ve ona bağlı bildirimler.
// Bu testler mevcut davranışı mesaj metnine kadar kilitler; fonksiyon parçalanırken hiçbir şeyin değişmediğini kanıtlar.
const test = require("node:test"),
  assert = require("node:assert/strict");
const { workerYukle } = require("./yardimci");
const P1 = "Bir lise öğrencisinin yazısından ilgi profilini çıkar. deneme";
const bas = (c, ip) => c.cagir({ step: 1, prompt: P1 }, { ip });
const ev = (c, ip, token, ad) => c.cagir({ ev: ad, token }, { ip });
const metin = (c) => c.giden.map((x) => JSON.parse(x.b).text);
const HER_SAAT = "0 * * * *";
const HAFTALIK = "0 6 * * 1";
// n kişi değerlendirme başlatır (her biri ayrı IP)
const baslat = async (c, n, onek) => {
  for (let i = 0; i < n; i++) await bas(c, onek + "." + Math.floor(i / 250) + "." + (i % 250));
};

test("izleme: haftalık özetin tam metni (sayılar, yüzdeler, hata dökümü, en çok önerilenler)", async () => {
  const c = await workerYukle();
  const t1 = (await bas(c, "22.2.2.1")).j.token,
    t2 = (await bas(c, "22.2.2.2")).j.token;
  for (const ad of ["qa", "qa", "fin", "res", "low", "fy", "fp", "fn", "ern", "ert", "erx", "up"]) await ev(c, "22.2.2.1", t1, ad);
  await c.cagir({ rec: ["Tıp", "Hukuk", "Tıp"], token: t2 }, { ip: "22.2.2.2" });
  await c.zamanlanmis(HAFTALIK);
  assert.deepEqual(metin(c), [
    "📊 Bölüm Rehberi, son 7 gün\nDeğerlendirme: 2 (günlük sınır 400)\nSorulara geldi: 2 (100%)\nSonucu istedi: 1 (50%)\nSonuç gördü: 1 (50%)\nBilgi azdı: 1\nGeri bildirim: 👍1 🤔1 👎1\nHata: 4 (ağ 1, zaman aşımı 1, diğer 1, DeepSeek 1)\nEn çok önerilen:\n1) Tıp (2)\n2) Hukuk (1)",
  ]);
  c.geri();
});

test("izleme: hiç veri olmayan haftada özet yine gelir (yüzdeler '-', 'kayıt yok')", async () => {
  const c = await workerYukle();
  await c.zamanlanmis(HAFTALIK);
  assert.deepEqual(metin(c), [
    "📊 Bölüm Rehberi, son 7 gün\nDeğerlendirme: 0 (günlük sınır 400)\nSorulara geldi: 0 (-)\nSonucu istedi: 0 (-)\nSonuç gördü: 0 (-)\nBilgi azdı: 0\nGeri bildirim: 👍0 🤔0 👎0\nHata: 0 (ağ 0, zaman aşımı 0, diğer 0, DeepSeek 0)\nEn çok önerilen:\nkayıt yok",
  ]);
  c.geri();
});

test("izleme: haftalık çalışmada yalnızca özet gelir; kota, hata ve site kontrolleri çalışmaz", async () => {
  const c = await workerYukle();
  c.site("hata");
  await c.zamanlanmis(HAFTALIK);
  assert.equal(c.giden.length, 1);
  assert.match(metin(c)[0], /^📊 Bölüm Rehberi, son 7 gün/);
  assert.ok(!metin(c)[0].includes("Site açılmıyor"));
  c.geri();
});

test("izleme: saatlik çalışmada özet gelmez", async () => {
  const c = await workerYukle();
  await bas(c, "24.4.4.4");
  await c.zamanlanmis(HER_SAAT);
  assert.equal(c.giden.length, 0);
  c.geri();
});

test("izleme: günlük sınırın %80'inin altında uyarı yok; %80'de ve %100'de tam metinler", async () => {
  const c = await workerYukle();
  await baslat(c, 319, "20.0");
  await c.zamanlanmis(HER_SAAT);
  assert.equal(c.giden.length, 0, "319/400 henüz uyarı vermez");
  await baslat(c, 1, "20.9");
  await c.zamanlanmis(HER_SAAT);
  assert.deepEqual(metin(c), ["⚠️ Günlük sınıra yaklaşıldı: 320/400 (%80)."]);
  await baslat(c, 80, "20.8");
  await c.zamanlanmis(HER_SAAT);
  assert.deepEqual(metin(c), [
    "⚠️ Günlük sınıra yaklaşıldı: 320/400 (%80).",
    "🚫 Günlük sınıra ulaşıldı (400/400). Yeni değerlendirme yapılamıyor. Sınırı artırmak için worker.js içindeki DAILY_MAX değerini değiştirip yeniden yayınla.",
  ]);
  await c.zamanlanmis(HER_SAAT);
  assert.equal(c.giden.length, 2, "dolu sınır uyarısı da tekrarlanmaz");
  c.geri();
});

test("izleme: hata oranı uyarısının tam metni; tekrar eden çalışmada ikinci uyarı gelmez", async () => {
  const c = await workerYukle();
  const t = (await bas(c, "23.3.3.0")).j.token;
  for (let i = 1; i < 10; i++) await bas(c, "23.3.3." + i);
  for (const ad of ["ern", "ern", "ert", "erx", "up"]) await ev(c, "23.3.3.0", t, ad);
  await c.zamanlanmis(HER_SAAT);
  assert.deepEqual(metin(c), [
    "⚠️ Hata oranı yüksek bugün: 5 hata (10 değerlendirmeye karşı). Ağ 2, zaman aşımı 1, DeepSeek 1, diğer 1. DeepSeek anahtarını/bakiyesini ve Cloudflare günlüklerini kontrol et.",
  ]);
  await c.zamanlanmis(HER_SAAT);
  assert.equal(c.giden.length, 1, "aynı pencerede tekrar uyarı yok");
  c.geri();
});

test("izleme: hata sayısı yüksek olsa da oranı %30'un altındaysa uyarı vermez; 4 hata da vermez", async () => {
  const c = await workerYukle();
  const t = (await bas(c, "25.5.5.0")).j.token;
  for (let i = 1; i < 25; i++) await bas(c, "25.5.5." + i);
  for (const ad of ["ern", "ern", "ert", "erx"]) await ev(c, "25.5.5.0", t, ad);
  await c.zamanlanmis(HER_SAAT);
  assert.equal(c.giden.length, 0, "4 hata eşik altında");
  await ev(c, "25.5.5.0", t, "up");
  await c.zamanlanmis(HER_SAAT);
  assert.equal(c.giden.length, 0, "5 hata / 25 değerlendirme = %20 < %30");
  c.geri();
});

test("izleme: site uyarısı SITE_URL adresini söyler, aynı pencerede tekrarlanmaz, site düzelince susar", async () => {
  const c = await workerYukle();
  c.env.SITE_URL = "https://ozel.pages.dev/";
  c.site("hata");
  await c.zamanlanmis(HER_SAAT);
  assert.deepEqual(metin(c), ["🔴 Site açılmıyor ya da beklenen içerik yok: https://ozel.pages.dev/"]);
  await c.zamanlanmis(HER_SAAT);
  assert.equal(c.giden.length, 1, "aynı pencerede tekrar uyarı yok");
  c.site("ok");
  await c.zamanlanmis(HER_SAAT);
  assert.equal(c.giden.length, 1, "site açıkken yeni uyarı yok");
  c.geri();
});

test("izleme: site açılsa da sayfada 'Bölüm Rehberi' yoksa uyarı verir; varsayılan adres kullanılır", async () => {
  const c = await workerYukle();
  const sar = globalThis.fetch,
    istenen = [];
  globalThis.fetch = async (u, o) => (String(u).includes("pages.dev") ? (istenen.push(String(u)), new Response("<html>başka bir sayfa</html>")) : sar(u, o));
  await c.zamanlanmis(HER_SAAT);
  assert.deepEqual(istenen, ["https://dau-rehber.pages.dev/"]);
  assert.deepEqual(metin(c), ["🔴 Site açılmıyor ya da beklenen içerik yok: https://dau-rehber.pages.dev/"]);
  c.geri();
});

test("izleme: sayaç (LIM) tanımlı değilse hiçbir şey göndermez, hata vermez ve günlüğe hata yazmaz", async () => {
  const c = await workerYukle();
  delete c.env.LIM;
  c.site("hata");
  const kayit = [],
    eski = console.error;
  console.error = (...a) => kayit.push(a.join(" "));
  try {
    await c.zamanlanmis(HER_SAAT);
    await c.zamanlanmis(HAFTALIK);
  } finally {
    console.error = eski;
  }
  assert.equal(c.giden.length, 0);
  assert.deepEqual(kayit, [], "sessizce çıkmalı, hata günlüğü yazmamalı");
  c.geri();
});

test("izleme: izleme sırasında hata çıkarsa zamanlayıcı çökmez, 'monitor_error' günlüğe yazılır", async () => {
  const c = await workerYukle();
  c.env.LIM = {
    idFromName: () => "main",
    get: () => {
      throw new Error("sayaç bozuk");
    },
  };
  const kayit = [],
    eski = console.error;
  console.error = (...a) => kayit.push(a.join(" "));
  try {
    await c.zamanlanmis(HER_SAAT);
  } finally {
    console.error = eski;
  }
  assert.ok(
    kayit.some((s) => s.startsWith("monitor_error") && s.includes("sayaç bozuk")),
    "hata günlüğe yazılmalı"
  );
  assert.equal(c.giden.length, 0);
  c.geri();
});

test("izleme: hata oranı sınırı tam %30: 5 hata / 16 değerlendirme uyarır, 5 hata / 17 değerlendirme uyarmaz", async () => {
  const sinir = async (kisi) => {
    const c = await workerYukle();
    const t = (await bas(c, "26.6.6.0")).j.token;
    for (let i = 1; i < kisi; i++) await bas(c, "26.6.6." + i);
    for (const ad of ["ern", "ern", "ert", "erx", "up"]) await ev(c, "26.6.6.0", t, ad);
    await c.zamanlanmis(HER_SAAT);
    const sayi = c.giden.length;
    c.geri();
    return sayi;
  };
  assert.equal(await sinir(16), 1, "5/16 = %31");
  assert.equal(await sinir(17), 0, "5/17 = %29");
});

test("izleme: tekrar uyarı süreleri: kota aynı gün susar, hata ve site 6 saatlik pencerede yeniden uyarır", async () => {
  const eski = Date.now,
    T0 = Date.UTC(2026, 11, 15, 1, 0, 0); // 01:00 UTC: gün ve ilk 6 saatlik pencere içinde
  const saat = (s) => (Date.now = () => T0 + s * 3600e3);
  try {
    saat(0);
    const c = await workerYukle();
    const t = (await bas(c, "27.7.7.0")).j.token;
    await baslat(c, 319, "27.8"); // toplam 320: %80
    for (let i = 0; i < 100; i++) await ev(c, "27.7.7.0", t, "ern"); // 100 hata / 320 değerlendirme = %31
    c.site("hata");
    await c.zamanlanmis(HER_SAAT);
    assert.equal(c.giden.length, 3, "ilk çalışmada kota, hata ve site uyarısı");
    saat(2);
    await c.zamanlanmis(HER_SAAT);
    assert.equal(c.giden.length, 3, "2 saat sonra (aynı pencere) hiçbiri tekrarlanmaz");
    saat(7);
    await c.zamanlanmis(HER_SAAT);
    const m = metin(c).slice(3);
    assert.equal(m.length, 2, "7 saat sonra yalnız hata ve site yeniden uyarır; kota aynı gün sustu");
    assert.ok(m.some((x) => x.startsWith("⚠️ Hata oranı yüksek")));
    assert.ok(m.some((x) => x.startsWith("🔴 Site açılmıyor")));
    c.geri();
  } finally {
    Date.now = eski;
  }
});

test("izleme: sayfada yalnızca 'Rehber' geçiyorsa site kontrolü uyarır ('Bölüm Rehberi' ifadesi şart)", async () => {
  const c = await workerYukle();
  const sar = globalThis.fetch;
  globalThis.fetch = async (u, o) => (String(u).includes("pages.dev") ? new Response("<html>Rehber</html>") : sar(u, o));
  await c.zamanlanmis(HER_SAAT);
  assert.equal(c.giden.length, 1);
  c.geri();
});

test("izleme: günlük sınır dolu uyarısı aynı gün 7 saat sonra da tekrarlanmaz", async () => {
  const eski = Date.now,
    T0 = Date.UTC(2026, 11, 15, 1, 0, 0);
  try {
    Date.now = () => T0;
    const c = await workerYukle();
    await baslat(c, 400, "28.0");
    await c.zamanlanmis(HER_SAAT);
    assert.equal(c.giden.length, 1);
    assert.match(metin(c)[0], /^🚫 Günlük sınıra ulaşıldı \(400\/400\)/);
    Date.now = () => T0 + 7 * 3600e3;
    await c.zamanlanmis(HER_SAAT);
    assert.equal(c.giden.length, 1, "aynı gün tekrar uyarı yok");
    c.geri();
  } finally {
    Date.now = eski;
  }
});
