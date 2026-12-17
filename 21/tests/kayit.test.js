// İzinli kayıt (worker.js "kayit": true): yalnızca öğrenci ayrıca izin verirse, cevaplar ve öneriler (serbest yazı HARİÇ) ayrı depoya yazılır.
const test = require("node:test"),
  assert = require("node:assert/strict");
const fs = require("fs"),
  path = require("path");
const { workerYukle } = require("./yardimci");
const ORNEK = JSON.parse(fs.readFileSync(path.join(__dirname, "altin", "ornek-girdi.json"), "utf8"));
const kopya = (x) => JSON.parse(JSON.stringify(x));
const IP = "9.9.9.9";
const KID = /^\d{8}-[0-9a-f]{16}$/;
const jeton = async (c, ip = IP) => (await c.cagir({ begin: true }, { ip })).j.token;
const sonuc = (c, token, { ek = {}, ip = IP, g = kopya(ORNEK) } = {}) => c.cagir({ puan: 1, islem: "sonuc", token, g, ...ek }, { ip });
const ses = async (c, ip = "5.5.5.5") => (await c.cagir({ login: "sahip-sifre" }, { ip })).j.ses;
const kayitlar = (c) => [...c.kdepo._m].filter(([k]) => k.startsWith("k:"));
// Günlüğe yazılanları toplar (hata günlüğüne öğrenci verisi girmediğini görmek için)
async function gunlukle(f) {
  const kayit = [],
    eski = { e: console.error, l: console.log, w: console.warn };
  console.error = console.log = console.warn = (...a) => kayit.push(a.join(" "));
  try {
    await f();
  } finally {
    Object.assign(console, { error: eski.e, log: eski.l, warn: eski.w });
  }
  return kayit;
}

test("kayıt: izin bayrağı yoksa hiçbir şey kaydedilmez ve yanıtta kayıt numarası olmaz", async () => {
  const c = await workerYukle();
  const r = await sonuc(c, await jeton(c));
  assert.equal(r.s, 200);
  assert.ok(r.j.sonuc);
  assert.equal(r.j.kid, undefined);
  assert.equal(kayitlar(c).length, 0);
  assert.equal([...c.kdepo._m].length, 0, "kayıt deposuna hiçbir şey yazılmamalı");
  c.geri();
});

test("kayıt: 'kayit' true değilse (false, 1, 'true') kaydedilmez; yalnızca tam true sayılır", async () => {
  const c = await workerYukle();
  const t = await jeton(c);
  for (const v of [false, 1, "true", null, {}]) assert.equal((await sonuc(c, t, { ek: { kayit: v } })).j.kid, undefined);
  assert.equal(kayitlar(c).length, 0);
  c.geri();
});

test("kayıt: izin varsa cevaplar ve öneriler kaydedilir; yazı, IP ve jeton kayda girmez; süre 365 gün", async () => {
  const c = await workerYukle();
  const t = await jeton(c);
  const once = Math.floor(Date.now() / 1000);
  const r = await sonuc(c, t, { ek: { kayit: true } });
  assert.equal(r.s, 200);
  assert.match(r.j.kid, KID);
  const k = kayitlar(c);
  assert.equal(k.length, 1);
  assert.equal(k[0][0], "k:" + r.j.kid);
  const rec = k[0][1],
    metin = JSON.stringify(rec);
  assert.deepEqual(
    rec.o.map((x) => x[0]),
    r.j.sonuc.show,
    "önerilen bölümler sonuçla aynı sırada"
  );
  rec.o.forEach((x) => assert.ok(typeof x[1] == "number" && typeof x[2] == "string"));
  assert.equal(rec.p.v.length, 14);
  assert.equal(rec.p.k.length, 14);
  assert.ok(rec.g && rec.g.R && rec.g.kimlik, "doğrulanmış cevaplar kayıtta");
  assert.equal(rec.g.txtAll, undefined, "serbest yazı kayda girmez");
  assert.ok(!metin.includes(ORNEK.txtAll.slice(0, 20)), "öğrencinin yazısı kayıtta bulunmamalı");
  assert.ok(!metin.includes(IP), "IP adresi kayıtta bulunmamalı");
  assert.ok(!metin.includes(t) && !metin.includes(r.j.token), "jeton kayıtta bulunmamalı");
  assert.ok(Math.abs(rec.x - (once + 365 * 86400)) < 60, "365 gün sonra süresi dolar");
  assert.equal(rec.d, new Date(Date.now() + 108e5).toISOString().slice(0, 10), "gün (TSİ) kayıtlı, saat değil");
  // sayaç deposunda cevap yok
  assert.ok(![...c.depo._m.keys()].some((x) => x.startsWith("k:")));
  assert.ok(!JSON.stringify([...c.depo._m]).includes(ORNEK.txtAll.slice(0, 20)));
  c.geri();
});

test("kayıt: aynı girdi tekrar gelirse ikinci kayıt açılmaz, farklı girdi yeni kayıt açar", async () => {
  const c = await workerYukle();
  const t = await jeton(c);
  const a = await sonuc(c, t, { ek: { kayit: true } }),
    b = await sonuc(c, a.j.token, { ek: { kayit: true } });
  assert.equal(a.j.kid, b.j.kid);
  assert.equal(kayitlar(c).length, 1);
  const g = kopya(ORNEK);
  g.r2.v[0] = 7;
  const d = await sonuc(c, b.j.token, { ek: { kayit: true }, g });
  assert.match(d.j.kid, KID);
  assert.notEqual(d.j.kid, a.j.kid);
  assert.equal(kayitlar(c).length, 2);
  c.geri();
});

test("kayıt: sonuç ekranı çıkmayan yanıtlar (ek soru) ve diğer işlemler kaydedilmez", async () => {
  const c = await workerYukle();
  const t = await jeton(c);
  const g = kopya(ORNEK);
  g.G = {};
  const kapi = await sonuc(c, t, { ek: { kayit: true }, g });
  assert.equal(kapi.s, 200);
  assert.ok(kapi.j.kapi && !kapi.j.sonuc, "bu girdi ek soru dönmeli");
  assert.equal(kapi.j.kid, undefined);
  const id = (await sonuc(c, t)).j.sonuc.show[0];
  const n = await c.cagir({ puan: 1, islem: "neden", token: t, g: kopya(ORNEK), id, kayit: true }, { ip: IP });
  assert.equal(n.s, 200);
  assert.equal(n.j.kid, undefined);
  assert.equal(kayitlar(c).length, 0);
  c.geri();
});

test("kayıt: bir IP günde en çok 20 kayıt yazar; sınır dolsa da sonuç yine döner", async () => {
  const c = await workerYukle();
  const t = await jeton(c);
  let tok = t,
    kid = 0;
  for (let i = 0; i < 22; i++) {
    const g = kopya(ORNEK);
    g.r2.v[0] = i + 1;
    const r = await sonuc(c, tok, { ek: { kayit: true }, g });
    assert.equal(r.s, 200);
    assert.ok(r.j.sonuc, "sonuç sınırdan etkilenmemeli");
    tok = r.j.token;
    if (r.j.kid) kid++;
  }
  assert.equal(kid, 20);
  assert.equal(kayitlar(c).length, 20);
  // başka IP'nin hakkı ayrıdır
  const r2 = await sonuc(c, await jeton(c, "8.8.4.4"), { ek: { kayit: true }, ip: "8.8.4.4" });
  assert.match(r2.j.kid, KID);
  c.geri();
});

test("kayıt: günlük toplam sınır 150; dolunca yeni kayıt yazılmaz, sonuç yine döner", async () => {
  const c = await workerYukle();
  let son;
  for (let i = 0; i < 152; i++) {
    const ip = "40.0." + Math.floor(i / 200) + "." + (i % 200);
    const g = kopya(ORNEK);
    g.r2.v[0] = i + 1;
    son = await sonuc(c, await jeton(c, ip), { ek: { kayit: true }, ip, g });
    assert.equal(son.s, 200);
  }
  assert.equal(son.j.kid, undefined, "151. ve 152. kayıt yazılmamalı");
  assert.ok(son.j.sonuc);
  assert.equal(kayitlar(c).length, 150);
  c.geri();
});

test("kayıt: kayıt deposu bozulursa öğrencinin sonucu yine gelir, hata günlüğüne cevap girmez", async () => {
  const c = await workerYukle();
  const t = await jeton(c);
  const asil = c.limiterler.kayit.fetch;
  c.limiterler.kayit.fetch = async () => {
    throw new Error("depo bozuk");
  };
  let r;
  const g = await gunlukle(async () => (r = await sonuc(c, t, { ek: { kayit: true } })));
  c.limiterler.kayit.fetch = asil;
  assert.equal(r.s, 200);
  assert.ok(r.j.sonuc);
  assert.equal(r.j.kid, undefined);
  assert.ok(g.some((x) => x.startsWith("kayit_hata") && x.includes("depo bozuk")));
  assert.ok(!g.join("\n").includes(ORNEK.txtAll.slice(0, 20)));
  c.geri();
});

test("geri bildirim: kayıt numarasıyla gelen uydu/kısmen/uymadı kayda eklenir; geçersiz numara ve jeton etkisizdir", async () => {
  const c = await workerYukle();
  const t = await jeton(c);
  const r = await sonuc(c, t, { ek: { kayit: true } }),
    kid = r.j.kid,
    ev = (ek) => c.cagir({ ev: "fy", token: r.j.token, ...ek }, { ip: IP });
  assert.equal((await ev({ kid })).s, 200);
  assert.equal(c.kdepo._m.get("k:" + kid).f, "y");
  assert.equal((await ev({ kid, ev: "fn" })).s, 200);
  assert.equal(c.kdepo._m.get("k:" + kid).f, "n", "son seçim geçerli");
  await ev({ kid: "19990101-0123456789abcdef" }); // olmayan kayıt
  await ev({ kid: "../x" });
  await ev({ kid: 5 });
  await c.cagir({ ev: "fp", token: "kotu.jeton", kid }, { ip: IP });
  await c.cagir({ ev: "qa", token: r.j.token, kid }, { ip: IP }); // geri bildirim olmayan aşama
  assert.equal(c.kdepo._m.get("k:" + kid).f, "n");
  assert.equal(kayitlar(c).length, 1, "olmayan numara yeni kayıt açmaz");
  c.geri();
});

test("yönetici: kayıtları yalnızca yönetici listeler; liste yeniden eskiye gider, sayfalanır, süre alanı görünmez", async () => {
  const c = await workerYukle();
  let tok = await jeton(c);
  const idler = [];
  for (let i = 0; i < 5; i++) {
    const g = kopya(ORNEK);
    g.r2.v[0] = i + 1;
    const r = await sonuc(c, tok, { ek: { kayit: true }, g });
    tok = r.j.token;
    idler.push(r.j.kid);
  }
  assert.equal((await c.cagir({ kayitlar: 1 }, { ip: "5.5.5.5" })).s, 403, "oturumsuz");
  assert.equal((await c.cagir({ kayitlar: 1, ses: "bozuk" }, { ip: "5.5.5.5" })).s, 403);
  const s = await ses(c);
  const a = await c.cagir({ kayitlar: 1, n: 2, ses: s }, { ip: "5.5.5.5" });
  assert.equal(a.s, 200);
  assert.equal(a.j.items.length, 2);
  assert.ok(a.j.next, "devamı var");
  a.j.items.forEach((x) => {
    assert.match(x.id, KID);
    assert.equal(x.x, undefined);
    assert.ok(x.o && x.p && x.g);
  });
  const tum = [...a.j.items];
  let imlec = a.j.next;
  for (let i = 0; i < 5 && imlec; i++) {
    const b = await c.cagir({ kayitlar: 1, n: 2, once: imlec, ses: s }, { ip: "5.5.5.5" });
    tum.push(...b.j.items);
    imlec = b.j.next;
  }
  assert.equal(tum.length, 5);
  assert.deepEqual([...new Set(tum.map((x) => x.id))].sort(), [...new Set(idler)].sort(), "her kayıt bir kez, eksiksiz");
  assert.deepEqual(
    tum.map((x) => x.id),
    [...tum.map((x) => x.id)].sort().reverse(),
    "yeniden eskiye"
  );
  c.geri();
});

test("yönetici: tüm kayıtları silme yalnızca yönetici ve 'SIL' onayıyla çalışır; sayaçlara dokunmaz", async () => {
  const c = await workerYukle();
  const t = await jeton(c);
  await sonuc(c, t, { ek: { kayit: true } });
  const sayacOnce = [...c.depo._m.keys()].length;
  assert.equal(kayitlar(c).length, 1);
  assert.equal((await c.cagir({ kayitSil: 1, onay: "SIL" }, { ip: "5.5.5.5" })).s, 403);
  const s = await ses(c);
  assert.equal((await c.cagir({ kayitSil: 1, ses: s }, { ip: "5.5.5.5" })).s, 400, "onay olmadan silinmez");
  assert.equal(kayitlar(c).length, 1);
  const r = await c.cagir({ kayitSil: 1, onay: "SIL", ses: s }, { ip: "5.5.5.5" });
  assert.equal(r.s, 200);
  assert.equal(r.j.silinen, 1);
  assert.equal(kayitlar(c).length, 0);
  assert.ok([...c.depo._m.keys()].length >= sayacOnce - 0, "sayaç deposuna dokunulmadı");
  c.geri();
});

test("temizlik: süresi dolan kayıtlar silinir, dolmayanlar ve sayaçlar kalır; sayaç deposundaki eski anahtarlar da temizlenir", async () => {
  const c = await workerYukle();
  const simdi = Math.floor(Date.now() / 1000);
  const K = c.limiterler.kayit,
    M = c.limiterler.main;
  c.kdepo._m.set("k:20240101-aaaaaaaaaaaaaaaa", { x: simdi - 10, o: [] });
  c.kdepo._m.set("k:20240102-bbbbbbbbbbbbbbbb", { x: simdi - 1, o: [] });
  c.kdepo._m.set("k:20990101-cccccccccccccccc", { x: simdi + 1000, o: [] });
  c.kdepo._m.set("kn:2024-01-01", { n: 3, x: simdi - 5 });
  c.kdepo._m.set("kn:2099-01-01", { n: 3, x: simdi + 999 });
  c.depo._m.set("d:2024-01-01", { n: 1, x: simdi - 5 });
  c.depo._m.set("d:2099-01-01", { n: 1, x: simdi + 500 });
  await K.alarm();
  await M.alarm();
  assert.deepEqual([...c.kdepo._m.keys()].sort(), ["k:20990101-cccccccccccccccc", "kn:2099-01-01"]);
  assert.deepEqual([...c.depo._m.keys()], ["d:2099-01-01"]);
  c.geri();
});

test("temizlik: 128'den çok kayıt varsa süresi dolanların hepsi silinir", async () => {
  const c = await workerYukle();
  const simdi = Math.floor(Date.now() / 1000);
  for (let i = 0; i < 300; i++) c.kdepo._m.set("k:2024" + String(1000 + i) + "-" + String(i).padStart(16, "0"), { x: simdi - 1 });
  c.kdepo._m.set("k:20990101-cccccccccccccccc", { x: simdi + 1000 });
  await c.limiterler.kayit.alarm();
  assert.deepEqual([...c.kdepo._m.keys()], ["k:20990101-cccccccccccccccc"]);
  c.geri();
});

test("temizlik: kayıt kaldıysa alarm yeniden kurulur (yeni kayıt gelmese de süresi dolanlar silinsin); kayıt kalmadıysa kurulmaz", async () => {
  const c = await workerYukle();
  const simdi = Math.floor(Date.now() / 1000);
  c.kdepo._m.set("k:20990101-cccccccccccccccc", { x: simdi + 1000 });
  assert.equal(await c.kdepo.getAlarm(), null);
  await c.limiterler.kayit.alarm();
  assert.ok((await c.kdepo.getAlarm()) > Date.now(), "alarm yeniden kurulmalı");
  const bos = await workerYukle();
  bos.kdepo._m.set("k:20240101-aaaaaaaaaaaaaaaa", { x: simdi - 1 });
  await bos.limiterler.kayit.alarm();
  assert.equal(await bos.kdepo.getAlarm(), null, "kayıt kalmadıysa alarm gerekmez");
  c.geri();
  bos.geri();
});
