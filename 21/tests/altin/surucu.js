// Altın kayıt sürücüsü: personalar.json'daki her öğrenci profilini gerçek tarayıcıda (Playwright) siteye girer ve ekrandaki sonucu kaydeder.
// Amaç: puanlama sunucuya taşınırken öğrencinin gördüğü sonuç, sorulan ek sorular ve sıra DEĞİŞMESİN. Yapay zekâ cevapları profil dosyasındaki sabit değerlerdir.
// Bu dosya yalnızca sürücüdür; kaydı oluşturan/karşılaştıran komut: tests/altin/kayit.js
const http = require("http"),
  fs = require("fs"),
  path = require("path"),
  crypto = require("crypto");
const { siteHazirla, sunucuYukle } = require("../yardimci");
const { mulberry32 } = require("./uret");

const API = "https://dau-rehber-api.kermes979.workers.dev";
const CORS = { "access-control-allow-origin": "*", "access-control-allow-headers": "content-type", "access-control-allow-methods": "POST,OPTIONS" };
const MIME = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8" };
const sha = (s) => crypto.createHash("sha1").update(String(s)).digest("hex").slice(0, 12);

// Sonuç ekranından gürültüyü (zamana, rastgeleliğe bağlı kısımlar) ayıklar. Şimdilik ayıklanacak bir şey yok; ileride gerekirse burada eklenir.
const sadelestir = (h) => String(h).replace(/\s+/g, " ").trim();

async function sunucuKur() {
  const SITE = siteHazirla();
  const srv = http
    .createServer((q, r) => {
      const f = path.join(SITE, q.url == "/" ? "index.html" : q.url.split("?")[0]);
      if (!fs.existsSync(f)) return (r.writeHead(404), r.end());
      r.writeHead(200, { "content-type": MIME[path.extname(f)] || "text/plain" });
      r.end(fs.readFileSync(f));
    })
    .listen(0);
  return srv;
}

// Sayfa içinde çalışan yardımcılar (tarayıcı tarafı)
const SAYFA = {
  // formu doldurur
  formDoldur: (P) => {
    const set = (id, v) => {
      const e = document.getElementById(id);
      if (e) e.value = v;
    };
    set("u", P.u);
    set("s", P.s);
    set("t", P.t);
    if (P.pt) {
      set("pt", P.pt);
      set("pn", P.pn);
      if (P.sr) set("sr", P.sr);
    }
    P.wants.forEach((id, i) => set(i ? "d2" : "d", id));
    return { d: document.getElementById("d").value, d2: document.getElementById("d2").value };
  },
  // sihirbazı doldurur (doğrudan DOM; adım adım gezmeden)
  sihirbazDoldur: (P) => {
    const tikla = (sel) => {
      const e = document.querySelector(sel);
      if (e && !e.checked) e.click();
      return !!e;
    };
    const hizliAc = (hizli) => document.getElementById(hizli ? "qmq" : "qmd") && document.getElementById(hizli ? "qmq" : "qmd").click();
    hizliAc(P.hizli);
    const QUICK = [0, 1, 2, 3, 5];
    P.al.forEach((a) => tikla(`input[name=al][value="${a}"]`));
    P.sa.forEach((v, i) => v != null && tikla(`input[name=sa${i}][value="${v}"]`));
    P.ab.forEach((v, i) => v != null && (!P.hizli || QUICK.includes(i)) && tikla(`input[name=ab${i}][value="${v}"]`));
    P.ch.forEach((c) => tikla(`input[name=ch][value="${c}"]`));
    P.av.forEach((c) => tikla(`input[name=av][value="${c}"]`));
    if (!P.hizli) {
      if (P.hd != null) tikla(`input[name=hd][value="${P.hd}"]`);
      Object.keys(P.dqm).forEach((g) => P.dqm[g].forEach((c) => tikla(`input[name=dqm${g}][value="${c}"]`)));
      Object.keys(P.dq).forEach((k) => tikla(`input[name=dq${k}][value="${P.dq[k]}"]`));
    }
    if (P.oq0) document.getElementById("oq0").value = P.oq0;
    document.getElementById("fin").click();
  },
  // ekranda hangi aşamada olduğumuzu bulur: sonuc | cg | fg | sg | el | yetersiz | hata | null
  durum: () => {
    const gorunur = (e) => e && e.style.display != "none" && !e.hasAttribute("data-bitti");
    const out = document.getElementById("out");
    if (out && out.style.display != "none" && out.querySelector(".card.pk:not(.lst)")) return "sonuc";
    const h = out && out.querySelector(".card h2");
    if (h && /Daha çok bilgi lazım/.test(h.innerText)) return "yetersiz";
    for (const [id, ad] of [
      ["cg", "cg"],
      ["fg", "fg"],
      ["sg", "sg"],
      ["el", "el"],
    ]) {
      const e = document.getElementById(id);
      if (gorunur(e)) return ad;
    }
    const m = document.getElementById("msg");
    if (m && m.querySelector(".err")) return "hata";
    return null;
  },
};

// Kapı sorularını sabit kurala göre cevaplar. Cevap kuralı yalnızca profilin tohumuna ve soru sırasına bağlıdır (soru metnine değil), böylece
// yeni kodda aynı sorular aynı sırayla gelirse aynı cevaplar verilir; sorular farklı gelirse sonuç zaten farklı çıkar ve test bunu yakalar.
async function kapiYanit(pg, tur, rng) {
  return pg.evaluate(
    ([tur, tohumlar]) => {
      const e = document.getElementById(tur);
      const metin = e.innerText;
      let n = 0;
      const sec = (ad, secenek) => {
        const hepsi = [...document.querySelectorAll(`#${tur} input[name=${ad}]`)];
        if (!hepsi.length) return;
        const i = secenek(hepsi.length);
        hepsi[Math.min(i, hepsi.length - 1)].click();
        n++;
      };
      const adlar = [...new Set([...document.querySelectorAll(`#${tur} input[type=radio]`)].map((x) => x.name))];
      adlar.forEach((ad, k) => sec(ad, (L) => (tur == "el" ? (tohumlar[k % tohumlar.length] < 0.3 ? 1 : 0) : Math.floor(tohumlar[k % tohumlar.length] * L))));
      e.setAttribute("data-bitti", "1");
      const dugme = { cg: "cgb", fg: "fgb", sg: "sgb", el: "fin2" }[tur];
      document.getElementById(dugme).click();
      return { metin, n, adlar };
    },
    [tur, Array.from({ length: 16 }, () => rng())]
  );
}

async function bekle(pg, kosul, ms = 20000) {
  const t0 = Date.now();
  for (;;) {
    const d = await pg.evaluate(kosul);
    if (d) return d;
    if (Date.now() - t0 > ms) return null;
    await pg.waitForTimeout(25);
  }
}

async function sonucuAl(pg, ayrinti, ad) {
  const out = await pg.evaluate(() => {
    const o = document.getElementById("out");
    return {
      html: o.innerHTML,
      kartlar: [...o.querySelectorAll(".card.pk:not(.lst)")].map((c) => c.querySelector("h2") && c.querySelector("h2").innerText),
      liste: [...o.querySelectorAll(".card.lst h2, .card.lst li")].slice(0, 60).map((x) => x.innerText.slice(0, 80)),
      yuzdeler: [...o.querySelectorAll(".card.pk .sc, .card.pk .pct, .card.pk .big")].map((x) => x.innerText).slice(0, 40),
    };
  });
  const h = sadelestir(out.html);
  if (ayrinti) fs.writeFileSync(path.join(ayrinti, ad + ".html"), h);
  return { hash: sha(h), uzunluk: h.length, kartlar: out.kartlar, liste: out.liste.length, ilk: out.liste.slice(0, 6) };
}

// Bir profilin tüm akışını çalıştırır; kayıt nesnesi döner.
async function profilCalistir(ctx, srv, P, secenek = {}) {
  const pg = await ctx.newPage(),
    kayit = { no: P.no, kapilar: [], istemler: [], hatalar: [] },
    ayr = secenek.ayrinti || null;
  const rng = mulberry32(P.gtohum);
  pg.on("pageerror", (e) => kayit.hatalar.push(String(e.message).slice(0, 200)));
  await pg.route(API + "/**", async (r) => {
    const q = r.request(),
      H = { ...CORS, "content-type": "application/json" };
    if (q.method() == "OPTIONS") return r.fulfill({ status: 204, headers: CORS });
    const bd = JSON.parse(q.postData());
    if (bd.ev || bd.rec || bd.check) return r.fulfill({ status: 200, headers: H, body: '{"ok":true}' });
    if (bd.puan) {
      // puanlama istekleri gerçek sunucu motoruna gider (Worker'daki ile aynı kod; yalnız jeton/limit katmanı yoktur)
      try {
        return r.fulfill({ status: 200, headers: H, body: JSON.stringify({ ...sunucuYukle().I.islemYap(bd), token: "t" }) });
      } catch (e) {
        return r.fulfill({ status: 400, headers: H, body: JSON.stringify({ error: "bad", alan: e && e.hata }) });
      }
    }
    if (bd.begin) return r.fulfill({ status: 200, headers: H, body: '{"token":"t"}' });
    const p = bd.prompt || "";
    kayit.istemler.push({ bas: p.slice(0, 18), hash: sha(p), uz: p.length });
    if (ayr) fs.writeFileSync(path.join(ayr, P.no + "-istem" + kayit.istemler.length + ".txt"), p);
    let c;
    if (p.startsWith("Bir lise")) c = P.ai.pr1;
    else if (p.startsWith("Öğrencinin ilk profili:")) c = P.ai.r2;
    else c = { p: [], kars: "", y: [] };
    r.fulfill({ status: 200, headers: H, body: JSON.stringify({ content: JSON.stringify(c), token: "t" }) });
  });
  try {
    await pg.goto("http://localhost:" + srv.address().port + "/");
    const f = await pg.evaluate(SAYFA.formDoldur, P);
    kayit.form = f;
    await pg.click("#go");
    if (!(await bekle(pg, () => !!document.getElementById("qaw"), 15000))) {
      kayit.hatalar.push("sihirbaz açılmadı: " + (await pg.evaluate(() => (document.getElementById("msg") || {}).innerText || "")));
      return kayit;
    }
    await pg.evaluate(SAYFA.sihirbazDoldur, P);
    // kapıları cevapla
    let sonDurum = null;
    for (let k = 0; k < 14; k++) {
      sonDurum = await bekle(pg, SAYFA.durum, 20000);
      if (!sonDurum || sonDurum == "sonuc" || sonDurum == "yetersiz" || sonDurum == "hata") break;
      const y = await kapiYanit(pg, sonDurum, rng);
      kayit.kapilar.push({ tur: sonDurum, hash: sha(y.metin), n: y.n });
      if (ayr) fs.writeFileSync(path.join(ayr, P.no + "-kapi" + kayit.kapilar.length + ".txt"), y.metin);
    }
    kayit.durum = sonDurum;
    if (sonDurum != "sonuc") {
      if (sonDurum == "yetersiz") kayit.sonuc = await sonucuAl(pg, ayr, P.no + "-yetersiz");
      else kayit.hatalar.push("sonuç gelmedi: " + sonDurum);
      return kayit;
    }
    // sonuç ekranı: AI açıklama çağrısı bitsin diye bir an bekle
    await bekle(pg, () => !document.getElementById("msg") || !/hazırlan|inceleniyor|Yükleniyor|\.\.\./.test(document.getElementById("msg").innerText), 8000);
    kayit.sonuc = await sonucuAl(pg, ayr, P.no + "-sonuc");
    // kartlar arası ek etkileşimler
    const ek = await pg.evaluate(async (tohum) => {
      const rr = (() => {
        let a = tohum;
        return () => (a = (a * 1664525 + 1013904223) >>> 0) / 4294967296;
      })();
      const res = { karsilastir: [], sor: [], bolumEtiketleri: [] };
      // karşılaştırma, "neden çıkmadı" ve "bölüm: N" etiketleri sunucudan gelir: cevap yazılana kadar (aria-busy kalkana kadar) beklenir
      const bos = async (e) => {
        for (let k = 0; k < 600 && e && e.hasAttribute("aria-busy"); k++) await new Promise((r) => setTimeout(r, 10));
      };
      const b1 = document.getElementById("cm1"),
        b2 = document.getElementById("cm2");
      if (b1 && b2) {
        const n = b1.options.length;
        for (const [i, j] of [
          [0, 1],
          [0, Math.floor(rr() * (n - 1)) + 1],
          [Math.floor(rr() * n), Math.floor(rr() * n)],
        ]) {
          b1.value = b1.options[i].value;
          b2.value = b2.options[j].value;
          document.getElementById("cmb").click();
          await bos(document.getElementById("cmx"));
          res.karsilastir.push({ i, j, html: document.getElementById("cmx").innerHTML });
        }
      }
      const s = document.getElementById("askS");
      if (s) {
        const n = s.options.length;
        for (let k = 0; k < 4; k++) {
          s.value = s.options[Math.floor(rr() * n)].value;
          document.getElementById("askB").click();
          await bos(document.getElementById("askR"));
          res.sor.push(document.getElementById("askR").innerHTML);
        }
      }
      const cs = document.getElementById("cpS");
      if (cs) {
        const n = cs.options.length;
        for (let k = 0; k < 3; k++) {
          cs.value = cs.options[Math.floor(rr() * n)].value;
          cs.dispatchEvent(new Event("change"));
          await bos(cs);
          res.bolumEtiketleri.push({ id: cs.value, e: [...Array(14).keys()].map((i) => document.getElementById("pp" + i).textContent) });
        }
      }
      res.cubuklar = [...Array(14).keys()].map((i) => (document.getElementById("pv" + i) || {}).value);
      return res;
    }, 7 + P.no);
    kayit.karsilastir = ek.karsilastir.map((x) => ({ i: x.i, j: x.j, hash: sha(sadelestir(x.html)), uz: x.html.length }));
    kayit.sor = ek.sor.map((h) => sha(sadelestir(h)));
    kayit.bolumEtiketleri = ek.bolumEtiketleri.map((x) => ({ id: x.id, hash: sha(x.e.join("|")), ilk: x.e.slice(0, 3).join("|") }));
    kayit.cubuklar = (ek.cubuklar || []).join(",");
    if (ayr) fs.writeFileSync(path.join(ayr, P.no + "-ek.json"), JSON.stringify(ek, null, 1));
    // çubuk düzeltme + yeniden hesapla (bazı profillerde: her 2. profil)
    if (P.no % 2 == 0 && ek.cubuklar && ek.cubuklar[0] != null) {
      await pg.evaluate((tohum) => {
        let a = tohum;
        const rr = () => (a = (a * 1664525 + 1013904223) >>> 0) / 4294967296;
        for (let k = 0; k < 3; k++) {
          const i = Math.floor(rr() * 14),
            e = document.getElementById("pv" + i);
          e.value = String(Math.floor(rr() * 10));
          e.dispatchEvent(new Event("input", { bubbles: true }));
        }
        document.getElementById("recalc").click();
      }, 31 + P.no);
      let d2 = await bekle(pg, SAYFA.durum, 20000);
      for (let k = 0; k < 6 && d2 && d2 != "sonuc" && d2 != "yetersiz" && d2 != "hata"; k++) {
        const y = await kapiYanit(pg, d2, rng);
        kayit.kapilar.push({ tur: "yeniden-" + d2, hash: sha(y.metin), n: y.n });
        d2 = await bekle(pg, SAYFA.durum, 20000);
      }
      await pg.waitForTimeout(80);
      kayit.yeniden = await sonucuAl(pg, ayr, P.no + "-yeniden");
      kayit.yeniden.durum = d2;
    }
  } catch (e) {
    kayit.hatalar.push("istisna: " + String(e.message).slice(0, 300));
  } finally {
    await pg.close();
  }
  return kayit;
}

// Birden çok profili paralel (varsayılan 2 sekme) çalıştırır.
async function calistir(personalar, { paralel = 2, ayrinti = null, ilerleme = () => {} } = {}) {
  const pw = require("playwright");
  const srv = await sunucuKur();
  const b = await pw.chromium.launch();
  const out = new Array(personalar.length);
  let sira = 0;
  const isci = async () => {
    const ctx = await b.newContext({ viewport: { width: 1280, height: 800 } });
    await ctx.route("https://challenges.cloudflare.com/**", (r) => {
      const onload = new URL(r.request().url()).searchParams.get("onload");
      r.fulfill({
        status: 200,
        headers: { "content-type": "text/javascript" },
        body:
          'window.turnstile={ready(){throw new Error("x")},render:(e,o)=>{setTimeout(()=>o.callback("gecerli-jeton-test"),5);return "w1"},remove(){}};' +
          (onload ? "setTimeout(()=>window[" + JSON.stringify(onload) + "]&&window[" + JSON.stringify(onload) + "](),0);" : ""),
      });
    });
    await ctx.addInitScript(() => localStorage.setItem("dr_kvkk", "2"));
    for (;;) {
      const i = sira++;
      if (i >= personalar.length) break;
      out[i] = await profilCalistir(ctx, srv, personalar[i], { ayrinti });
      ilerleme(i, out[i]);
    }
    await ctx.close();
  };
  try {
    await Promise.all(Array.from({ length: paralel }, isci));
  } finally {
    await b.close();
    srv.close();
  }
  return out;
}

module.exports = { calistir, profilCalistir, sha, SAYFA, bekle, sunucuKur };
