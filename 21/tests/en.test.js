// İngilizce dil desteği: çeviri sözlüğü ve kalıpları (tarayıcısız) + gerçek tarayıcıda dil düğmesi (Playwright varsa)
const test = require("node:test"),
  assert = require("node:assert/strict"),
  vm = require("vm"),
  fs = require("fs"),
  path = require("path"),
  http = require("http");
const { appYukle, siteHazirla, dilPaketi } = require("./yardimci");
function dilYukle(lang) {
  const ctx = vm.createContext({ localStorage: { getItem: () => lang, setItem() {} }, location: { search: "" }, console });
  vm.runInContext(dilPaketi(), ctx);
  return ctx.__D;
}
test("TR modunda metin değişmez", () => {
  const d = dilYukle("tr");
  assert.equal(d.LANG, "tr");
  assert.equal(d.trEn("Sonucu göster"), "Sonucu göster");
});
test("EN: sabit metin, boşluk korunumu, bilinmeyen metin aynen kalır", () => {
  const d = dilYukle("en");
  assert.equal(d.trEn("Sonucu göster"), "Show the result");
  assert.equal(d.trEn("  Sonucu   göster\n"), "  Show the result\n");
  assert.equal(d.trEn("Bu cümle sözlükte yok."), "Bu cümle sözlükte yok.");
  assert.equal(d.trEn(""), "");
});
test("EN: kalıplar (yüzde, soru sayacı, bölüm listesi, zorlanma cümleleri)", () => {
  const d = dilYukle("en");
  assert.equal(d.trEn("Çok uyumlu · %90"), "Strong fit · 90%");
  assert.equal(d.trEn("Kısmen uyumlu · %50"), "Partial fit · 50%");
  assert.equal(d.trEn("Soru 3 / 6"), "Question 3 / 6");
  assert.equal(d.trEn("Tıp (ön lisans) benzeri"), "similar to Medicine (associate)");
  assert.equal(d.trEn("Bölümde öne çıkanlar: Okuma-yazma-dil, Detaycılık-hassasiyet"), "Program highlights: Reading-writing-language, Detail-orientation");
  assert.equal(d.trEn("kod yazma sabrı yeteneğinde zorlanacağını söyledin."), "You said you would struggle with patience for writing code.");
  assert.equal(
    d.trEn("senin profilinle neredeyse aynı uyumda (%93 ve %91). Bu yüzden sıralamayı kesin sayma."),
    "These two fit your profile almost equally (93% and 91%). So don't treat the order as definitive."
  );
  assert.equal(d.trEn("3 yıllık · Sayısal puan türü"), "3-year · Quantitative score type");
  assert.match(d.trEn("(Tıp: yüksek, Fizik: düşük) ve"), /^\(Medicine: high, Physics: low\) and$/);
});
test("EN: tüm bölüm, boyut ve beceri adlarının çevirisi var; çeviri boş değil", () => {
  const { T } = appYukle(),
    d = dilYukle("en");
  T.P.forEach((p) => assert.ok(d.EN_P[p.n], "bölüm adı çevrilmemiş: " + p.n));
  T.D.forEach((x) => assert.ok(d.EN_D[x], "boyut çevrilmemiş: " + x));
  T.SK.forEach((x) => assert.ok(d.EN_SK[Array.isArray(x) ? x[0] : x], "beceri çevrilmemiş: " + x));
  assert.ok(Object.keys(d.EN_S).length > 900);
  Object.entries(d.EN_S).forEach(([k, v]) => assert.ok(v && v.trim(), "boş çeviri: " + k));
});
test("EN: yönerge ve AI denetimi İngilizce kurallarla çalışır", () => {
  const src = fs.readFileSync(path.join(__dirname, "..", "src", "ag", "api.js"), "utf8");
  assert.match(src, /LANG_NOT/);
  assert.match(src, /prompt: p \+ LANG_NOT/);
});
let pw = null;
try {
  pw = require("playwright");
} catch {
  // Playwright kurulu değil: tarayıcı testi atlanır (DUMAN_ZORUNLU=1 ise hata verir)
}
if (!pw && process.env.DUMAN_ZORUNLU) throw new Error("Playwright kurulu değil ama DUMAN_ZORUNLU=1: tarayıcı testleri atlanamaz.");
test("EN: dil düğmesi sayfayı İngilizceye çevirir, geri TR'ye döner", { skip: !pw }, async () => {
  const SITE = siteHazirla();
  const MIME = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8" };
  const srv = http
    .createServer((q, r) => {
      const f = path.join(SITE, q.url == "/" ? "index.html" : q.url.split("?")[0]);
      if (!fs.existsSync(f)) return (r.writeHead(404), r.end());
      r.writeHead(200, { "content-type": MIME[path.extname(f)] || "text/plain" });
      r.end(fs.readFileSync(f));
    })
    .listen(0);
  const b = await pw.chromium.launch();
  try {
    const pg = await (await b.newContext()).newPage(),
      errs = [];
    pg.on("pageerror", (e) => errs.push(e.message));
    await pg.addInitScript(() => {
      try {
        localStorage.setItem("dr_kvkk", "2");
      } catch {}
    });
    await pg.goto("http://localhost:" + srv.address().port + "/");
    assert.equal(await pg.textContent("h1"), "Sana Uygun Bölümü Bul");
    assert.equal(await pg.textContent("#lang"), "EN");
    await pg.click("#lang");
    await pg.waitForLoadState();
    await pg.waitForFunction(() => document.querySelector("h1").textContent == "Find the Program That Suits You"); // sözlük tembel yüklenir
    assert.equal(await pg.textContent("h1"), "Find the Program That Suits You");
    assert.equal(await pg.textContent("#lang"), "TR");
    assert.equal(await pg.getAttribute("html", "lang"), "en");
    const kalan = await pg.evaluate(() => {
      const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT),
        o = [];
      let n;
      while ((n = w.nextNode())) if (/[çğıöşüÇĞİÖŞÜ]/.test(n.nodeValue) && !/^(SCRIPT|STYLE)$/.test(n.parentNode.nodeName)) o.push(n.nodeValue.trim());
      return o;
    });
    assert.deepEqual(
      JSON.parse(JSON.stringify(kalan)).filter((x) => x && x != "MİAK" && !x.startsWith("© 2026 Muhammet Kerem Sabır.")), // özel adlar Türkçe harf içerir
      [],
      "ana sayfada Türkçe metin kalmış"
    );
    await pg.click("#lang");
    await pg.waitForLoadState();
    await pg.waitForTimeout(300);
    assert.equal(await pg.textContent("h1"), "Sana Uygun Bölümü Bul");
    assert.deepEqual(errs, []);
  } finally {
    await b.close();
    srv.close();
  }
});
test("EN: puana girmeyen soruların notu ve İngilizce 'İstemem' notu çevrili", () => {
  const { T } = appYukle(),
    d = dilYukle("en");
  const ing = T.DQ.find((g) => g.e);
  assert.notEqual(d.trEn(ing.h), ing.h, "soru notu çevrilmemiş");
  const dugumler = T.ingilizceNotu(2)
    .split(/<[^>]+>/)
    .map((x) => x.trim())
    .filter(Boolean);
  assert.ok(dugumler.length >= 2);
  dugumler.forEach((x) => assert.notEqual(d.trEn(x), x, "çevrilmemiş: " + x.slice(0, 50)));
  const flat =
    'Bu yüzden birçok bölüm sana uyuyor ve sıralama ayırt edici değil. Önceliğini belirlemek için "Hangi alanlar ilgini çekiyor?" sorusuna dikkatle cevap ver, sonra sonucu yenile.';
  assert.notEqual(d.trEn(flat), flat);
});
