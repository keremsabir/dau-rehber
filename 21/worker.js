// Cloudflare Worker: DeepSeek vekil sunucusu. IP başına 12 saatte 3 değerlendirme, günlük tavan, imzalı jeton.
// Sayaçlar Durable Object'te (Limiter) tutulur: sayım atomiktir, paralel isteklerle sınır aşılamaz.
// Kısa adlar (okumayı kolaylaştırmak için): b = istek gövdesi, h = CORS başlıkları, org = isteğin geldiği adres, okO = adres izinli mi,
// ip/ipk = istemci IP'si / IP'nin imzalı (düz metin olmayan) anahtarı, own = yönetici oturumu mu, st = adım sayısı (1 = ilk istek),
// day = gün anahtarı (Türkiye saati), lim(...) = Limiter sayacına istek, J(...) = JSON yanıtı, EVN = izlenen aşama adları, PRE = izinli prompt başlangıçları, cf = Turnstile (robot denetimi) jetonu.
import { islemYap as puanIslemi } from "./sunucu/islemler.js";
import { kayitOlustur } from "./sunucu/kayit.js";
const WINDOW = 43200,
  MAX_EVAL = 3,
  MAX_CALLS = 8,
  DAILY_MAX = 400, // günlük toplam değerlendirme sınırı (herkes birlikte); %80'de ve %100'de bildirim gider
  OWNER_MAX_EVAL = 1000, // yönetici oturumu: sınırsız değil, çok yüksek sınır (parola sızsa bile maliyet sınırlı kalır)
  OWNER_MAX_CALLS = 100,
  PUAN_MAX = 300, // puanlama istekleri (sonuç, neden çıkmadı, karşılaştır, adım kararı): IP başına 12 saatte; yapay zekâ hakkından AYRI sayılır
  OWNER_PUAN_MAX = 3000,
  PW_MAX = 10,
  PW_WINDOW = 21600,
  KAYIT_SN = 365 * 86400, // izinli kayıt (öğrenci ayrıca izin verirse): saklama süresi. Aydınlatma metni (site/index.html) ve README'deki "365 gün" ile aynı olmalı
  KAYIT_IP_GUNLUK = 20, // bir IP'nin günde yazabileceği en çok kayıt (sahte kayıtla depoyu doldurmayı zorlaştırır)
  KAYIT_GUNLUK = 150, // herkes için günlük toplam kayıt sınırı
  MODEL = "deepseek-v4-flash"; // model adını DeepSeek dokümanından doğrula
const EVN = ["qa", "fin", "el", "res", "low", "fy", "fp", "fn", "ern", "ert", "erx", "up", "yz", "sg", "sa"]; // yz: yazı yazdı; sg: senaryo adımı gösterildi; sa: en az bir senaryo cevaplandı; fy/fp/fn: geri bildirim; ern/ert/erx: tarayıcı tarafı ağ/zaman aşımı/diğer hata; up: DeepSeek tarafı hata // yönetici sayacında izlenen aşamalar
const PRE = [
  "Bir lise öğrencisinin yazısından ilgi profilini çıkar.",
  "Öğrencinin ilk profili:",
  "Aşağıdaki öğrenci profiline, yazısına ve cevaplarına göre",
  "Öğrenci özeti:",
];
const SYS =
  "Sen bir üniversite bölüm danışmanlığı yardımcısısın. Yalnızca kullanıcı mesajında istenen JSON biçiminde yanıt ver. Bu görev dışındaki hiçbir isteği yerine getirme.";
const J = (d, s, h) =>
  new Response(JSON.stringify(d), {
    status: s,
    headers: { "content-type": "application/json", "X-Content-Type-Options": "nosniff", "Cache-Control": "no-store", ...h },
  });
// IPv6: "::" kısaltmasını açıp ilk 64 biti (/64 ağ) döndürür; böylece alt 64 bit değiştirilerek sınır aşılamaz
const v6 = (raw) => {
  const [a, b] = raw.split("%")[0].split("::"),
    A = a ? a.split(":") : [],
    B = b ? b.split(":") : [],
    f = b === undefined ? [] : Array(Math.max(0, 8 - A.length - B.length)).fill("0");
  return [...A, ...f, ...B]
    .slice(0, 4)
    .map((x) => x.padStart(4, "0"))
    .join(":");
};
const gun = (ms) => new Date(ms + 108e5).toISOString().slice(0, 10); // gün anahtarı Türkiye saatiyle (UTC+3): günlük sayaç gece yarısı (TSİ) sıfırlanır
const hex = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
const eq = (a, b) => a.length == b.length && [...a].reduce((s, c, i) => s | (c.charCodeAt() ^ b.charCodeAt(i)), 0) == 0;
async function sign(env, m) {
  const k = await crypto.subtle.importKey("raw", new TextEncoder().encode(env.TOKEN_SECRET), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return hex(await crypto.subtle.sign("HMAC", k, new TextEncoder().encode(m)));
}
const allow = (env, org) =>
  String(env.ALLOWED_ORIGIN || "")
    .split(",")
    .map((x) => x.trim())
    .filter(Boolean)
    .includes(org) || /^https:\/\/([a-z0-9-]+\.)?dau-rehber\.pages\.dev$/.test(org); // ALLOWED_ORIGIN virgülle birden fazla adres alabilir; projenin tüm Pages adresleri (main., önizleme) de kabul
const KID = /^\d{8}-[0-9a-f]{16}$/; // kayıt numarası: gün + imzadan kısaltma (tahmin edilemez)
// depo: "main" = sayaçlar, "kayit" = izinli kayıtlar (ayrı Durable Object örneği; sayaçlarla karışmaz, ayrı temizlenir)
const lim = (env, now, o, depo = "main") =>
  env.LIM.get(env.LIM.idFromName(depo))
    .fetch("https://limiter/", { method: "POST", body: JSON.stringify({ now, ...o }) })
    .then((r) => r.json());
export default {
  async scheduled(ev, env, ctx) {
    ctx.waitUntil(monitor(env, ev && ev.cron).catch((e) => console.error("monitor_error", String((e && e.message) || e))));
  },
  async fetch(req, env) {
    try {
      return await handle(req, env);
    } catch (e) {
      console.error("worker_error", String((e && e.message) || e));
      const org = req.headers.get("Origin") || "";
      return new Response(JSON.stringify({ error: "server" }), {
        status: 500,
        headers: { "content-type": "application/json", "Access-Control-Allow-Origin": allow(env, org) ? org : "", Vary: "Origin" },
      });
    }
  },
};
// Robot denetimi (Cloudflare Turnstile): tarayıcıdaki kutudan gelen tek kullanımlık jeton Cloudflare'e sorulur.
// TURNSTILE_SECRET tanımlı değilse denetim KAPALIDIR (kademeli açılış: önce site, sonra gizli anahtar). Tanımlıysa ve Cloudflare'e ulaşılamazsa
// güvenli tarafta kalınır (reddedilir). remoteip özellikle gönderilmez: tarayıcı kutuyu IPv6, Worker'ı IPv4 ile görmüş olabilir ve gerçek öğrenci boşuna reddedilirdi.
async function robotMu(env, cf) {
  if (!env.TURNSTILE_SECRET) return true;
  if (typeof cf != "string" || !cf || cf.length > 2048) return false;
  try {
    const r = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      body: new URLSearchParams({ secret: env.TURNSTILE_SECRET, response: cf }),
      signal: AbortSignal.timeout(8000),
    });
    const d = await r.json();
    return r.ok && d.success === true;
  } catch {
    return false; // ağ hatası, zaman aşımı veya bozuk yanıt: doğrulanamadı say
  }
}

// ===== İstek işleme: handle() yalnızca aşamaları sırayla çağırır; her aşama kendi işini yapar ve yanıtı ya verir ya da null döner (sıradaki bakar) =====
// İmzalı jeton: "bitiş.imza". onek "" = değerlendirme jetonu, "own:" = yönetici oturumu. İmza IP'ye bağlıdır; 2 saat geçerlidir.
const jetonYaz = async (env, onek, ip, now) => {
  const ex = now + 7200;
  return ex + "." + (await sign(env, onek + ip + "." + ex));
};
const jetonGecerli = async (env, onek, ip, now, jeton) => {
  const [ex, sg] = String(jeton || "").split(".");
  return !!ex && +ex >= now && eq(sg || "", await sign(env, onek + ip + "." + ex));
};

// 1. aşama: CORS başlıkları, yöntem/adres/yapılandırma denetimi ve gövdenin okunması. Sorun varsa { yanit }, yoksa { b, h } döner.
async function istegiOku(req, env) {
  const org = req.headers.get("Origin") || "",
    okO = allow(env, org),
    og = String(env.ALLOWED_ORIGIN || "")
      .split(",")[0]
      .trim();
  const h = {
    "Access-Control-Allow-Origin": okO ? org : og,
    "Access-Control-Allow-Headers": "content-type",
    "Access-Control-Allow-Methods": "POST,OPTIONS",
    "Access-Control-Max-Age": "86400",
    Vary: "Origin",
  };
  if (req.method == "OPTIONS") return { yanit: new Response(null, { headers: h }) };
  if (req.method != "POST" || !okO) return { yanit: J({ error: "forbidden" }, 403, h) };
  if (!env.TOKEN_SECRET || !env.DEEPSEEK_API_KEY || !env.LIM) return { yanit: J({ error: "config" }, 500, h) }; // gizli anahtar veya sayaç eksikse kapalı kal
  if (+req.headers.get("content-length") > 80000) return { yanit: J({ error: "big" }, 413, h) };
  let b;
  try {
    const tx = await req.text();
    if (tx.length > 80000) return { yanit: J({ error: "big" }, 413, h) };
    b = JSON.parse(tx);
  } catch {
    return { yanit: J({ error: "bad" }, 400, h) };
  }
  if (!b || typeof b != "object") return { yanit: J({ error: "bad" }, 400, h) };
  return { b, h };
}

// 2. aşama: isteğin kimliği. now = şimdi (sn), ip = istemci IP'si (IPv6'da /64 ağ), day = gün anahtarı (TSİ), ipk = IP'nin imzalı anahtarı (düz IP saklanmaz).
async function baglamKur(req, env, b, h) {
  const now = Math.floor(Date.now() / 1000),
    raw = req.headers.get("CF-Connecting-IP") || "x",
    ip = raw.includes(":") && !raw.includes(".") ? v6(raw) : raw,
    day = gun(Date.now());
  const ipk = (await sign(env, "ip:" + ip)).slice(0, 32);
  return { env, b, h, now, ip, day, ipk, own: false, k: "" };
}

// Yönetici girişi: parola yalnızca "login" isteğinde gönderilir (IP başına 6 saatte en fazla 10 yanlış deneme; doğru parola da kilitliyken reddedilir).
// Doğruysa 2 saat geçerli, IP'ye bağlı, imzalı bir oturum jetonu (ses) döner; tarayıcı parolayı değil bu jetonu tutar.
async function yoneticiGirisi(c) {
  const { env, b, h, now, ip, ipk } = c;
  if (!(typeof b.login == "string" && b.login)) return null;
  if (!env.OWNER_KEY) return J({ ok: false }, 200, h);
  const good = eq(b.login, env.OWNER_KEY),
    x = await lim(env, now, { op: "pw", k: "pw:" + ipk, window: PW_WINDOW, max: PW_MAX, good });
  if (x.blocked) return J({ error: "pw_limit", retry: x.retry }, 429, h);
  if (!good) return J({ ok: false }, 200, h);
  return J({ ok: true, ses: await jetonYaz(env, "own:", ip, now) }, 200, h);
}

// İsteğin yönetici oturumuyla gelip gelmediğini belirler; yönetici sayacı ayrı tutulur (yöneticinin denemeleri öğrenci hakkını yemez).
async function yoneticiyiBelirle(c) {
  c.own = typeof c.b.ses == "string" && !!c.b.ses && (await jetonGecerli(c.env, "own:", c.ip, c.now, c.b.ses));
  c.k = (c.own ? "own:" : "ip:") + c.ipk;
}

// Yönetici istatistikleri: yalnızca yönetici oturumu görebilir.
async function istatistik(c) {
  const { env, b, h, now, own } = c;
  if (!b.stats) return null;
  if (!own) return J({ error: "forbidden" }, 403, h);
  return J({ ...(await lim(env, now, { op: "stats", days: [...Array(7)].map((_, i) => gun(Date.now() - i * 864e5)) })), max: DAILY_MAX }, 200, h);
}

// Önerilen bölüm sayacı: yalnızca bölüm adları, geçerli jeton ister.
async function oneriSayaci(c) {
  const { env, b, h, now, ip, day } = c;
  if (!Array.isArray(b.rec)) return null;
  if (await jetonGecerli(env, "", ip, now, b.token)) {
    const ns = b.rec
      .slice(0, 6)
      .map((x) => String(x).slice(0, 70))
      .filter((x) => /^[\p{L}\p{N} ,.\-()/'’]+$/u.test(x));
    if (ns.length) await lim(env, now, { op: "rec", day, names: ns });
  }
  return J({ ok: 1 }, 200, h);
}

// Aşama sayacı: geçerli jeton ister, hak harcamaz.
async function asamaSayaci(c) {
  const { env, b, h, now, ip, day } = c;
  if (typeof b.ev != "string") return null;
  if ((await jetonGecerli(env, "", ip, now, b.token)) && EVN.includes(b.ev)) {
    await lim(env, now, { op: "ev", day, name: b.ev });
    // Geri bildirim (uydu/kısmen/uymadı) kayıt numarası da getirdiyse, izin verilmiş kayda eklenir; hata öğrenciyi etkilemez
    if (["fy", "fp", "fn"].includes(b.ev) && typeof b.kid == "string" && KID.test(b.kid)) {
      try {
        await lim(env, now, { op: "kgeri", kid: b.kid, f: b.ev.slice(1) }, "kayit");
      } catch (e) {
        console.error("kayit_geri_hata", String((e && e.message) || e));
      }
    }
  }
  return J({ ok: 1 }, 200, h);
}

// Yeni değerlendirme hakkı: robot denetimi (hak sayılmadan ÖNCE: reddedilen istek hak yemez), sonra hak sayacı. Sorun varsa hata yanıtı, yoksa null döner.
async function degerlendirmeBaslat(c) {
  const { env, b, h, now, day, own, k } = c;
  if (!own && !(await robotMu(env, b.cf))) return J({ error: "captcha" }, 403, h);
  const x = await lim(env, now, { op: "start", k, window: WINDOW, max: own ? OWNER_MAX_EVAL : MAX_EVAL, day, dailyMax: DAILY_MAX, own });
  if (x.err) return J({ error: x.err, retry: x.retry }, 429, h);
  return null;
}

// Yazısız mod: DeepSeek çağrılmaz; yalnızca değerlendirme hakkı sayılır ve oturum jetonu verilir.
async function yazisizBaslangic(c) {
  const { env, b, h, now, ip } = c;
  if (b.begin !== true) return null;
  return (await degerlendirmeBaslat(c)) || J({ token: await jetonYaz(env, "", ip, now) }, 200, h);
}

// Yapay zekâ çağrısının geçerli olup olmadığına bakar: izinli bir başlangıç cümlesi, uzunluk ve adım sınırı. Geçerliyse { prompt, st }, değilse null.
function adimIstegi(b) {
  const prompt = String(b.prompt || ""),
    st = Number(b.step);
  if (
    !prompt ||
    prompt.length > 20000 ||
    !PRE.some((p) => prompt.startsWith(p)) ||
    !Number.isInteger(st) ||
    st < 1 ||
    st > 20 ||
    (st == 1 && !prompt.startsWith(PRE[0]))
  )
    return null;
  return { prompt, st };
}

// 2. ve sonraki adımlar: geçerli jeton ve çağrı hakkı ister. Sorun varsa hata yanıtı, yoksa null döner.
async function cagriHakki(c) {
  const { env, b, h, now, ip, own, k } = c;
  if (!(await jetonGecerli(env, "", ip, now, b.token))) return J({ error: "token" }, 403, h);
  const x = await lim(env, now, { op: "call", k, window: WINDOW, maxCalls: own ? OWNER_MAX_CALLS : MAX_CALLS, own });
  if (x.err) return J({ error: x.err, retry: x.retry }, 429, h);
  return null;
}

// DeepSeek hatasında hak geri verilir ve "up" (yapay zekâ hatası) sayacı artar.
async function hakkiIadeEt(c, st) {
  await lim(c.env, c.now, { op: "ev", day: c.day, name: "up" });
  await lim(c.env, c.now, { op: "refund", k: c.k, f: st == 1 ? "n" : "c", day: c.day, own: c.own });
}

// DeepSeek'e tek istek gönderir (JSON çıktı, düşünme kapalı). Ağ hatasında fırlatır.
const deepseekIstegi = (env, prompt) =>
  fetch("https://api.deepseek.com/chat/completions", {
    method: "POST",
    headers: { "content-type": "application/json", Authorization: "Bearer " + env.DEEPSEEK_API_KEY },
    body: JSON.stringify({
      model: MODEL,
      messages: [
        { role: "system", content: SYS },
        { role: "user", content: prompt },
      ],
      response_format: { type: "json_object" },
      thinking: { type: "disabled" },
      temperature: 0.3,
      max_tokens: 6000,
      stream: false,
    }),
    signal: AbortSignal.timeout(60000),
  });

// DeepSeek'e gider ve yanıtı çevirir; her hata türünde (ağ, HTTP, kesilmiş çıktı) hak iade edilir.
async function deepseekYaniti(c, st, prompt, token) {
  const { env, h } = c;
  let res;
  try {
    res = await deepseekIstegi(env, prompt);
  } catch (e) {
    console.error("upstream_fetch", String((e && e.message) || e));
    await hakkiIadeEt(c, st);
    return J({ error: "upstream" }, 502, h);
  }
  if (!res.ok) {
    await hakkiIadeEt(c, st);
    const tx = await res.text().catch(() => "");
    console.error("upstream_status", res.status, tx.slice(0, 200));
    return J({ error: "upstream", status: res.status, detail: env.DEBUG == "1" ? tx.slice(0, 160) : undefined }, 502, h);
  } // DEBUG=1 iken DeepSeek hata metnini de döndürür; sorun çözülünce kapat
  const d = await res.json();
  if (d.choices?.[0]?.finish_reason == "length") {
    console.error("upstream_length", st);
    await hakkiIadeEt(c, st);
    return J({ error: "upstream", status: "length" }, 502, h);
  }
  return J({ content: d.choices?.[0]?.message?.content || "", token }, 200, h);
}

// Yapay zekâ adımı: izinli istem mi, hak var mı (1. adım yeni değerlendirme başlatır ve jeton verir), sonra DeepSeek.
async function yapayZekaIstegi(c) {
  const { env, b, h, now, ip } = c;
  const adim = adimIstegi(b);
  if (!adim) return J({ error: "bad" }, 400, h);
  const { prompt, st } = adim;
  let token = null;
  if (st == 1) {
    const red = await degerlendirmeBaslat(c);
    if (red) return red;
    token = await jetonYaz(env, "", ip, now);
  } else {
    const red = await cagriHakki(c);
    if (red) return red;
  }
  return deepseekYaniti(c, st, prompt, token);
}

// Puanlama isteği ("puan": 1): öğrencinin cevaplarından sonuç, ek soru, "neden çıkmadı", karşılaştırma ve adım kararı hesaplanır.
// Hesap tamamen saf fonksiyonlarla (sunucu/ klasörü) yapılır; cevaplar saklanmaz ve kaydedilmez. Geçerli jeton ister, yapay zekâ hakkı harcamaz (ayrı sayaç).
// Her yanıtla yenilenmiş jeton döner: sayfa uzun süre açık kalsa da sonuç hesabı çalışmaya devam eder.
async function puanlamaIstegi(c) {
  const { env, b, h, now, ip, own, k } = c;
  if (b.puan !== 1) return null;
  if (!(await jetonGecerli(env, "", ip, now, b.token))) return J({ error: "token" }, 403, h);
  const x = await lim(env, now, { op: "puan", k: "pn:" + k, window: WINDOW, max: own ? OWNER_PUAN_MAX : PUAN_MAX });
  if (x.err) return J({ error: "puan_limit", retry: x.retry }, 429, h);
  let yanit;
  try {
    yanit = puanIslemi(b);
  } catch (e) {
    if (e && typeof e.hata == "string") return J({ error: "bad", alan: e.hata }, 400, h); // geçersiz alan: yalnızca alan adı döner, içerik dönmez
    throw e;
  }
  const kid = b.kayit === true ? await kayitSakla(c, yanit) : null;
  return J({ ...yanit, ...(kid ? { kid } : {}), token: await jetonYaz(env, "", ip, now) }, 200, h);
}

// İzinli kayıt: öğrenci aydınlatma penceresindeki ayrı kutuyu işaretlediyse ("kayit": true) ve sonuç ekranı hesaplandıysa, doğrulanmış cevaplar ve öneriler
// (serbest yazı hariç) ayrı depoya yazılır. Her koşulda öğrencinin sonucu etkilenmez: kayıt hatası ya da dolu sınır yalnızca "kayıt yok" demektir.
async function kayitSakla(c, yanit) {
  const { env, b, now, day, ipk } = c;
  try {
    const kayit = kayitOlustur(b, yanit);
    if (!kayit) return null;
    const x = await lim(env, now, { op: "puan", k: "ky:" + day + ":" + ipk, window: 86400, max: KAYIT_IP_GUNLUK });
    if (x.err) return null;
    const kid = day.replace(/-/g, "") + "-" + (await sign(env, "kayit:" + JSON.stringify(kayit.g))).slice(0, 16);
    const y = await lim(env, now, { op: "kayit", kid, day, rec: { ...kayit, d: day }, ttl: KAYIT_SN, dayMax: KAYIT_GUNLUK }, "kayit");
    return y.ok ? kid : null;
  } catch (e) {
    console.error("kayit_hata", String((e && e.message) || e));
    return null;
  }
}

// Yönetici: kayıtları listele ({ kayitlar: 1, n, once }) ya da hepsini sil ({ kayitSil: 1, onay: "SIL" }). Yalnızca yönetici oturumu.
async function kayitYonetimi(c) {
  const { env, b, h, now, own } = c;
  if (!b.kayitlar && !b.kayitSil) return null;
  if (!own) return J({ error: "forbidden" }, 403, h);
  if (b.kayitSil) return b.onay === "SIL" ? J(await lim(env, now, { op: "ksil" }, "kayit"), 200, h) : J({ error: "bad" }, 400, h);
  const once = typeof b.once == "string" && KID.test(b.once) ? b.once : "";
  return J(await lim(env, now, { op: "klist", n: Math.min(Math.max(+b.n || 100, 1), 200), once }, "kayit"), 200, h);
}

async function handle(req, env) {
  const on = await istegiOku(req, env);
  if (on.yanit) return on.yanit;
  const c = await baglamKur(req, env, on.b, on.h);
  const giris = await yoneticiGirisi(c);
  if (giris) return giris;
  await yoneticiyiBelirle(c);
  return (
    (await puanlamaIstegi(c)) ||
    (await istatistik(c)) ||
    (await kayitYonetimi(c)) ||
    (await oneriSayaci(c)) ||
    (await asamaSayaci(c)) ||
    (await yazisizBaslangic(c)) ||
    (await yapayZekaIstegi(c))
  );
}
// ===== İzleme: Cloudflare cron ile çalışır (wrangler.toml [triggers]). Bildirim: Telegram ve/veya ntfy =====
const WEEKLY = "0 6 * * 1"; // her pazartesi 06:00 UTC (Türkiye saatiyle 09:00)
async function notify(env, text) {
  let sent = 0;
  if (env.TG_TOKEN && env.TG_CHAT) {
    try {
      const r = await fetch("https://api.telegram.org/bot" + env.TG_TOKEN + "/sendMessage", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ chat_id: env.TG_CHAT, text }),
      });
      if (r.ok) sent++;
      else console.error("telegram_status", r.status);
    } catch (e) {
      console.error("telegram_error", String((e && e.message) || e));
    }
  }
  if (env.NTFY_TOPIC) {
    try {
      const r = await fetch("https://ntfy.sh/" + encodeURIComponent(env.NTFY_TOPIC), { method: "POST", headers: { Title: "Bolum Rehberi" }, body: text });
      if (r.ok) sent++;
      else console.error("ntfy_status", r.status);
    } catch (e) {
      console.error("ntfy_error", String((e && e.message) || e));
    }
  }
  if (!sent) console.error("bildirim_gonderilemedi_veya_kanal_yok", text.slice(0, 200));
  return sent;
}
const once = (env, now, key, ttl) => lim(env, now, { op: "once", key, ttl }).then((r) => !!r.n);
// Haftalık özet: son 7 günün toplamlarını ve en çok önerilen bölümleri bildirir.
async function haftalikOzet(env, st) {
  const S = (k) => st.days.reduce((s, d) => s + (d[k] || 0), 0),
    pc = (a, b) => (b ? Math.round((100 * a) / b) + "%" : "-"),
    er = S("up") + S("ern") + S("ert") + S("erx");
  const top =
    (st.top || [])
      .slice(0, 5)
      .map((x, i) => i + 1 + ") " + x.n + " (" + x.c + ")")
      .join("\n") || "kayıt yok";
  await notify(
    env,
    "📊 Bölüm Rehberi, son 7 gün\nDeğerlendirme: " +
      S("start") +
      " (günlük sınır " +
      DAILY_MAX +
      ")\nSorulara geldi: " +
      S("qa") +
      " (" +
      pc(S("qa"), S("start")) +
      ")\nSonucu istedi: " +
      S("fin") +
      " (" +
      pc(S("fin"), S("start")) +
      ")\nSonuç gördü: " +
      S("res") +
      " (" +
      pc(S("res"), S("start")) +
      ")\nBilgi azdı: " +
      S("low") +
      "\nGeri bildirim: 👍" +
      S("fy") +
      " 🤔" +
      S("fp") +
      " 👎" +
      S("fn") +
      "\nHata: " +
      er +
      " (ağ " +
      S("ern") +
      ", zaman aşımı " +
      S("ert") +
      ", diğer " +
      S("erx") +
      ", DeepSeek " +
      S("up") +
      ")\nEn çok önerilen:\n" +
      top
  );
}
// Günlük sınır uyarısı: %80'e gelince bir, dolunca bir kez (gün başına).
async function kotaUyarisi(env, now, day, t) {
  const p = t.start / DAILY_MAX;
  if (p >= 1) {
    if (await once(env, now, "q100:" + day, 90000))
      await notify(
        env,
        "🚫 Günlük sınıra ulaşıldı (" +
          t.start +
          "/" +
          DAILY_MAX +
          "). Yeni değerlendirme yapılamıyor. Sınırı artırmak için worker.js içindeki DAILY_MAX değerini değiştirip yeniden yayınla."
      );
  } else if (p >= 0.8) {
    if (await once(env, now, "q80:" + day, 90000))
      await notify(env, "⚠️ Günlük sınıra yaklaşıldı: " + t.start + "/" + DAILY_MAX + " (%" + Math.round(p * 100) + ").");
  }
}
// Hata oranı uyarısı: bugün en az 5 hata ve hataların oranı %30 veya üstüyse (6 saatlik pencerede bir kez).
async function hataOraniUyarisi(env, now, day, t) {
  const er = t.up + t.ern + t.ert + t.erx;
  if (er >= 5 && er / Math.max(t.start, er) >= 0.3 && (await once(env, now, "err:" + day + ":" + Math.floor(now / 21600), 21600 * 4)))
    await notify(
      env,
      "⚠️ Hata oranı yüksek bugün: " +
        er +
        " hata (" +
        t.start +
        " değerlendirmeye karşı). Ağ " +
        t.ern +
        ", zaman aşımı " +
        t.ert +
        ", DeepSeek " +
        t.up +
        ", diğer " +
        t.erx +
        ". DeepSeek anahtarını/bakiyesini ve Cloudflare günlüklerini kontrol et."
    );
}
// Site kontrolü: adres açılmıyor ya da sayfada "Bölüm Rehberi" yoksa (6 saatlik pencerede bir kez) bildirir.
async function siteKontrolu(env, now) {
  const url = env.SITE_URL || "https://dau-rehber.pages.dev/";
  let okS = false;
  try {
    const r = await fetch(url, { signal: AbortSignal.timeout(10000) });
    okS = r.ok && (await r.text()).includes("Bölüm Rehberi");
  } catch {}
  if (!okS && (await once(env, now, "site:" + Math.floor(now / 21600), 21600 * 2))) await notify(env, "🔴 Site açılmıyor ya da beklenen içerik yok: " + url);
}
async function monitor(env, cron) {
  if (!env.LIM) return;
  const now = Math.floor(Date.now() / 1000),
    days = [...Array(7)].map((_, i) => gun(Date.now() - i * 864e5)),
    st = await lim(env, now, { op: "stats", days }),
    t = st.days[0],
    day = days[0];
  if (cron == WEEKLY) return haftalikOzet(env, st);
  await kotaUyarisi(env, now, day, t);
  await hataOraniUyarisi(env, now, day, t);
  await siteKontrolu(env, now);
}
// Atomik sayaçlar (tek Durable Object). Kayıtlar süresi dolunca günlük alarmla silinir.
export class Limiter {
  constructor(st) {
    this.s = st.storage;
  }
  // Süresi dolmamış kaydı okur (yoksa ya da dolmuşsa null).
  async oku(k, now) {
    const r = await this.s.get(k);
    return r && r.x > now ? r : null;
  }
  // Kaydı yazar; günlük temizlik alarmı kurulu değilse kurar.
  async yaz(k, r) {
    await this.s.put(k, r);
    if (!(await this.s.getAlarm())) await this.s.setAlarm(Date.now() + 864e5);
  }
  async fetch(req) {
    const a = await req.json();
    return new Response(JSON.stringify(await this.islemYap(a)));
  }
  // İstenen işlemi ilgili metoda yönlendirir; bilinmeyen işlem { err: "bad" } döner.
  islemYap(a) {
    switch (a.op) {
      case "start":
        return this.baslat(a);
      case "call":
        return this.cagri(a);
      case "puan":
        return this.puan(a);
      case "refund":
        return this.iade(a);
      case "pw":
        return this.parola(a);
      case "once":
        return this.birKez(a);
      case "ev":
        return this.asama(a);
      case "rec":
        return this.oneri(a);
      case "stats":
        return this.istatistik(a);
      case "kayit":
        return this.kayitYaz(a);
      case "kgeri":
        return this.kayitGeriBildirim(a);
      case "klist":
        return this.kayitListele(a);
      case "ksil":
        return this.kayitSil();
      default:
        return { err: "bad" };
    }
  }
  // Yeni değerlendirme: günlük toplam sınırı ve kişi sınırını sayar. Yönetici denemeleri günlük istatistiğe ve toplam sınıra sayılmaz.
  async baslat(a) {
    const now = a.now;
    const d = (await this.oku("d:" + a.day, now)) || { n: 0, u: 0, x: now + 864000 };
    if (!a.own && d.n >= a.dailyMax) return { err: "daily" }; // günlük toplam sınır yöneticiyi durdurmaz (test edebilsin), ama onun kendi sınırı vardır
    const r = (await this.oku(a.k, now)) || { n: 0, c: 0, t: now, x: now + a.window };
    if (r.n >= a.max) return { err: "limit", retry: r.t + a.window - now };
    r.n++;
    r.c = 0;
    if (!a.own) {
      d.n++;
      const uk = "u:" + a.day + ":" + a.k;
      if (!(await this.oku(uk, now))) {
        d.u = (d.u || 0) + 1;
        await this.yaz(uk, { x: now + 864000 });
      }
      await this.yaz("d:" + a.day, d);
    }
    await this.yaz(a.k, r);
    return { ok: 1 };
  }
  // Bir değerlendirme içindeki yapay zekâ çağrısı sayısı (kişi başına en çok maxCalls).
  async cagri(a) {
    const now = a.now;
    const r = (await this.oku(a.k, now)) || { n: 0, c: 0, t: now, x: now + a.window };
    if (r.c >= a.maxCalls) return { err: "limit", retry: r.t + a.window - now };
    r.c++;
    await this.yaz(a.k, r);
    return { ok: 1 };
  }
  // Puanlama istekleri: kişi başına pencere içinde en çok a.max istek (yapay zekâ ve değerlendirme sayaçlarından ayrı anahtar).
  async puan(a) {
    const now = a.now;
    const r = (await this.oku(a.k, now)) || { n: 0, t: now, x: now + a.window };
    if (r.n >= a.max) return { err: "limit", retry: r.t + a.window - now };
    r.n++;
    await this.yaz(a.k, r);
    return { ok: 1 };
  }
  // DeepSeek hatasında hakkı geri verir (kişi sayacı ve, yönetici değilse, günlük toplam).
  async iade(a) {
    const now = a.now;
    const r = await this.oku(a.k, now);
    if (r) {
      r[a.f] = Math.max(0, (r[a.f] || 0) - 1);
      await this.yaz(a.k, r);
    }
    if (a.f == "n" && a.day && !a.own) {
      const d = await this.oku("d:" + a.day, now);
      if (d) {
        d.n = Math.max(0, d.n - 1);
        await this.yaz("d:" + a.day, d);
      }
    }
    return { ok: 1 };
  }
  // Yönetici parolası denemeleri: sınıra gelince kilitler; doğru deneme sayılmaz.
  async parola(a) {
    const now = a.now;
    const r = (await this.oku(a.k, now)) || { n: 0, t: now, x: now + a.window };
    if (r.n >= a.max) return { blocked: 1, retry: r.t + a.window - now };
    if (!a.good) {
      r.n++;
      await this.yaz(a.k, r);
    }
    return { ok: 1 };
  }
  // Aynı uyarının tekrarını önler: anahtar ttl süresince bir kez { n: 1 } döner.
  async birKez(a) {
    const now = a.now;
    const k = "al:" + a.key;
    if (await this.oku(k, now)) return { n: 0 };
    await this.yaz(k, { x: now + a.ttl });
    return { n: 1 };
  }
  // Aşama sayacı (günlük, adı ile).
  async asama(a) {
    const now = a.now;
    const k = "e:" + a.day + ":" + a.name,
      r = (await this.oku(k, now)) || { n: 0, x: now + 864000 };
    r.n++;
    await this.yaz(k, r);
    return { ok: 1 };
  }
  // Önerilen bölüm sayacı: günde en çok 150 farklı bölüm adı; listenin ilk adı "1. sıra" sayılır.
  async oneri(a) {
    const now = a.now;
    const c = (await this.oku("rn:" + a.day, now)) || { n: 0, x: now + 864000 };
    for (const [i, nm] of a.names.entries()) {
      const k = "r:" + a.day + ":" + nm;
      let r = await this.oku(k, now);
      if (!r) {
        if (c.n >= 150) continue;
        c.n++;
        r = { n: 0, f: 0, x: now + 864000 };
      }
      r.n++;
      if (i == 0) r.f++;
      await this.yaz(k, r);
    }
    await this.yaz("rn:" + a.day, c);
    return { ok: 1 };
  }
  // Yönetici paneli için son günlerin özeti ve en çok önerilen bölümler.
  async istatistik(a) {
    const now = a.now;
    const tp = {};
    for (const day of a.days)
      for (const [k, v] of await this.s.list({ prefix: "r:" + day + ":" })) {
        if (v.x <= now) continue;
        const n = k.slice(("r:" + day + ":").length),
          t = tp[n] || (tp[n] = { n, c: 0, f: 0 });
        t.c += v.n;
        t.f += v.f || 0;
      }
    const top = Object.values(tp)
      .sort((x, y) => y.c - x.c)
      .slice(0, 30);
    const o = [];
    for (const day of a.days) {
      const d = await this.oku("d:" + day, now),
        e = {};
      for (const n of EVN) e[n] = ((await this.oku("e:" + day + ":" + n, now)) || {}).n || 0;
      o.push({ day, start: d ? d.n : 0, people: d ? d.u || 0 : 0, ...e });
    }
    return { days: o, top };
  }
  // ---- İzinli kayıtlar (yalnızca "kayit" örneğinde): anahtar "k:" + gün + imza; süresi x alanında. Sayaç anahtarlarıyla karışmaz ("k:" ile "k;" arası). ----
  // Yeni kayıt: aynı girdi aynı gün tekrar gelirse yenisi açılmaz; günlük toplam sınır dolunca yazılmaz.
  async kayitYaz(a) {
    const now = a.now,
      k = "k:" + a.kid;
    if (await this.oku(k, now)) return { ok: 1 };
    const c = (await this.oku("kn:" + a.day, now)) || { n: 0, x: now + 864000 };
    if (c.n >= a.dayMax) return { err: "dolu" };
    c.n++;
    await this.yaz("kn:" + a.day, c);
    await this.yaz(k, { ...a.rec, x: now + a.ttl });
    return { ok: 1 };
  }
  // Geri bildirim (y = uydu, p = kısmen, n = uymadı): yalnızca var olan kayda yazılır, son seçim geçerlidir.
  async kayitGeriBildirim(a) {
    const r = await this.oku("k:" + a.kid, a.now);
    if (!r || !["y", "p", "n"].includes(a.f)) return { err: "yok" };
    r.f = a.f;
    await this.s.put("k:" + a.kid, r);
    return { ok: 1 };
  }
  // Yönetici listesi: en yeniden eskiye, sayfa sayfa. once = bu numaradan öncekiler; next boş değilse sonraki sayfa için kullanılır.
  async kayitListele(a) {
    const ham = [...(await this.s.list({ start: "k:", end: a.once ? "k:" + a.once : "k;", reverse: true, limit: a.n }))];
    const items = ham.filter(([, v]) => v.x > a.now).map(([k, v]) => ({ id: k.slice(2), ...v, x: undefined }));
    return { items, next: ham.length == a.n ? ham[ham.length - 1][0].slice(2) : "" };
  }
  // Yönetici: bütün kayıtları siler (geri alınamaz).
  async kayitSil() {
    let n = 0;
    for (;;) {
      const ks = [...(await this.s.list({ start: "k:", end: "k;", limit: 128 })).keys()];
      if (!ks.length) break;
      await this.s.delete(ks);
      n += ks.length;
    }
    return { silinen: n };
  }
  async alarm() {
    const now = Math.floor(Date.now() / 1000);
    // Kayıtlar eskiden yeniye sıralıdır: süresi dolanlar baştan silinir, dolmamışa gelince durulur (hepsi belleğe okunmaz)
    for (;;) {
      const e = [...(await this.s.list({ start: "k:", end: "k;", limit: 128 }))],
        eski = e.filter(([, v]) => v.x <= now).map(([k]) => k);
      if (eski.length) await this.s.delete(eski);
      if (eski.length < e.length || e.length < 128) break;
    }
    // Sayaçlar ve diğerleri ("k:" aralığının dışı)
    for (const o of [{ end: "k:" }, { start: "k;" }]) for (const [k, v] of await this.s.list(o)) if (v.x <= now) await this.s.delete(k);
    // Kayıt kaldıysa alarm yeniden kurulur: yeni kayıt gelmese bile süresi dolanlar zamanında silinir (saklama süresi sözü)
    if ((await this.s.list({ start: "k:", end: "k;", limit: 1 })).size) await this.s.setAlarm(Date.now() + 864e5);
  }
}
