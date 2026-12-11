import { byId } from "../temel/temel.js";
import { bolumBilgiSecimi } from "../bilgi/okul-bilgisi.js";

let kktcModu = false;

const BASLIK_METNI = document.querySelector("h1").textContent,
  ALT_BASLIK_METNI = document.querySelector(".hero p").textContent;

const kkApply = () => {
  const on = /(^|[#&])kktc\b/.test(location.hash);
  if (on === kktcModu) return;
  kktcModu = on;
  [byId("pt").closest(".row"), document.querySelector('label[for="sr"]'), byId("sr")].forEach(
    (e) => e && (e.style.display = on ? "none" : ""),
  );
  [...byId("u").options].forEach((o) => {
    const h = on && (o.value == "TC" || o.value == "D");
    o.hidden = h;
    o.disabled = h;
  });
  byId("u").value = on ? "KKTC" : "TC";
  if (on) {
    byId("pt").value = "";
    byId("pn").value = "";
    byId("sr").value = "";
  }
  document.querySelector("h1").textContent = on ? "KKTC’li Öğrenciler İçin Bölüm Rehberi" : BASLIK_METNI;
  document.querySelector(".hero p").textContent = on
    ? "Nelerden hoşlandığını, ilgi alanlarını ve neleri tercih etmediğini bizimle paylaş; sana en uygun bölümleri keşfedelim. Güçlü yönlerini, bölüm seçeneklerinin avantajlarını ve kariyer fırsatlarını birlikte değerlendirelim."
    : ALT_BASLIK_METNI;
  const b = byId("kkb");
  b.textContent = on ? "← Ana sayfaya dön" : "KKTC’li misin? KKTC’ye özel sayfaya geç";
  b.href = on ? "#" : "#kktc";
  byId("qa").innerHTML = "";
  byId("out").innerHTML = "";
  byId("msg").textContent = "";
  bolumBilgiSecimi.onchange();
};

addEventListener("hashchange", kkApply);

kkApply();

const HAK_METNI = byId("lim").textContent,
  YONETICI_ACIK_METNI = "Yönetici modu açık: değerlendirme sınırı uygulanmıyor. (Kapatmak için sayfa altındaki Yönetici bağlantısı)";

export { HAK_METNI, kktcModu, YONETICI_ACIK_METNI };
