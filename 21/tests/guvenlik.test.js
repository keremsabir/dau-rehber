// Güvenlik başlıkları: sayfanın iki CSP kopyası (site/_headers ve index.html içindeki meta) birbiriyle tutarlı olmalı
// ve robot denetimi (Cloudflare Turnstile) için gereken izinleri içermeli.
const test = require("node:test"),
  assert = require("node:assert/strict"),
  fs = require("fs"),
  path = require("path");
const KOK = path.join(__dirname, "..");

function cspAyir(metin) {
  const m = {};
  for (const parca of metin.split(";")) {
    const t = parca.trim();
    if (!t) continue;
    const [ad, ...deger] = t.split(/\s+/);
    m[ad] = deger.join(" ");
  }
  return m;
}
const basliklar = fs.readFileSync(path.join(KOK, "site/_headers"), "utf8").match(/Content-Security-Policy:\s*(.+)/)[1],
  meta = fs.readFileSync(path.join(KOK, "site/index.html"), "utf8").match(/http-equiv="Content-Security-Policy" content="([^"]+)"/)[1];
const H = cspAyir(basliklar),
  M = cspAyir(meta);

test("CSP: meta kopyasındaki her kural _headers ile aynı (meta yalnızca frame-ancestors içermez)", () => {
  for (const [ad, deger] of Object.entries(M)) assert.equal(H[ad], deger, "meta ile _headers ayrışmış: " + ad);
  for (const ad of Object.keys(H)) if (ad != "frame-ancestors") assert.ok(ad in M, "_headers'ta olup meta'da olmayan kural: " + ad);
});

test("CSP: Turnstile yalnızca kendi betik ve çerçeve adresine izinli; başka genişleme yok", () => {
  for (const K of [H, M]) {
    assert.equal(K["script-src"], "'self' https://challenges.cloudflare.com");
    assert.equal(K["frame-src"], "https://challenges.cloudflare.com");
    assert.equal(K["default-src"], "'none'");
    assert.ok(!/unsafe-eval|\*/.test(K["script-src"]), "script-src gevşetilmemeli");
  }
  assert.equal(H["frame-ancestors"], "'none'", "site başka sayfaya gömülemez");
});
