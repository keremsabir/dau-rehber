import { LANG } from "../dil/dil.js";

// Duyuru / bakım mesajı. Sayfanın en üstünde bir uyarı şeridi gösterir.
// Kullanım: tr (ve istersen en) içine mesajı yaz, siteyi yeniden yayınla. Boş bırakılırsa hiçbir şey görünmez.
// Örnek: const DUYURU = { tr: "Bugün 14:00-15:00 arası bakım yapılacak, değerlendirme geçici olarak çalışmayabilir.", en: "" };
const DUYURU = { tr: "", en: "" };

(function () {
  const m = typeof LANG != "undefined" && LANG === "en" && DUYURU.en ? DUYURU.en : DUYURU.tr;
  if (!m) return;
  const d = document.createElement("div");
  d.setAttribute("role", "status");
  d.style.cssText = "background:#fff4e8;color:#14213d;border-bottom:2px solid #f97316;padding:10px 16px;text-align:center;font-size:.95rem";
  d.textContent = m;
  document.body.insertBefore(d, document.body.firstChild);
})();
