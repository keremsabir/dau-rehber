// Test yardımcıları: tarayıcı olmadan site/app.js'i çalıştırmak ve Worker'ı sahte Durable Object ile çalıştırmak için.
const fs = require("fs"),
  path = require("path"),
  vm = require("vm");
const KOK = path.join(__dirname, "..");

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
    },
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
    fetch: async () => ({ ok: true, status: 200, json: async () => ({}) }),
    AbortSignal: { timeout: () => ({}) },
    setTimeout: () => 0,
    console,
    URL,
    Blob,
    Event: class {},
  };
  const ctx = vm.createContext(bag);
  // Üç dosya tarayıcıdaki gibi aynı genel alanda çalışır; sonda test için değişkenleri dışarı aç.
  const kod = ["en.js", "dil.js", "veri.js", "kartlar.js", "ekler.js", "app.js"].map((f) => fs.readFileSync(path.join(KOK, "site", f), "utf8")).join("\n;\n");
  vm.runInContext(
    kod +
      "\n;globalThis.__T={infoBox,PT,INF,EG,SQ,scenGate,aiOk,aiTxt,aiList,AIG,CQ,pickCtx,ctxAdj,exclReasons,exclNote,CHG,AV,CH_MAX,AV_MAX,getS:()=>S,SK,SKREQ,FQ,pickFine,skAdj,skState,REQ,CORE_SORU,coreDims,coreState,corePen,CORE_PEN_UNK,ALAN,alanOf,ALAN_BONUS,dreamCard,DQ,CH,QUICK,AB,funnelHtml,whyNot,askCard,score,cc,bl,P,PT,PUAN,INF,BK,GR,D,EG,PRE_:typeof PRE,egOf,elOut,EGMAX,tierOf,closeCard,esc,nm,KV_SURUM,DATA_SURUM,get S(){return S},set S(v){S=v}};",
    ctx,
    { filename: "site/birlesik.js" },
  );
  return { T: ctx.__T, depo, ctx };
}

// --- Worker + sahte Durable Object ---
function sahteDepo() {
  const m = new Map();
  let alarm = null;
  return {
    get: async (k) => m.get(k),
    put: async (k, v) => void m.set(k, v),
    delete: async (k) => m.delete(k),
    list: async (o = {}) => new Map([...m].filter(([k]) => !o.prefix || k.startsWith(o.prefix)).sort(([a], [b]) => (a < b ? -1 : 1))),
    getAlarm: async () => alarm,
    setAlarm: async (t) => void (alarm = t),
    _m: m,
  };
}
async function workerYukle() {
  const kod = fs.readFileSync(path.join(KOK, "worker.js"), "utf8");
  const mod = await import("data:text/javascript;base64," + Buffer.from(kod).toString("base64"));
  const depo = sahteDepo();
  const lim = new mod.Limiter({ storage: depo });
  const env = {
    TOKEN_SECRET: "test-gizli",
    DEEPSEEK_API_KEY: "x",
    OWNER_KEY: "sahip-sifre",
    ALLOWED_ORIGIN: "https://dau-rehber.pages.dev",
    LIM: { idFromName: () => "main", get: () => ({ fetch: (url, init) => lim.fetch(new Request(url, init)) }) },
  };
  const ORG = "https://dau-rehber.pages.dev";
  let deepseek = "ok",
    siteDurum = "ok";
  const giden = [];
  env.TG_TOKEN = "tg-test";
  env.TG_CHAT = "123";
  const gercekFetch = globalThis.fetch;
  globalThis.fetch = async (u, o) => {
    if (String(u).includes("api.telegram.org") || String(u).includes("ntfy.sh")) {
      giden.push({ u: String(u), b: o && o.body });
      return new Response("{}", { status: 200 });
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
      new Request("https://w/", { method: "POST", headers: { Origin: org, "CF-Connecting-IP": ip, "content-type": "application/json" }, body: JSON.stringify(govde) }),
      env,
    );
    return { s: r.status, j: await r.json().catch(() => ({})) };
  };
  const zamanlanmis = async (cron) => {
    const bekle = [];
    await mod.default.scheduled({ cron }, env, { waitUntil: (p) => bekle.push(p) });
    await Promise.all(bekle);
  };
  return { cagir, env, depo, ds: (x) => (deepseek = x), site: (x) => (siteDurum = x), giden, zamanlanmis, geri: () => (globalThis.fetch = gercekFetch), ORG };
}
module.exports = { appYukle, workerYukle, KOK };
