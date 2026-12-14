// Robot denetimi (Cloudflare Turnstile). Amaç: betikle/curl ile toplu değerlendirme başlatıp kotayı ve DeepSeek bütçesini tüketmeyi zorlaştırmak.
// KAPALI başlar: site anahtarı boşsa hiçbir şey yüklenmez ve hiçbir jeton istenmez (sayfa eskisi gibi çalışır).
// Açmak için: Cloudflare panelinden Turnstile "widget" oluştur, aşağıya GENEL site anahtarını yaz (gizli değildir; gizli anahtar yalnızca Worker'da durur).
import { byId } from "../temel/temel.js";

const SITE_ANAHTARI = "0x4AAAAAAGvcbqfr8uGjKZG5"; // örn. "0x4AAAAAAA..." — boşsa denetim kapalı
const BETIK = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit&onload=dauTurnstileHazir"; // Cloudflare adresi aynen kullanılmalı (kopyalanıp başka yerden sunulamaz)
const ZAMAN_ASIMI = 90000;
const BETIK_ZAMAN_ASIMI = 20000;

let betikSozu = null;

// Betik dinamik eklenir ve "onload=dauTurnstileHazir" ile hazır olunca Cloudflare bu fonksiyonu çağırır (Cloudflare belgesindeki yöntem).
// turnstile.ready() KULLANILMAZ: betik async/defer ile yüklendiğinde Cloudflare onu hata olarak reddediyor.
function betigiYukle() {
  if (!betikSozu)
    betikSozu = new Promise((coz, red) => {
      const zaman = setTimeout(() => {
        betikSozu = null;
        red(new Error("Turnstile betiği zamanında hazır olmadı"));
      }, BETIK_ZAMAN_ASIMI);
      window.dauTurnstileHazir = () => {
        clearTimeout(zaman);
        coz();
      };
      const s = document.createElement("script");
      s.src = BETIK;
      s.onerror = () => {
        clearTimeout(zaman);
        betikSozu = null; // sonraki denemede yeniden yüklensin
        red(new Error("Turnstile betiği yüklenemedi"));
      };
      document.head.appendChild(s);
    });
  return betikSozu;
}

// Bir değerlendirmenin ilk isteği için tek kullanımlık jeton alır. Denetim kapalıysa "" döner.
// Çoğu kişide kutu görünmeden çözülür; şüpheli görünen tarayıcıda kutu #cf-kutu içinde belirir ve kişi tıklar.
// Başarısızlıkta HER ZAMAN { code: "captcha" } fırlatır (beklenmedik hata dahil).
export async function robotJetonu() {
  if (!SITE_ANAHTARI) return "";
  const kutu = byId("cf-kutu");
  try {
    await betigiYukle();
  } catch (x) {
    throw { code: "captcha", message: x.message };
  }
  return new Promise((coz, red) => {
    let kimlik = null,
      bitti = false;
    const bitir = (sonuc, deger) => {
      if (bitti) return;
      bitti = true;
      clearTimeout(zaman);
      try {
        if (kimlik !== null) window.turnstile.remove(kimlik);
      } catch {
        // kutu zaten kaldırılmışsa yapacak bir şey yok
      }
      if (kutu) kutu.hidden = true;
      sonuc(deger);
    };
    const zaman = setTimeout(() => bitir(red, { code: "captcha", message: "doğrulama zaman aşımı" }), ZAMAN_ASIMI);
    const hata = (neden) => {
      bitir(red, { code: "captcha", message: "Turnstile: " + neden });
      return true; // hatayı biz ele aldık (Turnstile konsola ayrıca yazmasın)
    };
    try {
      if (kutu) kutu.hidden = false;
      kimlik = window.turnstile.render(kutu, {
        sitekey: SITE_ANAHTARI,
        appearance: "interaction-only", // etkileşim gerekmedikçe görünmez
        callback: (jeton) => bitir(coz, jeton),
        "error-callback": (kod) => hata(String(kod)),
        "timeout-callback": () => hata("zaman aşımı"),
        "expired-callback": () => hata("süresi doldu"),
      });
    } catch (x) {
      hata(String((x && x.message) || x));
    }
  });
}
