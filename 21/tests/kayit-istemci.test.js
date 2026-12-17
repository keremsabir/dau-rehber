// İzinli kayıt, tarayıcı tarafı: ayrı onay kutusu, isteğe eklenen bayrak, geri bildirimin kayda bağlanması ve gizlilik metni.
const test = require("node:test"),
  assert = require("node:assert/strict"),
  fs = require("fs"),
  path = require("path"),
  vm = require("vm");
const { appYukle, dilPaketi } = require("./yardimci");

test("kayıt izni: yalnızca ana onay ve kayıt kutusu bu sürümde işaretliyse geçerlidir", () => {
  const { T, depo } = appYukle();
  assert.equal(T.KV_SURUM, "4", "aydınlatma metni değişti: onay sürümü 4 olmalı");
  assert.equal(T.kayitIzni(), false, "varsayılan: izin yok");
  depo.dr_kayit = T.KV_SURUM;
  assert.equal(T.kayitIzni(), false, "ana onay olmadan kayıt izni geçersiz");
  depo.dr_kvkk = T.KV_SURUM;
  assert.equal(T.kayitIzni(), true);
  depo.dr_kayit = "3";
  assert.equal(T.kayitIzni(), false, "eski sürümde verilmiş kayıt izni yeni metin için geçmez");
  delete depo.dr_kayit;
  assert.equal(T.kayitIzni(), false);
});

// fetch'i kaydeden sahte tarayıcı: gönderilen gövdeleri toplar
function kayitliApp() {
  const a = appYukle(),
    giden = [],
    asil = a.ctx.fetch;
  a.ctx.fetch = async (u, o) => {
    const b = JSON.parse((o && o.body) || "null");
    giden.push(b);
    return asil(u, o);
  };
  a.T.setIstekJetonu("jeton");
  return { ...a, giden };
}
const ORNEK = JSON.parse(fs.readFileSync(path.join(__dirname, "altin", "ornek-girdi.json"), "utf8"));
const g = () => JSON.parse(JSON.stringify(ORNEK));

test("sonuç isteği: izin yoksa 'kayit' alanı hiç gönderilmez; izin varsa yalnızca sonuç isteğine eklenir", async () => {
  const { T, depo, giden } = kayitliApp();
  await T.puanIstegi("sonuc", { g: g() });
  assert.ok(!("kayit" in giden[0]), "izin yokken alan bulunmamalı");
  depo.dr_kvkk = T.KV_SURUM;
  depo.dr_kayit = T.KV_SURUM;
  await T.puanIstegi("sonuc", { g: g() });
  assert.equal(giden[1].kayit, true);
  await T.puanIstegi("neden", { g: g(), id: "RekreasyonL" }).catch(() => {});
  assert.ok(!("kayit" in giden[2]), "neden/karşılaştır/bölüm isteklerinde kayıt bayrağı olmaz");
});

test("geri bildirim: kayıt numarası varsa uydu/kısmen/uymadı ile gider; başka olaylarla ve numara yoksa gitmez", () => {
  const { T, giden, ctx } = kayitliApp();
  ctx.fetch = async (u, o) => (giden.push(JSON.parse(o.body)), { ok: true, json: async () => ({}) });
  T.S.kid = "20261217-0123456789abcdef";
  T.olayGonder("fy");
  T.olayGonder("fn");
  T.olayGonder("qa");
  T.S.kid = "";
  T.olayGonder("fp");
  assert.equal(giden[0].kid, "20261217-0123456789abcdef");
  assert.equal(giden[1].kid, "20261217-0123456789abcdef");
  assert.ok(!("kid" in giden[2]), "geri bildirim olmayan aşamaya numara eklenmez");
  assert.ok(!("kid" in giden[3]), "kayıt yoksa numara yok");
});

test("geri bildirim kartı: kayıt varsa saklanacağını söyler, yoksa 'cevapların gönderilmez' metni kalır", () => {
  const { T, depo } = kayitliApp();
  assert.match(T.fbCard(), /yazdıkların veya cevapların gönderilmez/);
  depo.dr_kvkk = T.KV_SURUM;
  depo.dr_kayit = T.KV_SURUM;
  T.S.kid = "";
  assert.match(T.fbCard(), /yazdıkların veya cevapların gönderilmez/, "kayıt açılamadıysa (kid yok) eski metin");
  T.S.kid = "20261217-0123456789abcdef";
  const h = T.fbCard();
  assert.match(h, /saklanır/);
  assert.ok(!/gönderilmez/.test(h));
});

// --- Aydınlatma penceresi (site/index.html) ---
const html = fs.readFileSync(path.join(__dirname, "..", "site", "index.html"), "utf8");
const kv = html.slice(html.indexOf('<div id="kv"'), html.indexOf("</div></div>", html.indexOf('<div id="kv"')));
const metin = kv.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");

test("aydınlatma metni: ayrı, işaretsiz, isteğe bağlı kayıt kutusu var ve 365 gün, yazının kaydedilmediği, 18 yaş belirtilir", () => {
  const kutu = kv.match(/<input type="checkbox" id="kvy">/);
  assert.ok(kutu, "kvy kutusu bulunmalı ve 'checked' olmamalı");
  assert.ok(!/id="kvy"[^>]*checked/.test(kv));
  assert.notEqual(kv.indexOf('id="kvx"'), kv.indexOf('id="kvy"'), "ana onaydan ayrı kutu");
  const etiket = kv.match(/<label class="ck" for="kvy">([\s\S]*?)<\/label>/)[1];
  assert.match(etiket, /365 gün/);
  assert.match(etiket, /yazdığım metin, adım ve IP adresim saklanmaz/);
  assert.match(etiket, /18 yaşından küçüksem velimin bilgisi/);
  assert.match(metin, /İsteğe bağlı kayıt:/);
  assert.match(metin, /yalnızca site yöneticisi erişir/i);
  // ana onay kutusu hâlâ zorunlu: kabul düğmesi yalnızca kvx'e bağlı
  assert.match(kv, /<button id="kvb" disabled>/);
});

test("aydınlatma metni: 'kaydedilmez' cümleleri isteğe bağlı kayıt istisnasını belirtir", () => {
  assert.match(metin, /cevapların günlüğe yazılmaz ve \(aşağıdaki isteğe bağlı kayıt izni vermediysen\) kaydedilmez/);
  assert.match(metin, /ve aşağıdaki isteğe bağlı kutuyu işaretlemediysen cevapların, sunucumuzda kaydedilmez/);
});

test("aydınlatma metni: yeni metinlerin İngilizce çevirisi var", () => {
  const ctx = vm.createContext({ localStorage: { getItem: () => "en", setItem() {} }, location: { search: "" }, console });
  vm.runInContext(dilPaketi(), ctx);
  const d = ctx.__D;
  // pencere içindeki her metin parçası (etiket aralarındaki yazı) için çeviri aranır; yeni eklenenlerde eksik olmamalı
  const parcalar = kv
    .split(/<[^>]+>/)
    .map((x) => x.trim())
    .filter((x) => x.length > 20);
  const yeni = parcalar.filter((x) => /isteğe bağlı|365 gün|İsteğe bağlı|Aşağıdaki ikinci kutuyu|saklanır\. Yazdığın/i.test(x));
  assert.ok(yeni.length >= 4, "yeni metin parçaları bulunamadı: " + yeni.length);
  yeni.forEach((x) => assert.notEqual(d.trEn(x), x, "çevirisi eksik: " + x.slice(0, 60)));
  assert.notEqual(
    d.trEn("Tek dokunuşla cevapla. Kayıt izni verdiğin için bu seçim, bu sonucunla birlikte (yazdıkların olmadan) saklanır."),
    "Tek dokunuşla cevapla. Kayıt izni verdiğin için bu seçim, bu sonucunla birlikte (yazdıkların olmadan) saklanır."
  );
});

// --- Yönetici özeti ---
const kayit = (o, f, ek = {}) => ({
  id: "x",
  d: "2026-12-17",
  g: { kimlik: { u: "TC", lv: "L", pt: "SAY", sr: 100 } },
  p: { v: Array(14).fill(5), k: "1".repeat(14), a: [] },
  o,
  f,
  ...ek,
});

test("yönetici özeti: bölüm bazında 1. sırada çıkma ve o durumdaki geri bildirimler doğru sayılır", () => {
  const { T } = appYukle();
  const items = [
    kayit(
      [
        ["RekreasyonL", 80, "a"],
        ["TurizmL", 70, "b"],
      ],
      "y"
    ),
    kayit([["RekreasyonL", 75, "a"]], "n"),
    kayit(
      [
        ["TurizmL", 90, "a"],
        ["RekreasyonL", 60, "b"],
      ],
      "n"
    ),
    kayit([["RekreasyonL", 70, "a"]], undefined),
  ];
  const o = T.kayitOzeti(items);
  assert.equal(o.toplam, 4);
  assert.deepEqual({ ...o.gb }, { y: 1, p: 0, n: 2 });
  assert.equal(o.geriVeren, 3);
  const r = o.bolumler.find((x) => x.id == "RekreasyonL");
  assert.equal(r.goruldu, 4);
  assert.equal(r.ilk, 3);
  assert.equal(r.y, 1);
  assert.equal(r.n, 1);
  assert.equal(r.p, 0);
  const t = o.bolumler.find((x) => x.id == "TurizmL");
  assert.equal(t.ilk, 1);
  assert.equal(t.n, 1, "2. sıradaki bölümün geri bildirimi sayılmaz, 1. sıradaki sayılır");
});

test("yönetici özeti: bozuk ya da kötü niyetli geri bildirim değerleri sayaçları bozmaz", () => {
  const { T } = appYukle();
  const o = T.kayitOzeti([kayit([["RekreasyonL", 80, "a"]], "constructor"), kayit([["RekreasyonL", 80, "a"]], "ilk"), kayit([["RekreasyonL", 80, "a"]], "y")]);
  assert.deepEqual({ ...o.gb }, { y: 1, p: 0, n: 0 });
  const r = o.bolumler[0];
  assert.equal(r.ilk, 3);
  assert.equal(r.y, 1);
});

test("yönetici listesi: boş liste açıklama verir; kayıttaki HTML ve bilinmeyen bölüm kimliği kaçışlanır", () => {
  const { T } = appYukle();
  assert.match(T.kayitHtml([], false), /Henüz kayıt yok/);
  const h = T.kayitHtml([kayit([["<script>x</script>", 50, "a"]], "p", { d: "<i>g</i>" })], true);
  assert.ok(!/<script>x|<i>g<\/i>/.test(h), "ham HTML kalmamalı");
  assert.match(h, /&lt;script&gt;x&lt;\/script&gt;/);
  assert.match(h, /daha eski kayıtlar da var/);
});
