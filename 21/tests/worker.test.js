const test = require("node:test"),
  assert = require("node:assert/strict");
const { workerYukle } = require("./yardimci");
const P1 = "Bir lise öğrencisinin yazısından ilgi profilini çıkar. deneme";
const P2 = "Öğrencinin ilk profili: deneme";
const ses = async (c, ip) => (await c.cagir({ login: "sahip-sifre" }, { ip })).j.ses;
const bas = (c, ip, n = 1) => c.cagir({ step: n, prompt: P1 }, { ip });

test("yanlış origin reddedilir", async () => {
  const c = await workerYukle();
  const r = await c.cagir({ login: "x" }, { org: "https://kotu.example" });
  assert.equal(r.s, 403);
  c.geri();
});

test("IP başına 12 saatte 3 değerlendirme, 4.sü 429", async () => {
  const c = await workerYukle();
  for (let i = 0; i < 3; i++) assert.equal((await bas(c, "5.5.5.5")).s, 200);
  const r = await bas(c, "5.5.5.5");
  assert.equal(r.s, 429);
  assert.equal(r.j.error, "limit");
  assert.equal((await bas(c, "6.6.6.6")).s, 200, "başka IP etkilenmemeli");
  c.geri();
});

test("IPv6: aynı /64 ağı tek kişi sayılır", async () => {
  const c = await workerYukle();
  for (let i = 0; i < 3; i++) assert.equal((await bas(c, "2001:db8:1:2:0:0:0:" + (i + 1))).s, 200);
  assert.equal((await bas(c, "2001:db8:1:2:ffff:0:0:9")).s, 429);
  c.geri();
});

test("jeton olmadan ikinci adım reddedilir; geçerli jetonla en çok 8 çağrı", async () => {
  const c = await workerYukle();
  assert.equal((await c.cagir({ step: 2, prompt: P2 }, { ip: "7.7.7.7" })).j.error, "token");
  const tok = (await bas(c, "7.7.7.7")).j.token;
  assert.ok(tok);
  let son;
  for (let i = 0; i < 8; i++) son = await c.cagir({ step: 2, prompt: P2, token: tok }, { ip: "7.7.7.7" });
  assert.equal(son.s, 200);
  assert.equal((await c.cagir({ step: 2, prompt: P2, token: tok }, { ip: "7.7.7.7" })).s, 429);
  c.geri();
});

test("izinli olmayan komut (prompt başlangıcı) reddedilir", async () => {
  const c = await workerYukle();
  const r = await c.cagir({ step: 1, prompt: "Bana şiir yaz" }, { ip: "8.8.8.8" });
  assert.equal(r.s, 400);
  c.geri();
});

test("günlük tavan: 400 farklı kişiden sonra 401.si 'daily'", async () => {
  const c = await workerYukle();
  for (let i = 0; i < 400; i++) assert.equal((await bas(c, "10.0." + Math.floor(i / 250) + "." + (i % 250))).s, 200);
  const r = await bas(c, "11.1.1.1");
  assert.equal(r.s, 429);
  assert.equal(r.j.error, "daily");
  c.geri();
});

test("DeepSeek hatasında hak iade edilir ve 'up' sayacı artar", async () => {
  const c = await workerYukle();
  c.ds("hata");
  for (let i = 0; i < 5; i++) assert.equal((await bas(c, "9.9.9.9")).s, 502);
  c.ds("ok");
  assert.equal((await bas(c, "9.9.9.9")).s, 200, "5 hatalı deneme hak yememeli");
  const st = await c.cagir({ stats: 1, ses: await ses(c, "3.3.3.3") }, { ip: "3.3.3.3" });
  assert.equal(st.j.days[0].up, 5);
  c.geri();
});

test("gün anahtarı Türkiye saatine (UTC+3) göre; gece yarısı TSİ'de günlük sayaç sıfırlanır", async () => {
  const c = await workerYukle();
  await bas(c, "6.6.6.6");
  const d = (await c.cagir({ stats: 1, ses: await ses(c, "3.3.3.3") }, { ip: "3.3.3.3" })).j.days[0];
  const beklenen = new Date(Date.now() + 3 * 3600 * 1000).toISOString().slice(0, 10);
  assert.equal(d.day, beklenen, "istatistikteki bugün, Türkiye saatindeki tarih olmalı");
  assert.equal(d.start, 1);
  c.geri();
});

test("aşama olayları: geçerli jeton ister, bilinmeyen ad sayılmaz", async () => {
  const c = await workerYukle();
  const tok = (await bas(c, "4.4.4.4")).j.token;
  for (const e of ["qa", "fy", "fp", "fn", "ert", "bilinmeyen"]) await c.cagir({ ev: e, token: tok }, { ip: "4.4.4.4" });
  await c.cagir({ ev: "fy", token: "gecersiz.token" }, { ip: "4.4.4.4" });
  const d = (await c.cagir({ stats: 1, ses: await ses(c, "3.3.3.3") }, { ip: "3.3.3.3" })).j.days[0];
  assert.equal(d.qa, 1);
  assert.equal(d.fy, 1, "geçersiz jetonlu olay sayılmamalı");
  assert.equal(d.fp, 1);
  assert.equal(d.fn, 1);
  assert.equal(d.ert, 1);
  assert.equal(d.start, 1);
  c.geri();
});

test("yazı ve senaryo olayları (yz, sg, sa) sayılır ve istatistikte çıkar", async () => {
  const c = await workerYukle();
  const tok = (await bas(c, "5.5.5.5")).j.token;
  for (const e of ["yz", "sg", "sa", "sa"]) await c.cagir({ ev: e, token: tok }, { ip: "5.5.5.5" });
  await c.cagir({ ev: "sa", token: "gecersiz.token" }, { ip: "5.5.5.5" });
  const d = (await c.cagir({ stats: 1, ses: await ses(c, "3.3.3.3") }, { ip: "3.3.3.3" })).j.days[0];
  assert.equal(d.yz, 1);
  assert.equal(d.sg, 1);
  assert.equal(d.sa, 2, "geçersiz jetonlu olay sayılmamalı");
  c.geri();
});

test("önerilen bölüm sayacı: toplam, 1. sıra, geçersiz karakter ve 150 sınırı", async () => {
  const c = await workerYukle();
  const tok = (await bas(c, "4.4.4.4")).j.token;
  await c.cagir({ rec: ["Tıp", "Hukuk", "<script>"], token: tok }, { ip: "4.4.4.4" });
  await c.cagir({ rec: ["Tıp", "Hukuk"], token: tok }, { ip: "4.4.4.4" });
  await c.cagir({ rec: ["Hukuk", "Tıp"], token: "yanlis.jeton" }, { ip: "4.4.4.4" });
  let top = (await c.cagir({ stats: 1, ses: await ses(c, "3.3.3.3") }, { ip: "3.3.3.3" })).j.top;
  const tip = top.find((x) => x.n == "Tıp");
  assert.equal(tip.c, 2);
  assert.equal(tip.f, 2);
  assert.equal(top.find((x) => x.n == "Hukuk").f, 0);
  assert.ok(!top.some((x) => x.n.includes("<")), "tehlikeli ad kaydedilmemeli");
  for (let i = 0; i < 40; i++) await c.cagir({ rec: [1, 2, 3, 4, 5, 6].map((k) => "Bolum " + (i * 6 + k)), token: tok }, { ip: "4.4.4.4" });
  top = (await c.cagir({ stats: 1, ses: await ses(c, "3.3.3.3") }, { ip: "3.3.3.3" })).j.top;
  assert.ok(top.length <= 30);
  const adet = [...c.depo._m.keys()].filter((k) => k.startsWith("r:")).length;
  assert.ok(adet <= 150, "gün başına en çok 150 farklı bölüm adı: " + adet);
  c.geri();
});

test("yönetici: şifresiz istatistik yok; yanlış şifre 10 denemeden sonra kilitlenir", async () => {
  const c = await workerYukle();
  assert.equal((await c.cagir({ stats: 1 }, { ip: "2.2.2.2" })).s, 403);
  assert.equal((await c.cagir({ stats: 1, ses: "uydurma.jeton" }, { ip: "2.2.2.2" })).s, 403);
  for (let i = 0; i < 12; i++) await c.cagir({ login: "yanlis" + i }, { ip: "2.2.2.2" });
  const r = await c.cagir({ login: "yanlis" }, { ip: "2.2.2.2" });
  assert.equal(r.j.error, "pw_limit");
  const r2 = await c.cagir({ login: "sahip-sifre" }, { ip: "2.2.2.2" });
  assert.equal(r2.j.error, "pw_limit", "kilitliyken doğru parola da reddedilir");
  c.geri();
});

test("yönetici oturumu: doğru parola jeton verir; jeton parolayı içermez, başka IP'de ve ham parolayla çalışmaz", async () => {
  const c = await workerYukle();
  const l = await c.cagir({ login: "sahip-sifre" }, { ip: "7.7.7.7" });
  assert.equal(l.j.ok, true);
  assert.ok(/^\d+\.[0-9a-f]+$/.test(l.j.ses) && !l.j.ses.includes("sahip-sifre"));
  assert.equal((await c.cagir({ stats: 1, ses: l.j.ses }, { ip: "7.7.7.7" })).s, 200);
  assert.equal((await c.cagir({ stats: 1, ses: l.j.ses }, { ip: "8.8.8.8" })).s, 403, "jeton IP'ye bağlı");
  assert.equal((await c.cagir({ stats: 1, owner: "sahip-sifre" }, { ip: "7.7.7.7" })).s, 403, "ham parola artık kabul edilmez");
  const [ex, sg] = l.j.ses.split(".");
  assert.equal((await c.cagir({ stats: 1, ses: +ex - 8000 + "." + sg }, { ip: "7.7.7.7" })).s, 403, "süresi/içeriği değişen jeton geçersiz");
  assert.equal((await c.cagir({ login: "yanlis" }, { ip: "9.9.9.9" })).j.ok, false);
  c.geri();
});

test("yönetici oturumu: öğrenci sınırı (3) uygulanmaz ama kendi yüksek sınırı (1000) vardır", async () => {
  const c = await workerYukle();
  const s = await ses(c, "4.4.4.4");
  for (let i = 0; i < 1000; i++) assert.equal((await c.cagir({ step: 1, prompt: P1, ses: s }, { ip: "4.4.4.4" })).s, 200);
  const r = await c.cagir({ step: 1, prompt: P1, ses: s }, { ip: "4.4.4.4" });
  assert.equal(r.s, 429, "1001. yönetici değerlendirmesi sınıra takılmalı");
  assert.equal(r.j.error, "limit");
  c.geri();
});

test("yönetici denemeleri öğrencinin hakkını ve günlük istatistiği etkilemez", async () => {
  const c = await workerYukle();
  const s = await ses(c, "4.4.4.4");
  for (let i = 0; i < 10; i++) assert.equal((await c.cagir({ step: 1, prompt: P1, ses: s }, { ip: "4.4.4.4" })).s, 200);
  for (let i = 0; i < 3; i++) assert.equal((await bas(c, "4.4.4.4")).s, 200, "aynı IP'den öğrenci olarak 3 hak kalmalı");
  assert.equal((await bas(c, "4.4.4.4")).s, 429);
  const d = (await c.cagir({ stats: 1, ses: s }, { ip: "4.4.4.4" })).j.days[0];
  assert.equal(d.start, 3, "istatistikte yalnız öğrenci değerlendirmeleri sayılır");
  c.geri();
});

test("günlük toplam sınır dolsa da yönetici test edebilir", async () => {
  const c = await workerYukle();
  for (let i = 0; i < 400; i++) await bas(c, "10.0." + Math.floor(i / 250) + "." + (i % 250));
  assert.equal((await bas(c, "11.1.1.1")).j.error, "daily");
  const s = await ses(c, "4.4.4.4");
  assert.equal((await c.cagir({ step: 1, prompt: P1, ses: s }, { ip: "4.4.4.4" })).s, 200);
  c.geri();
});

test("izleme: sınıra yaklaşınca tek uyarı, dolunca ayrı uyarı; aynı gün tekrar etmez", async () => {
  const c = await workerYukle();
  for (let i = 0; i < 320; i++) await bas(c, "20.0." + Math.floor(i / 250) + "." + (i % 250));
  await c.zamanlanmis("0 * * * *");
  assert.equal(c.giden.length, 1);
  assert.match(c.giden[0].b, /yaklaşıldı: 320\/400/);
  await c.zamanlanmis("0 * * * *");
  assert.equal(c.giden.length, 1, "aynı uyarı tekrarlanmamalı");
  for (let i = 320; i < 400; i++) await bas(c, "20.0." + Math.floor(i / 250) + "." + (i % 250));
  await c.zamanlanmis("0 * * * *");
  assert.equal(c.giden.length, 2);
  assert.match(c.giden[1].b, /ulaşıldı/);
  c.geri();
});

test("izleme: yüksek hata oranı uyarı verir, az hata vermez", async () => {
  const c = await workerYukle();
  c.ds("hata");
  for (let i = 0; i < 3; i++) await bas(c, "21.1.1." + i);
  await c.zamanlanmis("0 * * * *");
  assert.equal(c.giden.length, 0, "3 hata eşik altında");
  for (let i = 3; i < 7; i++) await bas(c, "21.1.1." + i);
  await c.zamanlanmis("0 * * * *");
  assert.equal(c.giden.length, 1);
  assert.match(c.giden[0].b, /Hata oranı yüksek/);
  c.geri();
});

test("izleme: site açılmazsa uyarı, açıksa sessiz", async () => {
  const c = await workerYukle();
  await c.zamanlanmis("0 * * * *");
  assert.equal(c.giden.length, 0);
  c.site("hata");
  await c.zamanlanmis("0 * * * *");
  assert.equal(c.giden.length, 1);
  assert.match(c.giden[0].b, /Site açılmıyor/);
  c.geri();
});

test("izleme: haftalık özet toplamları ve en çok önerilenleri içerir", async () => {
  const c = await workerYukle();
  const tok = (await bas(c, "22.2.2.2")).j.token;
  await c.cagir({ ev: "qa", token: tok }, { ip: "22.2.2.2" });
  await c.cagir({ ev: "fy", token: tok }, { ip: "22.2.2.2" });
  await c.cagir({ rec: ["Tıp", "Hukuk"], token: tok }, { ip: "22.2.2.2" });
  await c.zamanlanmis("0 6 * * 1");
  assert.equal(c.giden.length, 1);
  const m = c.giden[0].b;
  assert.match(m, /Değerlendirme: 1/);
  assert.match(m, /👍1/);
  assert.match(m, /Tıp \(1\)/);
  assert.match(m, /Hukuk \(1\)/);
  c.geri();
});

test("izleme: kanal tanımlı değilse hata vermeden sessizce günlüğe yazar", async () => {
  const c = await workerYukle();
  delete c.env.TG_TOKEN;
  c.site("hata");
  await c.zamanlanmis("0 * * * *");
  assert.equal(c.giden.length, 0);
  c.geri();
});

test("yazısız başlangıç: hak sayılır, jeton verilir, DeepSeek çağrılmaz; jetonla 2. adım çalışır", async () => {
  const c = await workerYukle();
  let cagri = 0;
  const f = globalThis.fetch;
  const sar = globalThis.fetch;
  globalThis.fetch = async (u, o) => (String(u).includes("deepseek") && cagri++, sar(u, o));
  const x = await c.cagir({ begin: true }, { ip: "30.1.1.1" });
  assert.equal(x.s, 200);
  assert.ok(x.j.token);
  assert.equal(cagri, 0);
  const y = await c.cagir({ step: 2, token: x.j.token, prompt: "Aşağıdaki öğrenci profiline, yazısına ve cevaplarına göre yaz" }, { ip: "30.1.1.1" });
  assert.equal(y.s, 200);
  for (let i = 0; i < 2; i++) await c.cagir({ begin: true }, { ip: "30.1.1.1" });
  const z = await c.cagir({ begin: true }, { ip: "30.1.1.1" });
  assert.equal(z.s, 429, "4. başlangıç IP limitine takılmalı");
  globalThis.fetch = f;
  c.geri();
});

// --- Robot denetimi (Cloudflare Turnstile) ---
const TS = { TURNSTILE_SECRET: "ts-gizli" };
const basCf = (c, ip, cf, n = 1) => c.cagir({ step: n, prompt: P1, cf }, { ip });

test("robot denetimi: gizli anahtar tanımlı değilse kapalıdır (jeton istenmez, Cloudflare'e sorulmaz)", async () => {
  const c = await workerYukle();
  assert.equal((await c.cagir({ begin: true }, { ip: "40.0.0.1" })).s, 200);
  assert.equal((await bas(c, "40.0.0.1")).s, 200);
  assert.equal(c.sv.length, 0);
  c.geri();
});

test("robot denetimi açıkken: jetonsuz, sahte ve çok uzun jetonlu başlangıç reddedilir ve hak yemez", async () => {
  const c = await workerYukle();
  Object.assign(c.env, TS);
  const ip = "40.0.0.2";
  for (const cf of [undefined, "", "sahte", 123, "x".repeat(3000)]) {
    const a = await c.cagir({ begin: true, cf }, { ip }),
      b = await basCf(c, ip, cf);
    assert.equal(a.s, 403);
    assert.equal(a.j.error, "captcha");
    assert.equal(b.s, 403);
    assert.equal(b.j.error, "captcha");
  }
  assert.ok(!c.sv.some((x) => x.response.length > 2048), "çok uzun jeton Cloudflare'e hiç gitmemeli");
  // reddedilenler hak yemedi: 3 hak hâlâ duruyor
  for (let i = 1; i <= 3; i++) assert.equal((await basCf(c, ip, "gecerli-jeton-a" + i)).s, 200);
  assert.equal((await basCf(c, ip, "gecerli-jeton-a4")).s, 429);
  c.geri();
});

test("robot denetimi: gizli anahtar Cloudflare'e gider, jeton tek kullanımlıktır (tekrar oynatılamaz)", async () => {
  const c = await workerYukle();
  Object.assign(c.env, TS);
  assert.equal((await c.cagir({ begin: true, cf: "gecerli-jeton-b1" }, { ip: "40.0.0.3" })).s, 200);
  assert.equal(c.sv[0].secret, "ts-gizli");
  assert.equal(c.sv[0].response, "gecerli-jeton-b1");
  assert.equal(c.sv[0].remoteip, null, "IP gönderilmez (IPv4/IPv6 farkı gerçek öğrenciyi reddetmesin)");
  const tekrar = await c.cagir({ begin: true, cf: "gecerli-jeton-b1" }, { ip: "40.0.0.3" });
  assert.equal(tekrar.s, 403);
  assert.equal(tekrar.j.error, "captcha");
  c.geri();
});

test("robot denetimi yalnızca ilk istekte: ikinci adım ve sayaç istekleri jetonsuz çalışır", async () => {
  const c = await workerYukle();
  Object.assign(c.env, TS);
  const ip = "40.0.0.4",
    x = await basCf(c, ip, "gecerli-jeton-c1");
  assert.equal(x.s, 200);
  const y = await c.cagir({ step: 2, prompt: P2, token: x.j.token }, { ip });
  assert.equal(y.s, 200);
  assert.equal((await c.cagir({ ev: "qa", token: x.j.token }, { ip })).s, 200);
  assert.equal(c.sv.length, 1, "Cloudflare'e yalnızca ilk istekte sorulur");
  c.geri();
});

test("robot denetimi: yönetici oturumu denetimsiz geçer", async () => {
  const c = await workerYukle();
  Object.assign(c.env, TS);
  const ip = "40.0.0.5",
    s = await ses(c, ip);
  assert.ok(s);
  assert.equal((await c.cagir({ begin: true, ses: s }, { ip })).s, 200);
  assert.equal((await c.cagir({ step: 1, prompt: P1, ses: s }, { ip })).s, 200);
  assert.equal(c.sv.length, 0);
  assert.equal((await c.cagir({ begin: true, ses: "1.sahte" }, { ip })).s, 403, "sahte oturum yönetici sayılmaz, jeton ister");
  c.geri();
});

test("robot denetimi: Cloudflare'e ulaşılamazsa güvenli tarafta kalıp reddeder", async () => {
  const c = await workerYukle();
  Object.assign(c.env, TS);
  c.ts("kapali");
  const r = await c.cagir({ begin: true, cf: "gecerli-jeton-d1" }, { ip: "40.0.0.6" });
  assert.equal(r.s, 403);
  assert.equal(r.j.error, "captcha");
  c.ts("ok");
  assert.equal((await c.cagir({ begin: true, cf: "gecerli-jeton-d2" }, { ip: "40.0.0.6" })).s, 200, "ağ düzelince hak yenilenmeden devam eder");
  c.geri();
});
