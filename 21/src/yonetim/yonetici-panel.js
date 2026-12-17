import { admCsv, admHtml } from "./yonetici-yardimci.js";
import { byId } from "../temel/temel.js";
import { API, setYoneticiOturumu, yoneticiOturumu } from "../ag/api.js";
import { HAK_METNI } from "../arayuz/kktc.js";
import { KAYIT_PANELI_HTML, kayitPaneliBagla } from "./kayit-paneli.js";

async function admLoad() {
  const a = byId("adm");
  if (!yoneticiOturumu) {
    a.style.display = "none";
    return;
  }
  a.style.display = "block";
  byId("admt").textContent = "Yükleniyor...";
  try {
    const r = await fetch(API, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ stats: 1, ses: yoneticiOturumu }),
      }),
      d = await r.json();
    if (r.status == 403) {
      // oturum süresi doldu (2 saat) ya da jeton geçersiz: çıkış yap, yeniden giriş iste
      setYoneticiOturumu("");
      try {
        sessionStorage.removeItem("dau_ses");
      } catch {
        // depo kapalıysa silinecek bir şey yoktur
      }
      byId("lim").textContent = HAK_METNI;
      byId("admt").textContent = "Oturum süresi doldu. Yönetici bağlantısıyla yeniden giriş yap.";
      return;
    }
    if (!r.ok || !d.days) throw 0;
    byId("admt").innerHTML = admHtml(d) + KAYIT_PANELI_HTML;
    byId("admcsv").onclick = admCsv;
    kayitPaneliBagla();
  } catch {
    byId("admt").textContent = "İstatistik alınamadı.";
  }
}

byId("admr").onclick = admLoad;

export { admLoad };
