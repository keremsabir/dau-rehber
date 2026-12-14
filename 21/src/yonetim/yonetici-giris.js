import { byId } from "../temel/temel.js";
import { API, setYoneticiOturumu, yoneticiOturumu } from "../ag/api.js";
import { HAK_METNI, YONETICI_ACIK_METNI } from "../arayuz/kktc.js";
import { admLoad } from "./yonetici-panel.js";

if (yoneticiOturumu) {
  byId("lim").textContent = YONETICI_ACIK_METNI;
  admLoad();
}

byId("ow").onclick = (e) => {
  e.preventDefault();
  if (yoneticiOturumu) {
    setYoneticiOturumu("");
    try {
      sessionStorage.removeItem("dau_ses");
    } catch {
      // depo kapalıysa silinecek bir şey yoktur
    }
    byId("lim").textContent = HAK_METNI;
    byId("adm").style.display = "none";
    return;
  }
  const b = byId("owb");
  b.style.display = b.style.display == "none" ? "block" : "none";
};

byId("pws").onclick = async () => {
  const k = byId("pw").value.trim();
  if (!k) return;
  byId("pwm").textContent = "Kontrol ediliyor...";
  try {
    const r = await fetch(API, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ login: k }),
      }),
      d = await r.json().catch(() => ({}));
    if (r.status == 429) {
      byId("pwm").textContent = "Çok fazla yanlış deneme. Yaklaşık " + Math.max(1, Math.ceil((d.retry || 0) / 3600)) + " saat sonra tekrar dene.";
      return;
    }
    if (d.ok) {
      setYoneticiOturumu(d.ses);
      try {
        sessionStorage.setItem("dau_ses", yoneticiOturumu);
      } catch {
        // depo kapalıysa oturum yalnızca bu sayfa açıkken geçerli kalır
      }
      byId("pw").value = "";
      byId("pwm").textContent = "";
      byId("owb").style.display = "none";
      byId("lim").textContent = YONETICI_ACIK_METNI;
      admLoad();
    } else byId("pwm").textContent = "Şifre yanlış.";
  } catch {
    byId("pwm").textContent = "Sunucuya bağlanılamadı.";
  }
};
