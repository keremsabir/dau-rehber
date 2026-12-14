// Cloudflare Worker: DeepSeek vekil sunucusu. IP başına 12 saatte 3 değerlendirme, günlük tavan, imzalı jeton.
// Sayaçlar Durable Object'te (Limiter) tutulur: sayım atomiktir, paralel isteklerle sınır aşılamaz.
// Kısa adlar (okumayı kolaylaştırmak için): b = istek gövdesi, h = CORS başlıkları, org = isteğin geldiği adres, okO = adres izinli mi,
// ip/ipk = istemci IP'si / IP'nin imzalı (düz metin olmayan) anahtarı, own = yönetici oturumu mu, st = adım sayısı (1 = ilk istek),
// day = gün anahtarı (Türkiye saati), lim(...) = Limiter sayacına istek, J(...) = JSON yanıtı, EVN = izlenen aşama adları, PRE = izinli prompt başlangıçları, cf = Turnstile (robot denetimi) jetonu.
const WINDOW = 43200,
  MAX_EVAL = 3,
  MAX_CALLS = 8,
  DAILY_MAX = 400, // günlük toplam değerlendirme sınırı (herkes birlikte); %80'de ve %100'de bildirim gider
  OWNER_MAX_EVAL = 1000, // yönetici oturumu: sınırsız değil, çok yüksek sınır (parola sızsa bile maliyet sınırlı kalır)
  OWNER_MAX_CALLS = 100,
  PW_MAX = 10,
  PW_WINDOW = 21600,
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
const lim = (env, now, o) =>
  env.LIM.get(env.LIM.idFromName("main"))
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

async function handle(req, env) {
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
  if (req.method == "OPTIONS") return new Response(null, { headers: h });
  if (req.method != "POST" || !okO) return J({ error: "forbidden" }, 403, h);
  if (!env.TOKEN_SECRET || !env.DEEPSEEK_API_KEY || !env.LIM) return J({ error: "config" }, 500, h); // gizli anahtar veya sayaç eksikse kapalı kal
  if (+req.headers.get("content-length") > 80000) return J({ error: "big" }, 413, h);
  let b;
  try {
    const tx = await req.text();
    if (tx.length > 80000) return J({ error: "big" }, 413, h);
    b = JSON.parse(tx);
  } catch {
    return J({ error: "bad" }, 400, h);
  }
  if (!b || typeof b != "object") return J({ error: "bad" }, 400, h);
  const now = Math.floor(Date.now() / 1000),
    raw = req.headers.get("CF-Connecting-IP") || "x",
    ip = raw.includes(":") && !raw.includes(".") ? v6(raw) : raw,
    day = gun(Date.now()); // IPv6: /64 ağ
  const ipk = (await sign(env, "ip:" + ip)).slice(0, 32); // IP düz metin saklanmaz
  // yönetici girişi: parola yalnızca "login" isteğinde gönderilir (IP başına 6 saatte en fazla 10 yanlış deneme; doğru parola da kilitliyken reddedilir).
  // Doğruysa 2 saat geçerli, IP'ye bağlı, imzalı bir oturum jetonu (ses) döner; tarayıcı parolayı değil bu jetonu tutar.
  if (typeof b.login == "string" && b.login) {
    if (!env.OWNER_KEY) return J({ ok: false }, 200, h);
    const good = eq(b.login, env.OWNER_KEY),
      x = await lim(env, now, { op: "pw", k: "pw:" + ipk, window: PW_WINDOW, max: PW_MAX, good });
    if (x.blocked) return J({ error: "pw_limit", retry: x.retry }, 429, h);
    if (!good) return J({ ok: false }, 200, h);
    const ex = now + 7200;
    return J({ ok: true, ses: ex + "." + (await sign(env, "own:" + ip + "." + ex)) }, 200, h);
  }
  let own = false;
  if (typeof b.ses == "string" && b.ses) {
    const [ex, sg] = b.ses.split(".");
    own = !!ex && +ex >= now && eq(sg || "", await sign(env, "own:" + ip + "." + ex));
  }
  if (b.stats) {
    if (!own) return J({ error: "forbidden" }, 403, h);
    return J({ ...(await lim(env, now, { op: "stats", days: [...Array(7)].map((_, i) => gun(Date.now() - i * 864e5)) })), max: DAILY_MAX }, 200, h);
  } // yalnızca yönetici
  const tokOk = async () => {
    const [ex, sg] = String(b.token || "").split(".");
    return !!ex && +ex >= now && eq(sg || "", await sign(env, ip + "." + ex));
  };
  if (Array.isArray(b.rec)) {
    if (await tokOk()) {
      const ns = b.rec
        .slice(0, 6)
        .map((x) => String(x).slice(0, 70))
        .filter((x) => /^[\p{L}\p{N} ,.\-()/'’]+$/u.test(x));
      if (ns.length) await lim(env, now, { op: "rec", day, names: ns });
    }
    return J({ ok: 1 }, 200, h);
  } // önerilen bölüm sayacı: yalnızca bölüm adları, geçerli jeton ister
  if (typeof b.ev == "string") {
    const [ex, sg] = String(b.token || "").split(".");
    if (ex && +ex >= now && eq(sg || "", await sign(env, ip + "." + ex)) && EVN.includes(b.ev)) await lim(env, now, { op: "ev", day, name: b.ev });
    return J({ ok: 1 }, 200, h);
  } // aşama sayacı: geçerli jeton ister, hak harcamaz
  if (b.begin === true) {
    // yazısız mod: DeepSeek çağrılmaz; yalnızca değerlendirme hakkı sayılır ve oturum jetonu verilir
    if (!own && !(await robotMu(env, b.cf))) return J({ error: "captcha" }, 403, h); // robot denetimi hak sayılmadan ÖNCE: reddedilen istek hak yemez
    const x = await lim(env, now, {
      op: "start",
      k: (own ? "own:" : "ip:") + ipk,
      window: WINDOW,
      max: own ? OWNER_MAX_EVAL : MAX_EVAL,
      day,
      dailyMax: DAILY_MAX,
      own,
    });
    if (x.err) return J({ error: x.err, retry: x.retry }, 429, h);
    const exp = now + 7200;
    return J({ token: exp + "." + (await sign(env, ip + "." + exp)) }, 200, h);
  }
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
    return J({ error: "bad" }, 400, h);
  const k = (own ? "own:" : "ip:") + ipk; // yönetici sayacı ayrı tutulur: yöneticinin denemeleri öğrenci hakkını yemez
  let token = null;
  if (st == 1) {
    if (!own && !(await robotMu(env, b.cf))) return J({ error: "captcha" }, 403, h);
    const x = await lim(env, now, { op: "start", k, window: WINDOW, max: own ? OWNER_MAX_EVAL : MAX_EVAL, day, dailyMax: DAILY_MAX, own });
    if (x.err) return J({ error: x.err, retry: x.retry }, 429, h);
    const exp = now + 7200;
    token = exp + "." + (await sign(env, ip + "." + exp));
  } else {
    const [exp, sig] = String(b.token || "").split(".");
    if (!exp || +exp < now || !eq(sig || "", await sign(env, ip + "." + exp))) return J({ error: "token" }, 403, h);
    const x = await lim(env, now, { op: "call", k, window: WINDOW, maxCalls: own ? OWNER_MAX_CALLS : MAX_CALLS, own });
    if (x.err) return J({ error: x.err, retry: x.retry }, 429, h);
  }
  const refund = async () => {
    await lim(env, now, { op: "ev", day, name: "up" });
    await lim(env, now, { op: "refund", k, f: st == 1 ? "n" : "c", day, own });
  };
  let res;
  try {
    res = await fetch("https://api.deepseek.com/chat/completions", {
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
  } catch (e) {
    console.error("upstream_fetch", String((e && e.message) || e));
    await refund();
    return J({ error: "upstream" }, 502, h);
  }
  if (!res.ok) {
    await refund();
    const tx = await res.text().catch(() => "");
    console.error("upstream_status", res.status, tx.slice(0, 200));
    return J({ error: "upstream", status: res.status, detail: env.DEBUG == "1" ? tx.slice(0, 160) : undefined }, 502, h);
  } // DEBUG=1 iken DeepSeek hata metnini de döndürür; sorun çözülünce kapat
  const d = await res.json();
  if (d.choices?.[0]?.finish_reason == "length") {
    console.error("upstream_length", st);
    await refund();
    return J({ error: "upstream", status: "length" }, 502, h);
  }
  return J({ content: d.choices?.[0]?.message?.content || "", token }, 200, h);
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
async function monitor(env, cron) {
  if (!env.LIM) return;
  const now = Math.floor(Date.now() / 1000),
    days = [...Array(7)].map((_, i) => gun(Date.now() - i * 864e5)),
    st = await lim(env, now, { op: "stats", days }),
    t = st.days[0],
    day = days[0];
  if (cron == WEEKLY) {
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
    return;
  }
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
  const url = env.SITE_URL || "https://dau-rehber.pages.dev/";
  let okS = false;
  try {
    const r = await fetch(url, { signal: AbortSignal.timeout(10000) });
    okS = r.ok && (await r.text()).includes("Bölüm Rehberi");
  } catch {}
  if (!okS && (await once(env, now, "site:" + Math.floor(now / 21600), 21600 * 2))) await notify(env, "🔴 Site açılmıyor ya da beklenen içerik yok: " + url);
}
// Atomik sayaçlar (tek Durable Object). Kayıtlar süresi dolunca günlük alarmla silinir.
export class Limiter {
  constructor(st) {
    this.s = st.storage;
  }
  async fetch(req) {
    const a = await req.json(),
      now = a.now,
      R = (o) => new Response(JSON.stringify(o));
    const g = async (k) => {
        const r = await this.s.get(k);
        return r && r.x > now ? r : null;
      },
      put = async (k, r) => {
        await this.s.put(k, r);
        if (!(await this.s.getAlarm())) await this.s.setAlarm(Date.now() + 864e5);
      };
    if (a.op == "start") {
      const d = (await g("d:" + a.day)) || { n: 0, u: 0, x: now + 864000 };
      if (!a.own && d.n >= a.dailyMax) return R({ err: "daily" }); // günlük toplam sınır yöneticiyi durdurmaz (test edebilsin), ama onun kendi sınırı vardır
      const r = (await g(a.k)) || { n: 0, c: 0, t: now, x: now + a.window };
      if (r.n >= a.max) return R({ err: "limit", retry: r.t + a.window - now });
      r.n++;
      r.c = 0;
      if (!a.own) {
        // yönetici denemeleri günlük istatistiğe ve toplam sınıra sayılmaz
        d.n++;
        const uk = "u:" + a.day + ":" + a.k;
        if (!(await g(uk))) {
          d.u = (d.u || 0) + 1;
          await put(uk, { x: now + 864000 });
        }
        await put("d:" + a.day, d);
      }
      await put(a.k, r);
      return R({ ok: 1 });
    }
    if (a.op == "call") {
      const r = (await g(a.k)) || { n: 0, c: 0, t: now, x: now + a.window };
      if (r.c >= a.maxCalls) return R({ err: "limit", retry: r.t + a.window - now });
      r.c++;
      await put(a.k, r);
      return R({ ok: 1 });
    }
    if (a.op == "refund") {
      const r = await g(a.k);
      if (r) {
        r[a.f] = Math.max(0, (r[a.f] || 0) - 1);
        await put(a.k, r);
      }
      if (a.f == "n" && a.day && !a.own) {
        const d = await g("d:" + a.day);
        if (d) {
          d.n = Math.max(0, d.n - 1);
          await put("d:" + a.day, d);
        }
      }
      return R({ ok: 1 });
    }
    if (a.op == "pw") {
      const r = (await g(a.k)) || { n: 0, t: now, x: now + a.window };
      if (r.n >= a.max) return R({ blocked: 1, retry: r.t + a.window - now });
      if (!a.good) {
        r.n++;
        await put(a.k, r);
      }
      return R({ ok: 1 });
    }
    if (a.op == "once") {
      const k = "al:" + a.key;
      if (await g(k)) return R({ n: 0 });
      await put(k, { x: now + a.ttl });
      return R({ n: 1 });
    }
    if (a.op == "ev") {
      const k = "e:" + a.day + ":" + a.name,
        r = (await g(k)) || { n: 0, x: now + 864000 };
      r.n++;
      await put(k, r);
      return R({ ok: 1 });
    }
    if (a.op == "rec") {
      const c = (await g("rn:" + a.day)) || { n: 0, x: now + 864000 };
      for (const [i, nm] of a.names.entries()) {
        const k = "r:" + a.day + ":" + nm;
        let r = await g(k);
        if (!r) {
          if (c.n >= 150) continue;
          c.n++;
          r = { n: 0, f: 0, x: now + 864000 };
        }
        r.n++;
        if (i == 0) r.f++;
        await put(k, r);
      }
      await put("rn:" + a.day, c);
      return R({ ok: 1 });
    }
    if (a.op == "stats") {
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
        const d = await g("d:" + day),
          e = {};
        for (const n of EVN) e[n] = ((await g("e:" + day + ":" + n)) || {}).n || 0;
        o.push({ day, start: d ? d.n : 0, people: d ? d.u || 0 : 0, ...e });
      }
      return R({ days: o, top });
    }
    return R({ err: "bad" });
  }
  async alarm() {
    const now = Math.floor(Date.now() / 1000);
    for (const [k, v] of await this.s.list()) if (v.x <= now) await this.s.delete(k);
  }
}
