#!/usr/bin/env node
// Yerleştirme verisi güncelleme aracı.
//   npm run veri        → veri/*.csv dosyalarını KONTROL eder, eski veriyle farkı gösterir (hiçbir şey yazmaz)
//   npm run veri-yaz    → kontrol temizse src/veri/veri.js'i üretir; eskisini veri/arsiv/ klasörüne yedekler
// Yayınlamaz: yazdıktan sonra npm run deneme ile dene, sonra yayinla.
const fs = require("fs"),
  path = require("path");
const { coz, uret, eskiOku, fark } = require("./veri-lib");
const KOK = path.join(__dirname, ".."),
  VERI = path.join(KOK, "veri"),
  HEDEF = path.join(KOK, "src", "veri", "veri.js");
const oku = (f) => fs.readFileSync(path.join(VERI, f), "utf8");
const yaz = process.argv.includes("--yaz");

let girdi;
try {
  girdi = { yerlestirme: oku("yerlestirme.csv"), indirim: oku("indirim.csv"), surum: oku("surum.csv") };
} catch (e) {
  console.error("❌ veri/ klasöründeki dosyalar okunamadı: " + e.message);
  process.exit(1);
}
let adlar = null;
try {
  adlar = require("../tests/yardimci")
    .appYukle()
    .T.P.map((p) => p.n);
} catch {}
const r = coz(girdi, adlar);
const eski = fs.existsSync(HEDEF) ? eskiOku(fs.readFileSync(HEDEF, "utf8")) : { puan: [], inf: [], surum: null };
const yeni = uret(r);
console.log(`Yerleştirme: ${r.puan.length} satır · İndirim: ${r.inf.length} satır · Sürüm: ${r.surum.ad} (${r.surum.tarih})`);
if (r.uyari.length) (console.log("\n⚠ UYARILAR (yazmayı engellemez, ama bak):"), r.uyari.forEach((x) => console.log("  - " + x)));
if (r.hata.length) {
  console.log("\n❌ HATALAR (düzeltilmeden yazılamaz):");
  r.hata.forEach((x) => console.log("  - " + x));
  process.exit(1);
}
const f = fark(eski, r);
console.log("\nESKİ VERİYE GÖRE DEĞİŞİKLİKLER (" + f.length + "):");
console.log(f.length ? f.map((x) => "  " + x).join("\n") : "  (değişiklik yok)");
if (eski.surum && JSON.stringify(eski.surum) === JSON.stringify(r.surum) && f.length)
  console.log("\n⚠ Veri değişti ama surum.csv'deki tarih/ad aynı kaldı; güncelleme tarihini de değiştirmeyi unutma.");
const ayni = fs.existsSync(HEDEF) && fs.readFileSync(HEDEF, "utf8") === yeni;
if (!yaz) {
  console.log(ayni ? "\n✅ Her şey temiz; src/veri/veri.js zaten güncel." : "\n✅ Kontrol temiz. Yazmak için: npm run veri-yaz");
  process.exit(0);
}
if (ayni) (console.log("\n✅ src/veri/veri.js zaten güncel, bir şey yazılmadı."), process.exit(0));
if (fs.existsSync(HEDEF)) {
  const d = new Date(),
    z = (n) => String(n).padStart(2, "0");
  const ad = `veri-${d.getFullYear()}${z(d.getMonth() + 1)}${z(d.getDate())}-${z(d.getHours())}${z(d.getMinutes())}${z(d.getSeconds())}.js`;
  fs.mkdirSync(path.join(VERI, "arsiv"), { recursive: true });
  fs.copyFileSync(HEDEF, path.join(VERI, "arsiv", ad));
  console.log("\n📦 Eski veri yedeklendi: veri/arsiv/" + ad);
}
fs.writeFileSync(HEDEF, yeni);
console.log("✅ src/veri/veri.js yazıldı. Sıradaki adımlar: npm test → npm run deneme → (iyiyse) npm run yayinla");
