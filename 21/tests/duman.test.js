// Gerçek tarayıcıda duman testi: sayfa açılıyor mu, sorular çıkıyor mu, sonuç geliyor mu.
// Playwright kurulu değilse bu testler ATLANIR (npm test yine yeşil görünür). Çalıştırmak için bir kez:
//   npm install && npx playwright install chromium   sonra:   npm run duman
const test = require("node:test"),
  assert = require("node:assert/strict"),
  http = require("http"),
  fs = require("fs"),
  path = require("path");
const { siteHazirla, sunucuYukle } = require("./yardimci");
let pw = null;
try {
  pw = require("playwright");
} catch {
  // Playwright kurulu değil: aşağıdaki testler atlanır (bkz. UYARI)
}
if (!pw && process.env.DUMAN_ZORUNLU)
  throw new Error("Playwright kurulu değil ama DUMAN_ZORUNLU=1: tarayıcı testleri atlanamaz. Kur: npm install && npx playwright install chromium");
if (!pw)
  console.warn(
    "\nUYARI: Playwright kurulu değil, tarayıcı (duman) testleri ATLANDI; yeşil sonuç bunları kapsamaz. Kurmak için: npm install && npx playwright install chromium\n"
  );
const API = "https://dau-rehber-api.kermes979.workers.dev";
const CORS = { "access-control-allow-origin": "*", "access-control-allow-headers": "content-type", "access-control-allow-methods": "POST,OPTIONS" };
const MIME = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8" };

async function kur(rza, ayar = {}) {
  const SITE = siteHazirla();
  const srv = http
    .createServer((q, r) => {
      const f = path.join(SITE, q.url == "/" ? "index.html" : q.url.split("?")[0]);
      if (!fs.existsSync(f)) return (r.writeHead(404), r.end());
      r.writeHead(200, { "content-type": MIME[path.extname(f)] || "text/plain" });
      r.end(fs.readFileSync(f));
    })
    .listen(0);
  const b = await pw.chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1280, height: 800 } }),
    cagrilar = [],
    ilkIstekler = []; // her değerlendirmenin ilk isteği (begin veya 1. adım): robot denetimi jetonunu (cf) burada görürüz
  // Cloudflare'in gerçek Turnstile kutusu testte KULLANILMAZ: ağa bağlıdır, localhost'a izin vermez ve test tarayıcısını robot sayabilir.
  // src/ag/robot.js içinde site anahtarı dolu olsa bile sahte kutu hemen jeton verir; böylece testler anahtardan bağımsız çalışır.
  // Sahte kutu gerçeğin bilinen davranışlarını taklit eder: ready() hata verir (gerçeği async/defer'li yüklemede reddeder) ve hazır olduğunu
  // yalnızca adres "onload=<ad>" ile istenmişse o adlı genel fonksiyonu çağırarak bildirir. Böylece yanlış yükleme yöntemi testte de patlar.
  await ctx.route("https://challenges.cloudflare.com/**", (r) => {
    const onload = new URL(r.request().url()).searchParams.get("onload");
    r.fulfill({
      status: 200,
      headers: { "content-type": "text/javascript" },
      body:
        'window.turnstile={ready(){throw new Error("[Cloudflare Turnstile] Remove async/defer from the Turnstile api.js script tag before using turnstile.ready().")},' +
        'render:(e,o)=>{setTimeout(()=>o.callback("gecerli-jeton-test"),5);return "w1"},remove(){}};' +
        (onload ? "setTimeout(()=>window[" + JSON.stringify(onload) + "]&&window[" + JSON.stringify(onload) + "](),0);" : ""),
    });
  });
  await ctx.route(API + "/**", async (r) => {
    const q = r.request(),
      H = { ...CORS, "content-type": "application/json" };
    if (q.method() == "OPTIONS") return r.fulfill({ status: 204, headers: CORS });
    const bd = JSON.parse(q.postData());
    if (ayar.yonetici) {
      // sahte yönetici sunucusu: giriş, istatistik, kayıt listesi (tek sayfa) ve silme
      const y = ayar.yonetici,
        cevap = (d) => r.fulfill({ status: 200, headers: H, body: JSON.stringify(d) });
      if (bd.login) return cevap({ ok: true, ses: "oturum" });
      if (bd.stats) return cevap({ days: [{ day: "2026-12-17", start: 1, people: 1 }], top: [], max: 400 });
      if (bd.kayitlar) return ((y.listeIstekleri = (y.listeIstekleri || 0) + 1), cevap({ items: y.items, next: "" }));
      if (bd.kayitSil)
        return (
          (y.silmeIstekleri = (y.silmeIstekleri || 0) + 1),
          bd.onay === "SIL" ? cevap({ silinen: y.items.length }) : r.fulfill({ status: 400, headers: H, body: "{}" })
        );
    }
    if (bd.puan) (ayar.puanGovdeler = ayar.puanGovdeler || []).push(bd); // testlerin gönderilen istekleri incelemesi için
    if (bd.ev) (ayar.olaylar = ayar.olaylar || []).push(bd);
    if (bd.ev || bd.rec || bd.check) return r.fulfill({ status: 200, headers: H, body: '{"ok":true}' });
    if (bd.puan && ayar.puanHata) {
      ayar.puanIstekSayisi = (ayar.puanIstekSayisi || 0) + 1;
      // sunucuya ulaşılamıyor (ağ hatası) ya da sunucu hata veriyor
      if (ayar.puanHata == "ag") return r.abort("failed");
      return r.fulfill({ status: 500, headers: H, body: '{"error":"server"}' });
    }
    if (bd.puan) {
      // puanlama istekleri gerçek sunucu motoruna gider (Worker'daki ile aynı kod; jeton/limit katmanı burada yok, onu tests/puan.test.js sınar)
      try {
        const y = sunucuYukle().I.islemYap(bd);
        // izinli kayıt açıksa gerçek Worker kayıt numarası da döner (kayıt mantığı tests/kayit.test.js'te sınanır)
        const kid = bd.kayit === true && y.sonuc ? { kid: "20261217-0123456789abcdef" } : {};
        return r.fulfill({ status: 200, headers: H, body: JSON.stringify({ ...y, ...kid, token: "t" }) });
      } catch (e) {
        return r.fulfill({ status: 400, headers: H, body: JSON.stringify({ error: "bad", alan: e && e.hata }) });
      }
    }
    if (bd.begin || bd.step == 1) ilkIstekler.push(bd);
    if (bd.begin) return r.fulfill({ status: 200, headers: H, body: '{"token":"t"}' });
    const p = bd.prompt || "";
    cagrilar.push(p.slice(0, 20));
    const c = p.startsWith("Bir lise")
      ? { v: Array(14).fill(4), g: Array(14).fill(0), avoid: [], ozet: "x", s1: "a", s2: "b" }
      : { v: Array(14).fill(4), avoid: [], ozet: "x" };
    r.fulfill({ status: 200, headers: H, body: JSON.stringify({ content: JSON.stringify(c), token: "t" }) });
  });
  // rza: true = güncel onay sürümü ("4") verilmiş; bir metin verilirse o sürüm saklanmış olur (eski onay denemesi); false = onay yok
  if (rza) await ctx.addInitScript((v) => localStorage.setItem("dr_kvkk", v), rza === true ? "4" : String(rza));
  const pg = await ctx.newPage(),
    hatalar = [];
  pg.on("pageerror", (e) => hatalar.push(e.message));
  await pg.goto("http://localhost:" + srv.address().port + "/");
  return { pg, hatalar, cagrilar, ilkIstekler, ayar, kapat: async () => (await b.close(), srv.close()) };
}
// sonuç gelene kadar çıkan ek soruları (ince soru, Evet/Hayır) cevapla
async function bitir(pg) {
  for (let k = 0; k < 20; k++) {
    await pg.waitForTimeout(450);
    if (await pg.$("#out .card.pk:not(.lst)")) break;
    if (await pg.$("#out .card h2")) {
      const h = await pg.evaluate(() => document.querySelector("#out .card h2").innerText);
      if (/Daha çok bilgi lazım/.test(h)) break;
    }
    if (await pg.$("#cg")) {
      await pg.evaluate(() => {
        document.querySelectorAll("#cg .qb").forEach((q) => q.querySelector("input[value='1']").click());
        document.getElementById("cgb").click();
      });
    } else if (await pg.$("#fg")) {
      await pg.evaluate(() => {
        [...new Set([...document.querySelectorAll("#fg input[type=radio]")].map((x) => x.name))].forEach((n) =>
          document.querySelector(`input[name=${n}]`).click()
        );
        document.getElementById("fgb").click();
      });
    } else if (await pg.$("#sg")) {
      await pg.evaluate(() => {
        [...new Set([...document.querySelectorAll("#sg input[type=radio]")].map((x) => x.name))].forEach((n) =>
          document.querySelector(`input[name=${n}]`).click()
        );
        document.getElementById("sgb").click();
      });
    } else {
      const l = await pg.$("#elw .st:not([style*='none']) label.rd");
      if (l) await l.click();
    }
  }
}
const opt = { skip: !pw && "playwright kurulu değil", timeout: 120000 };

test("duman: sayfa açılır, sorular çıkar, sonuç kartları gelir", opt, async () => {
  const { pg, hatalar, kapat } = await kur(true);
  try {
    await pg.fill("#t", "");
    await pg.click("#go");
    await pg.waitForSelector("#qaw", { timeout: 8000 });
    // her yetenek satırında farklı cevap ver (hepsi aynıysa sistem "yeterli bilgi yok" der)
    await pg.evaluate(() => {
      for (let i = 0; i < 14; i++) {
        const x = document.querySelector(`input[name=sa${i}][value="${i % 5}"]`);
        if (x) x.click();
      }
      document.getElementById("fin").click();
    });
    await bitir(pg);
    assert.ok((await pg.$$("#out .card.pk:not(.lst)")).length >= 1, "sonuç kartı gelmedi");
    const metin = await pg.evaluate(() => document.getElementById("out").innerText);
    assert.ok(!/NaN|undefined|\[object/.test(metin), "sonuçta bozuk metin var");
    assert.deepEqual(hatalar, [], "sayfa hatası");
  } finally {
    await kapat();
  }
});

test("duman: rıza penceresi sayfa açılınca çıkmaz; ilk veri gönderen düğmede çıkar, Esc kapatır, onayla devam eder", opt, async () => {
  const { pg, hatalar, kapat } = await kur(false);
  try {
    assert.equal(await pg.evaluate(() => document.getElementById("kv").classList.contains("on")), false, "açılışta pencere çıkmamalı");
    await pg.click("#go");
    assert.equal(await pg.evaluate(() => document.getElementById("kv").classList.contains("on")), true, "düğmede pencere çıkmalı");
    await pg.keyboard.press("Escape");
    assert.equal(await pg.evaluate(() => document.getElementById("kv").classList.contains("on")), false, "Esc kapatmalı");
    assert.equal(await pg.$("#qaw"), null, "onaysız sorulara geçilmemeli");
    await pg.click("#go");
    await pg.check("#kvx");
    await pg.click("#kvb");
    await pg.waitForSelector("#qaw", { timeout: 8000 }); // onaydan sonra başlatma kendiliğinden sürer
    assert.deepEqual(hatalar, [], "sayfa hatası");
  } finally {
    await kapat();
  }
});

test("duman: eski sürüm onay ('3') geçersizdir; yeni veri akışı için rıza penceresi yeniden çıkar, güncel onay ('4') çıkarmaz", opt, async () => {
  const eski = await kur("3");
  try {
    await eski.pg.click("#go");
    assert.equal(await eski.pg.evaluate(() => document.getElementById("kv").classList.contains("on")), true, "eski onayla pencere yeniden çıkmalı");
    assert.equal(await eski.pg.$("#qaw"), null, "yeniden onay verilmeden sorulara geçilmemeli");
  } finally {
    await eski.kapat();
  }
  const guncel = await kur(true);
  try {
    await guncel.pg.click("#go");
    await guncel.pg.waitForSelector("#qaw", { timeout: 8000 });
    assert.equal(await guncel.pg.evaluate(() => document.getElementById("kv").classList.contains("on")), false, "güncel onayla pencere çıkmamalı");
  } finally {
    await guncel.kapat();
  }
});

test("duman: bütün cevaplar aynıysa uyarı çıkar; net kaçınma bildirilmişse engellenmez", opt, async () => {
  for (const kacin of [false, true]) {
    const { pg, kapat } = await kur(true);
    try {
      await pg.fill("#t", "");
      await pg.click("#go");
      await pg.waitForSelector("#qaw", { timeout: 8000 });
      await pg.evaluate((kacin) => {
        for (let i = 0; i < 14; i++) document.querySelector(`input[name=sa${i}][value="2"]`).click();
        if (kacin) document.querySelector("input[name=av]").click();
        document.getElementById("fin").click();
      }, kacin);
      await bitir(pg);
      const uyari = /Daha çok bilgi lazım/.test(await pg.evaluate(() => document.getElementById("out").innerText));
      assert.equal(uyari, !kacin, kacin ? "kaçınma bildirilmişken engellenmemeli" : "hepsi aynıyken uyarı çıkmalı");
    } finally {
      await kapat();
    }
  }
});

test("duman: son adım düğmesi boşken 'Geç', yazılınca 'Devam' der", opt, async () => {
  const { pg, kapat } = await kur(true);
  try {
    await pg.fill("#t", "");
    await pg.click("#go");
    await pg.waitForSelector("#qaw", { timeout: 8000 });
    assert.equal(await pg.evaluate(() => document.getElementById("fin").textContent), "Geç");
    await pg.evaluate(() => {
      const t = document.getElementById("oq0");
      t.value = "Bilgisayarlarla uğraşmayı seviyorum";
      t.dispatchEvent(new Event("input", { bubbles: true }));
    });
    assert.equal(await pg.evaluate(() => document.getElementById("fin").textContent), "Devam");
  } finally {
    await kapat();
  }
});

test("duman: ince sorularda seçime ikinci kez dokunmak seçimi kaldırır; hiçbiri zorunlu değildir", opt, async () => {
  const { pg, hatalar, kapat } = await kur(true);
  try {
    await pg.fill("#t", "");
    await pg.click("#go");
    await pg.waitForSelector("#qaw", { timeout: 8000 });
    await pg.evaluate(() => {
      for (let i = 0; i < 14; i++) document.querySelector(`input[name=sa${i}][value="${i % 5}"]`).click();
      document.getElementById("fin").click();
    });
    for (let k = 0; k < 20 && !(await pg.$("#fg")); k++) {
      await pg.waitForTimeout(450);
      if (await pg.$("#cg")) {
        await pg.evaluate(() => {
          document.querySelectorAll("#cg .qb").forEach((q) => q.querySelector("input[value='1']").click());
          document.getElementById("cgb").click();
        });
      } else {
        const l = await pg.$("#elw .st:not([style*='none']) label.rd");
        if (l) await l.click();
      }
    }
    assert.ok(await pg.$("#fg"), "ince sorular çıkmadı");
    const ilk = await pg.$("#fg input[type=radio]");
    await ilk.click();
    assert.equal(await ilk.isChecked(), true);
    await ilk.click();
    assert.equal(await ilk.isChecked(), false, "ikinci dokunuş seçimi kaldırmalı");
    await pg.click("#fgb"); // hiçbir şey seçmeden devam
    await pg.waitForTimeout(1500);
    assert.equal(await pg.$("#fg"), null, "boş bırakınca da devam etmeli");
    assert.deepEqual(hatalar, [], "sayfa hatası");
  } finally {
    await kapat();
  }
});

test("duman: sonuçtan sonra cevapları düzenle: değişiklik yoksa eski sonuç aynen döner, değişirse Tekrar hesapla yapay zekâsız çalışır", opt, async () => {
  const { pg, hatalar, cagrilar, kapat } = await kur(true);
  try {
    await pg.fill("#t", "");
    await pg.click("#go");
    await pg.waitForSelector("#qaw", { timeout: 8000 });
    await pg.evaluate(() => {
      [4, 1, 3, 2, 4, 0, 3, 4, 2, 3, 3, 2, 4, 3].forEach((v, i) => document.querySelector(`input[name=sa${i}][value="${v}"]`).click());
      document.getElementById("fin").click();
    });
    for (let k = 0; k < 24 && !(await pg.$("#edbar")); k++) {
      await pg.waitForTimeout(450);
      if (await pg.$("#cg")) {
        await pg.evaluate(() => {
          document.querySelectorAll("#cg .qb").forEach((q) => q.querySelector("input[value='1']").click());
          document.getElementById("cgb").click();
        });
      } else if (await pg.$("#fg")) {
        await pg.evaluate(() => {
          [...new Set([...document.querySelectorAll("#fg input[type=radio]")].map((x) => x.name))].forEach((n) =>
            document.querySelector(`input[name=${n}]`).click()
          );
          document.getElementById("fgb").click();
        });
      } else if (await pg.$("#sg")) {
        await pg.evaluate(() => {
          [...new Set([...document.querySelectorAll("#sg input[type=radio]")].map((x) => x.name))].forEach((n) =>
            document.querySelector(`input[name=${n}]`).click()
          );
          document.getElementById("sgb").click();
        });
      } else {
        for (const l of await pg.$$("#elw .st:not([style*='none']) label.rd")) if (await l.isVisible()) await l.click();
      }
    }
    await pg.waitForTimeout(1200);
    assert.ok(await pg.$("#edbtn"), "Cevaplarımı düzenle düğmesi yok");
    const ilk = await pg.evaluate(() => document.getElementById("out").innerHTML),
      cagri0 = cagrilar.length;
    const sona = async () => {
      for (let k = 0; k < 30; k++) {
        if (await (await pg.$("#fin")).isVisible()) return;
        const gorunen = async (sel) => {
          for (const h of await pg.$$(sel)) if (await h.isVisible()) return h;
          return null;
        };
        const nx = await gorunen("#qaw [data-go=next]");
        if (nx) await nx.click();
        else {
          const l = await gorunen("#qaw label.rd");
          if (l) await l.click();
        }
        await pg.waitForTimeout(300);
      }
    };
    await pg.click("#edbtn");
    assert.equal(await pg.evaluate(() => document.querySelector("input[name=sa5][value='0']").checked), true, "cevaplar dolu gelmeli");
    await sona();
    assert.equal(await pg.textContent("#fin"), "Sonuçlara dön");
    await pg.click("#fin");
    await pg.waitForTimeout(400);
    assert.equal(await pg.evaluate(() => document.getElementById("out").innerHTML), ilk, "değişiklik yokken sonuç aynı kalmalı");
    assert.equal(cagrilar.length, cagri0, "hiç yapay zekâ çağrısı olmamalı");
    await pg.click("#edbtn");
    await pg.evaluate(() => {
      document.querySelector("input[name=sa5][value='4']").click();
      document.querySelector("input[name=sa0][value='4']").click();
    });
    await sona();
    assert.equal(await pg.textContent("#fin"), "Tekrar hesapla");
    await pg.click("#fin");
    await pg.waitForTimeout(2500);
    assert.equal(cagrilar.length, cagri0, "Tekrar hesapla yapay zekâ çağırmamalı");
    assert.ok(await pg.$("#rfbtn"), "Açıklamaları yenile düğmesi çıkmalı");
    assert.deepEqual(hatalar, [], "sayfa hatası");
  } finally {
    await kapat();
  }
});

test("duman: senaryo adımı çıkar, çoktan seçmelidir, seçime ikinci dokunuş kaldırır, boş bırakılıp devam edilebilir", opt, async () => {
  const { pg, hatalar, kapat } = await kur(true);
  try {
    await pg.fill("#t", "");
    await pg.click("#go");
    await pg.waitForSelector("#qaw", { timeout: 8000 });
    await pg.evaluate(() => {
      for (let i = 0; i < 14; i++) document.querySelector(`input[name=sa${i}][value="${i % 5}"]`).click();
      document.getElementById("fin").click();
    });
    for (let k = 0; k < 30 && !(await pg.$("#sg")); k++) {
      await pg.waitForTimeout(450);
      if (await pg.$("#cg")) {
        await pg.evaluate(() => {
          document.querySelectorAll("#cg .qb").forEach((q) => q.querySelector("input[value='1']").click());
          document.getElementById("cgb").click();
        });
      } else if (await pg.$("#fg")) {
        await pg.evaluate(() => {
          [...new Set([...document.querySelectorAll("#fg input[type=radio]")].map((x) => x.name))].forEach((n) =>
            document.querySelector(`input[name=${n}]`).click()
          );
          document.getElementById("fgb").click();
        });
      } else {
        const l = await pg.$("#elw .st:not([style*='none']) label.rd");
        if (l) await l.click();
      }
    }
    assert.ok(await pg.$("#sg"), "senaryo adımı çıkmadı");
    const sayi = await pg.evaluate(() => new Set([...document.querySelectorAll("#sg input[type=radio]")].map((x) => x.name)).size);
    assert.ok(sayi >= 1 && sayi <= 8, "senaryo sayısı makul: " + sayi);
    const ilk = await pg.$("#sg input[type=radio]");
    await ilk.click();
    assert.equal(await ilk.isChecked(), true);
    await ilk.click();
    assert.equal(await ilk.isChecked(), false, "ikinci dokunuş seçimi kaldırmalı");
    await pg.click("#sgb");
    await pg.waitForTimeout(1500);
    assert.equal(await pg.$("#sg"), null, "boş bırakınca da devam etmeli");
    assert.deepEqual(hatalar, [], "sayfa hatası");
  } finally {
    await kapat();
  }
});

test("duman: hiçbir şey seçmeden geçen öğrenci Hızlı modda kalır, 'Detaylı sorulara geç' düğmesi çıkar; yazılı senaryo kutusu yoktur", opt, async () => {
  const { pg, hatalar, kapat } = await kur(true);
  try {
    await pg.fill("#t", "");
    await pg.click("#go");
    await pg.waitForSelector("#qaw", { timeout: 8000 });
    assert.equal(await pg.$("#sc0"), null, "eski yazılı senaryo kutusu kalkmış olmalı");
    assert.ok(await pg.$("#oq0"), "tek 'Eklemek istediğin' kutusu kalmalı");
    await pg.evaluate(() => document.getElementById("fin").click());
    await pg.waitForSelector("#gdet", { timeout: 8000 });
    assert.equal(await pg.getAttribute("#qmq", "aria-pressed"), "true", "hızlı modda kalmalı");
    await pg.evaluate(() => document.getElementById("gdet").click());
    await pg.waitForTimeout(500);
    assert.equal(await pg.getAttribute("#qmd", "aria-pressed"), "true", "düğmeyle detaylıya geçmeli");
    assert.deepEqual(hatalar, [], "sayfa hatası");
  } finally {
    await kapat();
  }
});

test(
  "duman: 'zamanın nasıl geçtiğini anlamadığın işler' adımında gizlenen seçenekler gerçekten görünmez olur; Hepsini göster hepsini geri getirir",
  opt,
  async () => {
    const { pg, hatalar, kapat } = await kur(true);
    try {
      await pg.fill("#t", "");
      await pg.click("#go");
      await pg.waitForSelector("#qaw", { timeout: 8000 });
      await pg.click("#qmd");
      await pg.evaluate(() => {
        for (const i of [0, 5, 7]) document.querySelector(`input[name=sa${i}][value="0"]`).click(); // sayısal, teknoloji, bilim: "hiç"
      });
      for (let k = 0; k < 30; k++) {
        if (await pg.evaluate(() => !![...document.querySelectorAll("#qaw .st")].find((s) => !s.hidden && s.offsetParent && s.querySelector("input[name=ch]"))))
          break;
        await pg.evaluate(() => {
          const st = [...document.querySelectorAll("#qaw .st")].find((s) => !s.hidden && s.offsetParent),
            g = st && st.querySelector("[data-go=next]");
          g && g.click();
        });
        await pg.waitForTimeout(200);
      }
      await pg.waitForTimeout(400);
      const sayim = () =>
        pg.evaluate(() => {
          const l = [...document.querySelectorAll("#qaw input[name=ch]")].map((i) => i.closest("label"));
          return { hepsi: l.length, gorunen: l.filter((x) => x.offsetParent).length, isaretliGizli: l.filter((x) => x.hidden).length };
        });
      const once = await sayim();
      assert.ok(once.isaretliGizli > 0, "bazı seçenekler gizlenmeli");
      assert.equal(once.gorunen, once.hepsi - once.isaretliGizli, "gizli işaretli seçenekler ekranda da görünmemeli");
      await pg.click("#chd .adall");
      await pg.waitForTimeout(300);
      const sonra = await sayim();
      assert.equal(sonra.gorunen, sonra.hepsi, "Hepsini göster hepsini geri getirmeli");
      assert.deepEqual(hatalar, [], "sayfa hatası");
    } finally {
      await kapat();
    }
  }
);

test("duman: robot denetimi: site anahtarı doluysa ilk istek jeton taşır (boşsa taşımaz); kutu işi bitince gizlenir", opt, async () => {
  const anahtarVar = /SITE_ANAHTARI = "[^"]+"/.test(fs.readFileSync(path.join(__dirname, "../src/ag/robot.js"), "utf8"));
  const yazi = "Küçüklükten beri bilgisayarlarla uğraşmayı seviyorum, programlama yapıp küçük oyunlar yazıyorum ve robotlar ilgimi çekiyor.";
  for (const metin of ["", yazi]) {
    const { pg, hatalar, ilkIstekler, kapat } = await kur(true);
    try {
      await pg.fill("#t", metin);
      await pg.click("#go");
      await pg.waitForSelector("#qaw", { timeout: 8000 });
      assert.equal(ilkIstekler.length, 1, "ilk istek tam bir kez gitmeli (" + (metin ? "yazılı" : "yazısız") + " mod)");
      assert.equal(ilkIstekler[0].cf, anahtarVar ? "gecerli-jeton-test" : "", "jeton yalnızca site anahtarı doluyken gönderilir");
      assert.equal(await pg.evaluate(() => document.getElementById("cf-kutu").hidden), true, "kutu işi bitince gizli olmalı");
      assert.deepEqual(hatalar, [], "sayfa hatası");
    } finally {
      await kapat();
    }
  }
});

test(
  "duman: puanlama sunucusuna ulaşılamazsa cevaplar kaybolmaz, 'Tekrar dene' çıkar, tarayıcıda yedek hesap yapılmaz; sunucu dönünce aynı cevaplarla sonuç gelir",
  opt,
  async () => {
    const ayar = { puanHata: "ag" };
    const { pg, hatalar, kapat } = await kur(true, ayar);
    try {
      await pg.fill("#t", "");
      await pg.click("#go");
      await pg.waitForSelector("#qaw", { timeout: 8000 });
      await pg.evaluate(() => {
        for (let i = 0; i < 14; i++) document.querySelector(`input[name=sa${i}][value="${i % 5}"]`).click();
        document.getElementById("fin").click();
      });
      const tekrar = () => pg.waitForSelector(".tkrdene", { state: "attached", timeout: 10000 });
      await tekrar();
      assert.equal((await pg.$$("#out .card.pk:not(.lst)")).length, 0, "sunucu yokken tarayıcıda sonuç hesaplanmamalı");
      const isaretli = await pg.evaluate(() => document.querySelectorAll("#qaw input:checked").length);
      assert.ok(isaretli >= 14, "cevaplar silinmemeli");
      const ileti = await pg.evaluate(() => document.getElementById("msg").innerText);
      assert.match(ileti, /Cevapların silinmedi/);
      assert.match(ileti, /ulaşılamadı|bağlanılamadı/);
      // ikinci deneme de başarısız (bu kez sunucu hata veriyor): yine aynı ekran, cevaplar yerinde
      ayar.puanHata = "500";
      await pg.evaluate(() => document.querySelector(".tkrdene").click());
      await pg.waitForFunction(() => /Bir sorun oluştu/.test(document.getElementById("msg").innerText), null, { timeout: 10000 });
      await tekrar();
      assert.equal((await pg.$$("#out .card.pk:not(.lst)")).length, 0);
      assert.ok(ayar.puanIstekSayisi >= 2, "her denemede istek yeniden gönderilmeli");
      // sunucu geri geldi: aynı cevaplarla sonuç gelir
      ayar.puanHata = null;
      await pg.evaluate(() => document.querySelector(".tkrdene").click());
      await bitir(pg);
      assert.ok((await pg.$$("#out .card.pk:not(.lst)")).length >= 1, "sunucu dönünce sonuç gelmeli");
      assert.deepEqual(hatalar, [], "sayfa hatası");
    } finally {
      await kapat();
    }
  }
);

test("duman: sihirbaz adım kararı sunucudan gelir; sunucuya ulaşılamazsa hiçbir seçenek gizlenmez ve soru atlanmaz", opt, async () => {
  const ayar = { puanHata: "ag" };
  const { pg, hatalar, kapat } = await kur(true, ayar);
  try {
    await pg.fill("#t", "");
    await pg.click("#go");
    await pg.waitForSelector("#qaw", { timeout: 8000 });
    await pg.click("#qmd");
    await pg.evaluate(() => {
      for (const i of [0, 5, 7]) document.querySelector(`input[name=sa${i}][value="0"]`).click();
    });
    for (let k = 0; k < 30; k++) {
      if (await pg.evaluate(() => !![...document.querySelectorAll("#qaw .st")].find((s) => !s.hidden && s.offsetParent && s.querySelector("input[name=ch]"))))
        break;
      await pg.evaluate(() => {
        const st = [...document.querySelectorAll("#qaw .st")].find((s) => !s.hidden && s.offsetParent),
          g = st && st.querySelector("[data-go=next]");
        g && g.click();
      });
      await pg.waitForTimeout(200);
    }
    await pg.waitForTimeout(400);
    const sayim = await pg.evaluate(() => {
      const l = [...document.querySelectorAll("#qaw input[name=ch]")].map((i) => i.closest("label"));
      return { hepsi: l.length, gorunen: l.filter((x) => x.offsetParent).length, gizli: l.filter((x) => x.hidden).length };
    });
    assert.ok(sayim.hepsi > 0, "seçim adımına ulaşılmalı");
    assert.equal(sayim.gizli, 0, "sunucu yokken seçenek gizlenmemeli");
    assert.equal(sayim.gorunen, sayim.hepsi, "bütün seçenekler görünmeli");
    assert.ok(ayar.puanIstekSayisi >= 1, "adım kararı sunucudan istenmeli");
    assert.deepEqual(hatalar, [], "sayfa hatası");
  } finally {
    await kapat();
  }
});

test("duman: kayıt kutusu işaretsiz başlar; 'Kabul ediyorum' ile saklanır, sonradan kaldırılınca silinir, onaysız kapatılırsa saklanmaz", opt, async () => {
  const kayit = (pg) => pg.evaluate(() => localStorage.getItem("dr_kayit"));
  const { pg, hatalar, kapat } = await kur(false);
  try {
    await pg.click("#go");
    assert.equal(await pg.isChecked("#kvy"), false, "kayıt kutusu işaretsiz başlamalı");
    await pg.check("#kvy");
    await pg.keyboard.press("Escape"); // ana onay verilmeden kapatıldı
    assert.equal(await kayit(pg), null, "ana onay yokken kayıt izni saklanmamalı");
    await pg.click("#go");
    assert.equal(await pg.isChecked("#kvy"), false, "kapatılınca işaret kalmamalı");
    await pg.check("#kvy");
    await pg.check("#kvx");
    await pg.click("#kvb");
    await pg.waitForSelector("#qaw", { timeout: 8000 });
    assert.equal(await kayit(pg), "4", "kabulle birlikte saklanmalı");
    await pg.evaluate(() => document.getElementById("kva").click()); // aydınlatma metnini yeniden aç
    assert.equal(await pg.isChecked("#kvy"), true);
    await pg.uncheck("#kvy");
    assert.equal(await kayit(pg), null, "kutu kaldırılınca hemen silinmeli");
    await pg.check("#kvy");
    assert.equal(await kayit(pg), "4");
    assert.deepEqual(hatalar, [], "sayfa hatası");
  } finally {
    await kapat();
  }
});

test("duman: kayıt izni varsa sonuç isteği 'kayit' taşır ve geri bildirim kayıt numarasıyla gider; izin yoksa ikisi de gitmez", opt, async () => {
  const tamamla = async (pg) => {
    await pg.click("#go");
    await pg.waitForSelector("#qaw", { timeout: 8000 });
    await pg.evaluate(() => {
      for (let i = 0; i < 14; i++) {
        const x = document.querySelector(`input[name=sa${i}][value="${i % 5}"]`);
        if (x) x.click();
      }
      document.getElementById("fin").click();
    });
    await bitir(pg);
    await pg.waitForSelector("#fbc .fbb", { timeout: 8000 });
  };
  const izinli = await kur(true);
  try {
    await izinli.pg.evaluate(() => localStorage.setItem("dr_kayit", "4"));
    await tamamla(izinli.pg);
    const s = izinli.ayar.puanGovdeler.filter((b) => b.islem == "sonuc");
    assert.ok(s.length && s.every((b) => b.kayit === true), "her sonuç isteğinde kayit: true olmalı");
    assert.match(await izinli.pg.evaluate(() => document.getElementById("fbc").innerText), /saklanır/);
    await izinli.pg.click('#fbc .fbb[data-f="fn"]');
    await izinli.pg.waitForTimeout(200);
    const e = izinli.ayar.olaylar.filter((b) => b.ev == "fn");
    assert.equal(e.length, 1);
    assert.equal(e[0].kid, "20261217-0123456789abcdef");
    assert.deepEqual(izinli.hatalar, [], "sayfa hatası");
  } finally {
    await izinli.kapat();
  }
  const izinsiz = await kur(true);
  try {
    await tamamla(izinsiz.pg);
    assert.ok(izinsiz.ayar.puanGovdeler.length > 0);
    assert.ok(
      izinsiz.ayar.puanGovdeler.every((b) => !("kayit" in b)),
      "izin yokken kayit alanı hiç gitmemeli"
    );
    assert.match(await izinsiz.pg.evaluate(() => document.getElementById("fbc").innerText), /gönderilmez/);
    await izinsiz.pg.click('#fbc .fbb[data-f="fy"]');
    await izinsiz.pg.waitForTimeout(200);
    assert.ok(izinsiz.ayar.olaylar.filter((b) => b.ev == "fy").every((b) => !("kid" in b)));
  } finally {
    await izinsiz.kapat();
  }
});

test("duman: yönetici paneli: kayıtlar yüklenir, doğruluk tablosu görünür, silme iki adımlıdır ve yazı eklentileri kaçışlanır", opt, async () => {
  const items = [
    {
      id: "20261217-aaaaaaaaaaaaaaaa",
      d: "2026-12-17",
      g: { kimlik: { u: "TC", lv: "LO", pt: "SAY", sr: 12345 } },
      p: { v: [8, 2, 3, 4, 5, 6, 7, 8, 9, 1, 2, 3, 4, 5], k: "11111111111111", a: [] },
      o: [
        ["RekreasyonL", 71.2, "Uyumlu"],
        ["<img src=x onerror=alert(1)>", 60, "x"],
      ],
      f: "n",
    },
    {
      id: "20261216-bbbbbbbbbbbbbbbb",
      d: "2026-12-16",
      g: { kimlik: { u: "<b>TC</b>", lv: "L", pt: "EA", sr: 0 } },
      p: { v: [1, 2, 3, 4, 5, 6, 7, 8, 9, 1, 2, 3, 4, 5], k: "11111111111111", a: [] },
      o: [["RekreasyonL", 80, "Çok uyumlu"]],
      f: "y",
      tk: 1,
    },
  ];
  const { pg, ayar, hatalar, kapat } = await kur(true, { yonetici: { items } });
  try {
    await pg.evaluate(() => document.getElementById("ow").click());
    await pg.fill("#pw", "sifre");
    await pg.click("#pws");
    await pg.waitForSelector("#kytyukle", { timeout: 8000 });
    await pg.click("#kytyukle");
    await pg.waitForSelector("#kytic table", { timeout: 8000 });
    const metin = await pg.evaluate(() => document.getElementById("kytic").innerText);
    assert.match(metin, /2 kayıt yüklendi/);
    assert.match(metin, /Geri bildirim veren: 2 \(uydu 1, kısmen 0, uymadı 1\)/);
    assert.match(metin, /Rekreasyon/);
    assert.equal(await pg.evaluate(() => !!document.querySelector("#kytic img")), false, "kayıttaki yazılar HTML olarak yorumlanmamalı");
    assert.match(metin, /<b>TC<\/b>/, "etiket yazısı olduğu gibi (metin olarak) görünmeli");
    assert.match(metin, /<img src=x onerror=alert\(1\)>/, "olduğu gibi (metin olarak) görünmeli");
    await pg.click("#kytsil");
    assert.match(await pg.evaluate(() => document.getElementById("kytsil").innerText), /Emin misin/);
    assert.equal(ayar.yonetici.silmeIstekleri || 0, 0, "ilk tıklamada silinmemeli");
    await pg.click("#kytsil");
    await pg.waitForFunction(() => /kayıt silindi/.test(document.getElementById("kytic").innerText), null, { timeout: 8000 });
    assert.equal(ayar.yonetici.silmeIstekleri, 1);
    assert.deepEqual(hatalar, [], "sayfa hatası");
  } finally {
    await kapat();
  }
});
