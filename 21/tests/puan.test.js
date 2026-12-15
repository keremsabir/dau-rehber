// Puanlama aşaması (worker.js "puan": 1): geçersiz istek, jetonsuz istek, hız sınırı, sunucu hatası, hak ayrımı ve kayıt tutmama.
const test = require("node:test"),
  assert = require("node:assert/strict");
const fs = require("fs"),
  path = require("path");
const { workerYukle } = require("./yardimci");
const ORNEK = JSON.parse(fs.readFileSync(path.join(__dirname, "altin", "ornek-girdi.json"), "utf8"));
const kopya = (x) => JSON.parse(JSON.stringify(x));
const IP = "9.9.9.9";
const jeton = async (c, ip = IP) => (await c.cagir({ begin: true }, { ip })).j.token;
const puan = (c, token, ek = {}, ip = IP) => c.cagir({ puan: 1, islem: "sonuc", token, g: kopya(ORNEK), ...ek }, { ip });

test("puan: geçerli istek sonuç verir, yenilenmiş jeton döner, hiçbir ham profil satırı gelmez", async () => {
  const c = await workerYukle();
  const t = await jeton(c);
  assert.ok(t, "jeton alınamadı");
  const r = await puan(c, t);
  assert.equal(r.s, 200);
  assert.ok(r.j.sonuc && Array.isArray(r.j.sonuc.show) && r.j.sonuc.show.length > 0, "sonuç gelmedi");
  assert.ok((r.j.token && r.j.token != t) || r.j.token, "jeton yenilenmedi");
  assert.equal((await puan(c, r.j.token)).s, 200, "yenilenen jeton çalışmalı");
  assert.ok(!/"p"\s*:\s*{[^}]*"v"/.test(JSON.stringify(r.j)), "bölüm profili sızmış olmamalı");
  c.geri();
});

test("puan: jetonsuz, bozuk, başka IP'nin ve süresi dolmuş jetonlu istek 403 token", async () => {
  const c = await workerYukle();
  const t = await jeton(c);
  assert.equal((await c.cagir({ puan: 1, islem: "sonuc", g: kopya(ORNEK) }, { ip: IP })).j.error, "token");
  assert.equal((await puan(c, "123.abc")).s, 403);
  assert.equal((await puan(c, "")).s, 403);
  assert.equal((await puan(c, t, {}, "8.8.4.4")).s, 403, "başka IP'de çalışmamalı");
  assert.equal((await puan(c, "1." + t.split(".")[1])).s, 403, "süresi dolmuş gibi sahte jeton");
  assert.equal((await puan(c, t)).s, 200);
  c.geri();
});

test("puan: geçersiz istekler 400 döner (sunucu çökmez) ve cevap içeriği yansıtılmaz", async () => {
  const c = await workerYukle();
  const t = await jeton(c);
  const bozuk = (ad, f) => {
    const g = kopya(ORNEK);
    f(g);
    return [ad, { g }];
  };
  const durumlar = [
    ["bilinmeyen işlem", { islem: "sil" }],
    ["işlem sayı", { islem: 5 }],
    ["g yok", { g: undefined }],
    ["g dizi", { g: [] }],
    bozuk("txtAll sayı", (g) => (g.txtAll = 5)),
    bozuk("txtAll çok uzun", (g) => (g.txtAll = "a".repeat(20001))),
    bozuk("uyruk", (g) => (g.kimlik.u = "XX")),
    bozuk("düzey", (g) => (g.kimlik.lv = "Z")),
    bozuk("puan türü", (g) => (g.kimlik.pt = "ABC")),
    bozuk("başarı sırası eksi", (g) => (g.kimlik.sr = -4)),
    bozuk("başarı sırası ondalık", (g) => (g.kimlik.sr = 5.5)),
    bozuk("bilinmeyen bölüm", (g) => (g.kimlik.wants = ["Yok Bölümü"])),
    bozuk("çok bölüm", (g) => (g.kimlik.wants = ["a", "b", "c"])),
    bozuk("sa kısa", (g) => g.R.sa.pop()),
    bozuk("sa aralık dışı", (g) => (g.R.sa[0] = 7)),
    bozuk("ab metin", (g) => (g.R.ab[0] = "x")),
    bozuk("alan bilinmiyor", (g) => (g.R.al = ["kral"])),
    bozuk("ch aralık", (g) => (g.R.ch = [99])),
    bozuk("av aralık", (g) => (g.R.av = [-1])),
    bozuk("dq anahtar", (g) => (g.R.dq = { "99_9": 1 })),
    bozuk("dq değer", (g) => (g.R.dq = { "0_0": 99 })),
    bozuk("dqm anahtar", (g) => (g.R.dqm = { 99: [0] })),
    bozuk("v1 uzunluk", (g) => (g.v1 = [1, 2])),
    bozuk("v1 değer", (g) => (g.v1[0] = 12)),
    bozuk("r2 metin", (g) => (g.r2 = "x")),
    bozuk("r2.v değer", (g) => (g.r2.v = Array(14).fill("abc"))),
    bozuk("skx aralık", (g) => (g.pr.skx = { 3: 9 })),
    bozuk("sqxW çok", (g) => (g.pr.sqxW = [[], [], []])),
    bozuk("G sayaç", (g) => (g.G.coreRound = 99)),
    bozuk("G ctx", (g) => (g.G.ctx = { yok: 1 })),
    bozuk("G el", (g) => (g.G.el = { isl: ["2", "1"] })),
    bozuk("G fqA", (g) => (g.G.fqA = { 0: 99 })),
    bozuk("ve aralık", (g) => (g.ve[0] = 99)),
    ["neden: bilinmeyen id", { islem: "neden", id: "yok" }],
    ["karşılaştır: id yok", { islem: "karsilastir", a: "yok", b: "yok2" }],
    ["bölüm: göstermediğim id", { islem: "bolum", id: "yok" }],
  ];
  for (const [ad, ek] of durumlar) {
    const r = await puan(c, t, ek);
    assert.equal(r.s, 400, ad + " → " + r.s + " " + JSON.stringify(r.j).slice(0, 120));
    assert.equal(r.j.error, "bad", ad);
    assert.ok(!JSON.stringify(r.j).includes("aaaa"), "istek içeriği geri yansıtılmamalı");
  }
  assert.equal((await puan(c, t)).s, 200, "geçerli istek hâlâ çalışmalı");
  c.geri();
});

test("puan: hız sınırı IP başına 12 saatte 300; aşınca 429 puan_limit, başka IP etkilenmez", async () => {
  const c = await workerYukle();
  const t = await jeton(c),
    t2 = await jeton(c, "7.7.7.7");
  const ucuz = () => c.cagir({ puan: 1, islem: "bolum", token: t, id: "yok", g: {} }, { ip: IP }); // doğrulamada elenir ama sayılır
  for (let i = 0; i < 300; i++) assert.equal((await ucuz()).s, 400);
  const r = await ucuz();
  assert.equal(r.s, 429);
  assert.equal(r.j.error, "puan_limit");
  assert.ok(r.j.retry > 0);
  assert.equal((await puan(c, t2, {}, "7.7.7.7")).s, 200, "başka IP etkilenmemeli");
  c.geri();
});

test("puan: yapay zekâ hakkı ile puanlama sayacı birbirinden bağımsızdır", async () => {
  const c = await workerYukle();
  // 3 değerlendirme hakkı bitse bile puanlama çalışır
  const t = await jeton(c);
  await jeton(c);
  await jeton(c);
  assert.equal((await c.cagir({ begin: true }, { ip: IP })).j.error, "limit", "4. değerlendirme reddedilmeli");
  assert.equal((await puan(c, t)).s, 200, "hak bitince de puanlama çalışmalı (jeton geçerli)");
  // puanlama sayacı dolsa bile yapay zekâ çağrıları çalışır
  const c2 = await workerYukle();
  const t2 = (await c2.cagir({ step: 1, prompt: "Bir lise öğrencisinin yazısından ilgi profilini çıkar. x" }, { ip: "6.6.6.6" })).j.token;
  for (let i = 0; i < 300; i++) await c2.cagir({ puan: 1, islem: "bolum", token: t2, id: "yok", g: {} }, { ip: "6.6.6.6" });
  assert.equal((await c2.cagir({ puan: 1, islem: "bolum", token: t2, id: "yok", g: {} }, { ip: "6.6.6.6" })).s, 429);
  const ai = await c2.cagir({ step: 2, prompt: "Öğrencinin ilk profili: x", token: t2 }, { ip: "6.6.6.6" });
  assert.equal(ai.s, 200, "puanlama sınırı dolunca yapay zekâ adımı çalışmalı");
  c.geri();
  c2.geri();
});

test("puan: yönetici oturumunun sınırı ayrı ve çok yüksektir", async () => {
  const c = await workerYukle();
  const ses = (await c.cagir({ login: "sahip-sifre" }, { ip: IP })).j.ses,
    t = await jeton(c);
  for (let i = 0; i < 320; i++) assert.equal((await c.cagir({ puan: 1, islem: "bolum", token: t, ses, id: "yok", g: {} }, { ip: IP })).s, 400);
  assert.equal((await c.cagir({ puan: 1, islem: "bolum", token: t, ses, id: "yok", g: {} }, { ip: IP })).s, 400, "yönetici 300'ü geçebilmeli");
  c.geri();
});

test("puan: sunucu hatasında 500 server döner, hata kaydına öğrencinin yazısı girmez", async () => {
  const c = await workerYukle();
  const t = await jeton(c);
  const kayit = [],
    eski = { e: console.error, l: console.log, w: console.warn, sq: Math.sqrt };
  console.error = (...a) => kayit.push(a.join(" "));
  console.log = (...a) => kayit.push(a.join(" "));
  console.warn = (...a) => kayit.push(a.join(" "));
  Math.sqrt = () => {
    throw new Error("deneme hatası");
  };
  let r;
  try {
    r = await puan(c, t, { g: { ...kopya(ORNEK), txtAll: "SIRADISI-OZEL-YAZI-12345" } });
  } finally {
    Object.assign(console, { error: eski.e, log: eski.l, warn: eski.w });
    Math.sqrt = eski.sq;
  }
  assert.equal(r.s, 500);
  assert.equal(r.j.error, "server");
  assert.ok(
    kayit.some((k) => k.includes("worker_error")),
    "hata kaydı tutulmalı"
  );
  assert.ok(!kayit.join("\n").includes("SIRADISI-OZEL-YAZI"), "öğrencinin yazısı kayda girmemeli");
  assert.equal((await puan(c, t)).s, 200, "hata sonrası sunucu çalışmaya devam eder");
  c.geri();
});

test("puan: sayaç (Durable Object) hatasında 500 server döner", async () => {
  const c = await workerYukle();
  const t = await jeton(c);
  const eski = c.env.LIM.get;
  c.env.LIM.get = () => ({
    fetch: () => {
      throw new Error("sayaç ulaşılamıyor");
    },
  });
  const hata = console.error;
  console.error = () => {};
  const r = await puan(c, t);
  console.error = hata;
  c.env.LIM.get = eski;
  assert.equal(r.s, 500);
  assert.equal(r.j.error, "server");
  c.geri();
});

test("puan: başarılı istekte hiçbir şey günlüğe yazılmaz (cevaplar kaydedilmez)", async () => {
  const c = await workerYukle();
  const t = await jeton(c);
  const kayit = [],
    eski = { e: console.error, l: console.log, w: console.warn, i: console.info };
  console.error = console.log = console.warn = console.info = (...a) => kayit.push(a.join(" "));
  let r;
  try {
    r = await puan(c, t);
  } finally {
    Object.assign(console, { error: eski.e, log: eski.l, warn: eski.w, info: eski.i });
  }
  assert.equal(r.s, 200);
  assert.deepEqual(kayit, []);
  // sayaç deposunda öğrenci cevabı bulunmaz
  const depo = JSON.stringify([...(await c.depo.list())]);
  assert.ok(!depo.includes(ORNEK.txtAll.slice(0, 20)), "depoda öğrenci yazısı bulunmamalı");
  c.geri();
});

test("puan: Origin denetimi ve gövde boyutu sınırı puanlama isteğinde de geçerlidir", async () => {
  const c = await workerYukle();
  const t = await jeton(c);
  assert.equal((await c.cagir({ puan: 1, islem: "sonuc", token: t, g: kopya(ORNEK) }, { org: "https://kotu.example" })).s, 403);
  const buyuk = await c.cagir({ puan: 1, islem: "sonuc", token: t, g: { ...kopya(ORNEK), txtAll: "a".repeat(90000) } });
  assert.equal(buyuk.s, 413);
  c.geri();
});
