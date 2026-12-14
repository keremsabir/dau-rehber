#!/usr/bin/env node
// Siteyi derler: src/ altındaki ES modüllerini esbuild ile site/ içine paketler.
//   npm run derle              → küçültülmüş üretim paketi (site/uygulama.js + site/sozluk-en.js)
//   npm run derle -- --okunur  → küçültmeden, hata ayıklaması kolay paket
// Çıktılar (site/uygulama.js, site/sozluk-en.js, site/parca-*.js) üretilir, elle düzenlenmez ve git'e girmez.
const fs = require("fs"),
  path = require("path");
const KOK = path.join(__dirname, "..");

function esbuildYukle() {
  try {
    return require("esbuild");
  } catch {
    console.error("esbuild kurulu değil. Bir kez şunu çalıştır:  npm install");
    process.exit(1);
  }
}

// outdir: çıktı klasörü. Giriş noktası src/ana.js; İngilizce sözlük ayrı dosya olarak tembel yüklenir.
function derle({ outdir = path.join(KOK, "site"), kucult = true } = {}) {
  const esbuild = esbuildYukle();
  fs.mkdirSync(outdir, { recursive: true });
  for (const f of fs.readdirSync(outdir)) if (/^(uygulama|sozluk-en|parca-.*)\.js(\.map)?$/.test(f)) fs.rmSync(path.join(outdir, f));
  return esbuild.buildSync({
    entryPoints: { uygulama: path.join(KOK, "src", "ana.js"), "sozluk-en": path.join(KOK, "src", "dil", "sozluk-en.js") },
    outdir,
    bundle: true,
    splitting: true,
    format: "esm",
    target: ["es2020"],
    minify: kucult,
    legalComments: "none",
    chunkNames: "parca-[hash]",
    logLevel: "warning",
  });
}

module.exports = { derle, KOK };

if (require.main === module) {
  const okunur = process.argv.includes("--okunur");
  const t = Date.now();
  derle({ kucult: !okunur });
  const boyut = (f) => (fs.statSync(path.join(KOK, "site", f)).size / 1024).toFixed(0) + " KB";
  console.log(
    `Derlendi (${Date.now() - t} ms): site/uygulama.js ${boyut("uygulama.js")}, site/sozluk-en.js ${boyut("sozluk-en.js")}${okunur ? " [okunur]" : ""}`
  );
}
