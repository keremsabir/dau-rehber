import { DATA_SURUM } from "../veri/veri.js";
import { yerelDepo } from "../temel/yerel-depo.js";
import { byId } from "../temel/temel.js";

// ---------- Aydınlatma ve onay ----------
const KV_SURUM = "4"; // aydınlatma metni önemli ölçüde değişince artır: eski onay geçersiz olur, herkes yeniden onaylar

function consentOk() {
  return yerelDepo.get("dr_kvkk") == KV_SURUM;
}

// İsteğe bağlı kayıt izni (ana onaydan ayrı kutu): işaretliyse seçilen cevaplar ve öneriler, doğruluk testi için sunucuda 365 gün saklanır.
// Ana onay yoksa geçersizdir; metin yeni sürüme geçince (KV_SURUM artınca) yeniden işaretlenmesi gerekir.
function kayitIzni() {
  return consentOk() && yerelDepo.get("dr_kayit") == KV_SURUM;
}

let kvOnce = null,
  kvBekle = false;

function kvKapat() {
  const m = byId("kv");
  if (!m) return;
  m.classList.remove("on");
  if (kvOnce && kvOnce.focus) kvOnce.focus({ preventScroll: true });
}

function showKvkk() {
  const m = byId("kv");
  if (!m) return;
  kvOnce = document.activeElement;
  m.classList.add("on");
  setTimeout(() => {
    const h = byId("kvh");
    if (h) {
      h.setAttribute("tabindex", "-1");
      h.focus({ preventScroll: true });
    }
  }, 30);
  byId("kvk").style.display = "";
  byId("kvx").checked = consentOk();
  byId("kvy").checked = kayitIzni();
  byId("kvb").disabled = !byId("kvx").checked;
  byId("kvb").style.display = consentOk() ? "none" : "";
}

function wipeLocal() {
  ["dr_f", "dr_s"].forEach((k) => yerelDepo.del(k));
}

function initKvkk() {
  const m = byId("kv");
  if (!m) return;
  byId("kvx").onchange = () => (byId("kvb").disabled = !byId("kvx").checked);
  // Kayıt kutusu: ana onay zaten verilmişse hemen kaydedilir (kutuyu kaldırmak yeni değerlendirmelerin kaydını durdurur); verilmemişse "Kabul ediyorum" ile birlikte kaydedilir
  const kayitKaydet = () => (byId("kvy").checked ? yerelDepo.set("dr_kayit", KV_SURUM) : yerelDepo.del("dr_kayit"));
  byId("kvy").onchange = () => consentOk() && kayitKaydet();
  byId("kvb").onclick = () => {
    if (!byId("kvx").checked) return;
    yerelDepo.set("dr_kvkk", KV_SURUM);
    kayitKaydet();
    kvKapat();
    if (kvBekle) {
      kvBekle = false;
      const g = byId("go");
      if (g && !g.disabled) g.click();
    }
  };
  byId("kvk").onclick = () => ((kvBekle = false), kvKapat());
  // Klavye: Esc yalnızca onay zaten verilmişse kapatır; Tab pencerenin içinde döner
  document.addEventListener("keydown", (ev) => {
    if (!m.classList.contains("on")) return;
    if (ev.key == "Escape") return ((kvBekle = false), kvKapat());
    if (ev.key != "Tab") return;
    const f = [...m.querySelectorAll("button,input,a[href]")].filter((x) => !x.disabled && x.offsetParent !== null);
    if (!f.length) return;
    const ilk = f[0],
      son = f[f.length - 1];
    if (ev.shiftKey && (document.activeElement == ilk || document.activeElement == byId("kvh"))) (ev.preventDefault(), son.focus());
    else if (!ev.shiftKey && document.activeElement == son) (ev.preventDefault(), ilk.focus());
  });
  byId("kvd").onclick = () => {
    wipeLocal();
    byId("kvd").textContent = "Silindi ✓";
  };
  const a = byId("kva");
  if (a)
    a.onclick = (e) => {
      e.preventDefault();
      showKvkk();
    };
  const dv = byId("dsv");
  if (dv) dv.textContent = " Puan verileri: " + DATA_SURUM.ad + ", güncelleme " + DATA_SURUM.tarih + ".";
}

export function setKvBekle(v) {
  return (kvBekle = v);
}

export { consentOk, initKvkk, kayitIzni, KV_SURUM, kvBekle, showKvkk, wipeLocal };
