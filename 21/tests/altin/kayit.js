// Altın kayıt komutu.
//   node tests/altin/kayit.js --yaz [--bas 0 --adet 200]   : kaydı üretir/günceller (yalnızca ESKİ, doğru bilinen kodla!)
//   node tests/altin/kayit.js --kontrol [--her 1]          : kayıtla karşılaştırır, farkları yazar (çıkış kodu 1 = fark var)
// --ayrinti klasör : her profilin ekran çıktısını ve yapay zekâ istemlerini ayrıca dosyaya yazar (fark ararken bakmak için)
const fs = require("fs"),
  path = require("path");
const { calistir } = require("./surucu");

const arg = (ad, varsayilan) => {
  const i = process.argv.indexOf("--" + ad);
  return i < 0 ? varsayilan : process.argv[i + 1] === undefined || process.argv[i + 1].startsWith("--") ? true : process.argv[i + 1];
};
const KAYIT = path.join(__dirname, "kayit.json");

async function main() {
  const tum = JSON.parse(fs.readFileSync(path.join(__dirname, "personalar.json"), "utf8"));
  const bas = +arg("bas", 0),
    adet = +arg("adet", tum.length),
    her = +arg("her", 1),
    ayrinti = arg("ayrinti", null);
  if (ayrinti) fs.mkdirSync(ayrinti, { recursive: true });
  const secili = tum.slice(bas, bas + adet).filter((_, i) => i % her == 0);
  const t0 = Date.now();
  const sonuc = await calistir(secili, {
    paralel: +arg("paralel", 2),
    ayrinti: ayrinti || null,
    ilerleme: (i, k) =>
      (i % 25 == 0 || k.hatalar.length) &&
      process.stderr.write(`${i + 1}/${secili.length} (${Math.round((Date.now() - t0) / 1000)} sn) hatalar: ${k.hatalar.length}\n`),
  });
  const mevcut = fs.existsSync(KAYIT) ? JSON.parse(fs.readFileSync(KAYIT, "utf8")) : {};
  if (arg("yaz", false)) {
    sonuc.forEach((k) => (mevcut[k.no] = k));
    fs.writeFileSync(KAYIT, JSON.stringify(mevcut, null, 1));
    const hatali = sonuc.filter((k) => k.hatalar.length);
    console.log(`kayıt yazıldı: ${sonuc.length} profil, hatalı: ${hatali.length}`);
    hatali.slice(0, 10).forEach((k) => console.log("  profil", k.no, k.hatalar.join(" | ")));
    return;
  }
  // kontrol
  let fark = 0;
  for (const k of sonuc) {
    const e = mevcut[k.no];
    if (!e) {
      console.log("profil", k.no, ": kayıtta yok");
      fark++;
      continue;
    }
    const a = JSON.stringify(e),
      b = JSON.stringify(k);
    if (a != b) {
      fark++;
      const keys = [...new Set([...Object.keys(e), ...Object.keys(k)])].filter((x) => JSON.stringify(e[x]) != JSON.stringify(k[x]));
      console.log("FARK profil", k.no, "alanlar:", keys.join(","));
    }
  }
  console.log(fark ? `${fark} profilde fark var` : `hepsi aynı (${sonuc.length} profil)`);
  process.exit(fark ? 1 : 0);
}
main().catch((e) => {
  console.error(e);
  process.exit(2);
});
