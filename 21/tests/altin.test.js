// Altın kayıt testi: seçili örnek öğrenci profillerinin ekranda gördüğü sonuç, sorulan ek sorular ve sıralama, eski (doğru bilinen) kodla alınmış kayıtla birebir aynı mı?
// Hızlı sürüm: her 10. profil (20 profil). Tamamı için:  npm run altin   (200 profil, yaklaşık 1 dk)
// Kayıt yalnızca bilerek davranış değiştirildiğinde ve öğrenci onayıyla güncellenir:  npm run altin-yaz
const test = require("node:test"),
  assert = require("node:assert/strict"),
  fs = require("fs"),
  path = require("path");
let pw = null;
try {
  pw = require("playwright");
} catch {
  // Playwright kurulu değil: test atlanır (duman.test.js ile aynı kural)
}
if (!pw && process.env.DUMAN_ZORUNLU) throw new Error("Playwright kurulu değil ama DUMAN_ZORUNLU=1: altın kayıt testi atlanamaz.");

test("altın kayıt: örnek profillerin sonuçları kayıtla birebir aynı", { skip: !pw && "playwright kurulu değil", timeout: 300000 }, async () => {
  const { calistir } = require("./altin/surucu");
  const kayit = JSON.parse(fs.readFileSync(path.join(__dirname, "altin", "kayit.json"), "utf8")),
    tum = JSON.parse(fs.readFileSync(path.join(__dirname, "altin", "personalar.json"), "utf8")),
    secili = tum.filter((_, i) => i % 10 == 0),
    sonuc = await calistir(secili, { paralel: 2 }),
    farkli = sonuc.filter((k) => JSON.stringify(k) != JSON.stringify(kayit[k.no])).map((k) => k.no);
  assert.equal(sonuc.length, secili.length);
  assert.deepEqual(farkli, [], "bu profillerin sonucu eski kayıttan farklı: " + farkli.join(", "));
});
