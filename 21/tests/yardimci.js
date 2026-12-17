// Test yardımcıları: uygulamayı src/ modüllerinden paketleyip tarayıcı olmadan çalıştırmak ve Worker'ı sahte Durable Object ile çalıştırmak için.
const fs = require("fs"),
  path = require("path"),
  vm = require("vm");
const KOK = path.join(__dirname, "..");

// --- esbuild ile test paketi ve geçici site klasörü ---
function esbuildAl() {
  try {
    return require("esbuild");
  } catch {
    throw new Error("esbuild kurulu değil. Bir kez şunu çalıştır:  npm install");
  }
}
const _onbellek = {};
function paketle(giris) {
  return (_onbellek[giris] ??= esbuildAl().buildSync({
    entryPoints: [path.join(KOK, giris)],
    bundle: true,
    format: "iife",
    write: false,
    target: "es2020",
    logLevel: "silent",
  }).outputFiles[0].text);
}
const testPaketi = () => paketle("tests/giris.js");
const dilPaketi = () => paketle("tests/dil-giris.js");
// Tarayıcı testleri için: site/ içindeki sabit dosyalar + yeni derlenmiş paket, geçici bir klasörde (site/ klasörüne dokunmaz)
let _site = null;
function siteHazirla() {
  if (_site) return _site;
  const os = require("os"),
    dizin = fs.mkdtempSync(path.join(os.tmpdir(), "dau-site-"));
  for (const f of fs.readdirSync(path.join(KOK, "site")))
    if (!/^(uygulama|sozluk-en|parca-.*)\.js$/.test(f) && fs.statSync(path.join(KOK, "site", f)).isFile())
      fs.copyFileSync(path.join(KOK, "site", f), path.join(dizin, f));
  require("../araclar/derle").derle({ outdir: dizin, kucult: false });
  return (_site = dizin);
}

// sunucu/ klasörünü (Worker'ın puanlama kodu) Node'da kullanılabilir tek pakete çevirir: { V: veri, Pz: puanlama, M: motor, I: islemler }
let _sunucu = null;
function sunucuYukle() {
  if (_sunucu) return _sunucu;
  const kod = esbuildAl().buildSync({
    stdin: {
      contents:
        'import * as V from "./sunucu/veri.js"; import * as Pz from "./sunucu/puanlama.js"; import * as M from "./sunucu/motor.js"; import * as I from "./sunucu/islemler.js"; module.exports = { V, Pz, M, I };',
      resolveDir: KOK,
    },
    bundle: true,
    format: "cjs",
    write: false,
    target: "es2022",
    logLevel: "silent",
  }).outputFiles[0].text;
  const m = { exports: {} };
  new Function("module", "exports", "require", kod)(m, m.exports, require);
  return (_sunucu = m.exports);
}

// --- Tarayıcı ortamını taklit eden basit bir DOM ---
function sahteEl() {
  const f = function () {};
  const el = new Proxy(f, {
    get(t, p) {
      if (p === Symbol.iterator) return function* () {};
      if (p === Symbol.toPrimitive) return () => "";
      if (p === "then") return undefined;
      if (["value", "innerHTML", "textContent", "id", "name", "className", "href"].includes(p)) return t[p] ?? "";
      if (p === "length") return 0;
      if (p === "checked" || p === "disabled") return !!t[p];
      if (p === "style" || p === "dataset" || p === "classList" || p === "options") return t[p] ?? (t[p] = sahteEl());
      return t[p] ?? el;
    },
    set(t, p, v) {
      t[p] = v;
      return true;
    },
    apply() {
      return el;
    },
  });
  return el;
}
function appYukle() {
  const depo = {};
  const document = new Proxy(
    {},
    {
      get(t, p) {
        if (p === "addEventListener") return () => {};
        if (p === "body" || p === "documentElement") return sahteEl();
        return () => sahteEl();
      },
    }
  );
  const bag = {
    document,
    window: { addEventListener() {} },
    addEventListener() {},
    requestAnimationFrame: () => 0,
    matchMedia: () => ({ matches: false }),
    localStorage: {
      getItem: (k) => (k in depo ? depo[k] : null),
      setItem: (k, v) => (depo[k] = String(v)),
      removeItem: (k) => delete depo[k],
    },
    location: { origin: "http://test", hostname: "dau-rehber.pages.dev" },
    navigator: {},
    // Puanlama istekleri ("puan": 1) gerçek sunucu motoruna yönlendirilir (ağ yok, aynı kod); diğer istekler boş cevap alır
    fetch: async (u, o) => {
      let b = null;
      try {
        b = JSON.parse((o && o.body) || "null");
      } catch {
        b = null;
      }
      if (b && b.puan === 1) {
        try {
          const y = sunucuYukle().I.islemYap(b);
          return { ok: true, status: 200, json: async () => ({ ...y, token: "t" }) };
        } catch (e) {
          return { ok: false, status: 400, json: async () => ({ error: "bad", alan: e && e.hata }) };
        }
      }
      return { ok: true, status: 200, json: async () => ({}) };
    },
    AbortSignal: { timeout: () => ({}) },
    setTimeout: () => 0,
    console,
    URL,
    Blob,
    Event: class {},
  };
  const ctx = vm.createContext(bag);
  // Üç dosya tarayıcıdaki gibi aynı genel alanda çalışır; sonda test için değişkenleri dışarı aç.
  // Uygulama src/ modüllerinden esbuild ile tek pakete çevrilir (tests/giris.js giriş noktasıdır) ve sahte tarayıcıda çalıştırılır.
  vm.runInContext(testPaketi(), ctx, { filename: "uygulama-test-paketi.js" });
  return { T: ctx.__T, depo, ctx };
}

// --- Worker + sahte Durable Object ---
function sahteDepo() {
  const m = new Map();
  let alarm = null;
  return {
    get: async (k) => m.get(k),
    put: async (k, v) => void m.set(k, v),
    delete: async (k) => (Array.isArray(k) ? k.filter((x) => m.delete(x)).length : m.delete(k)),
    // Durable Object list() gibi: prefix, start (dahil), end (hariç), reverse, limit
    list: async (o = {}) => {
      let l = [...m]
        .filter(([k]) => (!o.prefix || k.startsWith(o.prefix)) && (o.start === undefined || k >= o.start) && (o.end === undefined || k < o.end))
        .sort(([a], [b]) => (a < b ? -1 : 1));
      if (o.reverse) l.reverse();
      if (o.limit) l = l.slice(0, o.limit);
      return new Map(l);
    },
    getAlarm: async () => alarm,
    setAlarm: async (t) => void (alarm = t),
    _m: m,
  };
}
let _workerKodu = null;
async function workerYukle() {
  // worker.js artık sunucu/ klasöründen içe aktarır; gerçek yayında wrangler'ın yaptığı gibi tek dosyada paketlenir
  const kod = (_workerKodu ??= esbuildAl().buildSync({
    entryPoints: [path.join(KOK, "worker.js")],
    bundle: true,
    format: "esm",
    write: false,
    target: "es2022",
    logLevel: "silent",
  }).outputFiles[0].text);
  const mod = await import("data:text/javascript;base64," + Buffer.from(kod).toString("base64"));
  const depo = sahteDepo(),
    kdepo = sahteDepo(); // izinli kayıtların ayrı deposu ("kayit" örneği)
  const limiterler = { main: new mod.Limiter({ storage: depo }), kayit: new mod.Limiter({ storage: kdepo }) };
  const env = {
    TOKEN_SECRET: "test-gizli",
    DEEPSEEK_API_KEY: "x",
    OWNER_KEY: "sahip-sifre",
    ALLOWED_ORIGIN: "https://dau-rehber.pages.dev",
    LIM: { idFromName: (ad) => ad, get: (ad) => ({ fetch: (url, init) => limiterler[ad].fetch(new Request(url, init)) }) },
  };
  const ORG = "https://dau-rehber.pages.dev";
  let deepseek = "ok",
    siteDurum = "ok",
    turnstile = "ok";
  const giden = [],
    sv = [], // Cloudflare siteverify'a giden istekler
    kullanilanJeton = new Set();
  env.TG_TOKEN = "tg-test";
  env.TG_CHAT = "123";
  const gercekFetch = globalThis.fetch;
  globalThis.fetch = async (u, o) => {
    if (String(u).includes("api.telegram.org") || String(u).includes("ntfy.sh")) {
      giden.push({ u: String(u), b: o && o.body });
      return new Response("{}", { status: 200 });
    }
    if (String(u).includes("challenges.cloudflare.com/turnstile/v0/siteverify")) {
      // sahte Turnstile: "gecerli-jeton-..." ile başlayan jeton, doğru gizli anahtarla, ilk kullanımda geçerlidir (gerçeği gibi tek kullanımlık)
      const p = new URLSearchParams(String(o.body));
      sv.push({ secret: p.get("secret"), response: p.get("response"), remoteip: p.get("remoteip") });
      if (turnstile == "kapali") throw new Error("ağ yok");
      const j = p.get("response") || "",
        gecerli = j.startsWith("gecerli-jeton") && p.get("secret") == "ts-gizli" && !kullanilanJeton.has(j);
      if (gecerli) kullanilanJeton.add(j);
      return new Response(JSON.stringify({ success: gecerli }), { status: 200 });
    }
    if (String(u).includes("pages.dev")) return siteDurum == "ok" ? new Response("<html>Bölüm Rehberi</html>") : new Response("yok", { status: 500 });
    if (String(u).includes("deepseek")) {
      if (deepseek == "hata") return new Response("boom", { status: 500 });
      return new Response(JSON.stringify({ choices: [{ message: { content: "{}" }, finish_reason: "stop" }] }), { status: 200 });
    }
    return gercekFetch(u, o);
  };
  const cagir = async (govde, { ip = "1.2.3.4", org = ORG } = {}) => {
    const r = await mod.default.fetch(
      new Request("https://w/", {
        method: "POST",
        headers: { Origin: org, "CF-Connecting-IP": ip, "content-type": "application/json" },
        body: JSON.stringify(govde),
      }),
      env
    );
    return { s: r.status, j: await r.json().catch(() => ({})) };
  };
  const zamanlanmis = async (cron) => {
    const bekle = [];
    await mod.default.scheduled({ cron }, env, { waitUntil: (p) => bekle.push(p) });
    await Promise.all(bekle);
  };
  return {
    cagir,
    env,
    depo,
    kdepo,
    limiterler,
    ds: (x) => (deepseek = x),
    site: (x) => (siteDurum = x),
    ts: (x) => (turnstile = x),
    sv,
    giden,
    zamanlanmis,
    geri: () => (globalThis.fetch = gercekFetch),
    ORG,
  };
}
module.exports = { appYukle, workerYukle, sunucuYukle, siteHazirla, dilPaketi, KOK };
