import { LANG } from "../dil/dil.js";
import { htmlKacis, SUNUCU_RED_KODLARI } from "../temel/temel.js";
import { setMsg } from "../temel/durum.js";
import { olayGonder } from "../sonuc/sonuc-kartlari.js";
import { robotJetonu } from "./robot.js";

const API = /^test\./.test(location.hostname) ? "https://dau-rehber-api-test.kermes979.workers.dev" : "https://dau-rehber-api.kermes979.workers.dev"; // test.dau-rehber.pages.dev adresi test Worker'ını kullanır

let istekJetonu = null,
  istekAdimi = 0,
  yoneticiOturumu = "";

try {
  localStorage.removeItem("dau_owner"); // eski sürüm parolayı burada saklıyordu: temizle
} catch {
  // depo kapalıysa (gizli sekme gibi) eski kaydı silmek şart değil
}

try {
  yoneticiOturumu = sessionStorage.getItem("dau_ses") || ""; // parola değil, 2 saatlik oturum jetonu; sekme kapanınca silinir
} catch {
  // depo kapalıysa oturum yok sayılır; yönetici yeniden giriş yapar
}

// İngilizce arayüzde AI'dan İngilizce cevap istenir (JSON anahtarları ve verilen bölüm adları aynen kalır)
const LANG_NOT =
  LANG === "en"
    ? "\n\nIMPORTANT: The student uses the English interface. Write every text value in your JSON answer in clear, simple English. Keep JSON keys exactly as specified, and copy program names exactly as they are given in this prompt."
    : "";

async function callApi(p) {
  const adim = istekAdimi + 1,
    cf = adim == 1 ? await robotJetonu() : ""; // robot denetimi yalnızca değerlendirmenin ilk isteğinde; denetim kapalıysa ""
  istekAdimi = adim;
  let r;
  try {
    r = await fetch(API, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ step: istekAdimi, prompt: p + LANG_NOT, token: istekJetonu, ses: yoneticiOturumu, cf }),
      signal: AbortSignal.timeout(75000),
    });
  } catch (x) {
    throw { code: x && x.name == "TimeoutError" ? "timeout" : "net", message: "sunucuya bağlanılamadı. Sayfa adresi: " + location.origin + " → API: " + API };
  }
  const d = await r.json().catch(() => ({}));
  if (r.status == 403 && d.error == "token") throw { code: "token" };
  if (r.status == 403 && d.error == "captcha") throw { code: "captcha" };
  if (r.status == 429) throw { code: d.error == "daily" ? "daily" : "limit", retry: d.retry };
  if (!r.ok)
    throw {
      code: "err",
      message: "HTTP " + r.status + " · " + (d.error || "") + (d.status ? " · DeepSeek " + d.status : "") + (d.detail ? " · " + d.detail : ""),
    };
  if (d.token) istekJetonu = d.token;
  return JSON.parse(
    String(d.content)
      .replace(/```json|```/g, "")
      .trim()
  );
}

// Yazı yazılmadıysa profil çağrısı yoktur: DeepSeek'e gitmeden hakkı say ve oturum jetonunu al.
async function beginApi() {
  const cf = await robotJetonu();
  let r;
  try {
    r = await fetch(API, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ begin: true, ses: yoneticiOturumu, cf }),
      signal: AbortSignal.timeout(30000),
    });
  } catch (x) {
    throw { code: x && x.name == "TimeoutError" ? "timeout" : "net", message: "sunucuya bağlanılamadı." };
  }
  const d = await r.json().catch(() => ({}));
  if (r.status == 403 && d.error == "captcha") throw { code: "captcha" };
  if (r.status == 429) throw { code: d.error == "daily" ? "daily" : "limit", retry: d.retry };
  if (!r.ok || !d.token) throw { code: "err", message: "HTTP " + r.status + " · " + (d.error || "") };
  istekJetonu = d.token;
  istekAdimi = 1;
}

function fail(e) {
  e = e || {};
  const c = e.code,
    t =
      c == "limit"
        ? "12 saatlik 3 değerlendirme hakkını kullandın. Yaklaşık " + Math.max(1, Math.ceil((e.retry || 0) / 3600)) + " saat sonra tekrar deneyebilirsin."
        : c == "daily"
          ? "Bugünlük genel kota doldu, yarın tekrar dene."
          : c == "puan_limit"
            ? "Bu sayfa için hesaplama hakkın doldu (12 saatte en fazla 300 hesaplama). Yaklaşık " +
              Math.max(1, Math.ceil((e.retry || 0) / 3600)) +
              " saat sonra tekrar deneyebilirsin."
            : c == "timeout"
              ? "Sunucu zamanında cevap vermedi. Biraz bekleyip tekrar dene."
              : c == "token"
                ? "Oturumun süresi doldu. Sayfayı yenileyip baştan başlaman gerekiyor."
                : c == "captcha"
                  ? "Robot olmadığın doğrulanamadı. Sayfayı yenileyip tekrar dene; olmazsa başka bir tarayıcıyla dene."
                  : "Bir sorun oluştu, tekrar dene.";
  const en = c == "net" ? "ern" : c == "timeout" ? "ert" : SUNUCU_RED_KODLARI.includes(c) ? "" : "erx";
  if (en) olayGonder(en);
  setMsg(
    '<span class="err">' +
      htmlKacis(t) +
      "</span><br><small>Teknik ayrıntı: " +
      htmlKacis((e.label || "?") + " / " + (c || "hata") + (e.message ? " · " + e.message : "")) +
      "</small>"
  );
}

export function setIstekJetonu(v) {
  return (istekJetonu = v);
}

export function setIstekAdimi(v) {
  return (istekAdimi = v);
}

export function setYoneticiOturumu(v) {
  return (yoneticiOturumu = v);
}

export { API, beginApi, callApi, fail, istekAdimi, istekJetonu, yoneticiOturumu };
