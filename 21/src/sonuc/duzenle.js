import { byId } from "../temel/temel.js";
import { oturumDurumu, setMsg } from "../temel/durum.js";
import { HAYALET_DUGME_STILI } from "../sorular/sorular.js";
import { aktifSihirbaz } from "../sorular/sihirbaz.js";
import { finish } from "./sonuc.js";

// ===== Sonuçtan sonra cevapları düzenleme =====
const sigMain = () =>
    [...document.querySelectorAll("#qaw input:checked")]
      .map((x) => x.name + "=" + x.value)
      .sort()
      .join("|"),
  sigText = () => [...document.querySelectorAll("#qaw textarea")].map((x) => x.value.trim()).join("|");

function finEtiket() {
  const f = byId("fin");
  if (!f) return;
  if (oturumDurumu.editing) f.textContent = sigMain() != oturumDurumu.sigDone ? "Tekrar hesapla" : "Sonuçlara dön";
  else f.textContent = ["oq0"].some((k) => byId(k) && byId(k).value.trim()) ? "Devam" : "Geç";
}

const edBar = () =>
  '<div class="card noprint" id="edbar"><b>Cevaplarını değiştirmek ister misin?</b><p class="mu" style="margin:4px 0 0"><small>Sorulara dönüp cevapları değiştirebilirsin. Sıralama, sen "Tekrar hesapla"ya basınca yenilenir.</small></p><div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px"><button type="button" id="edbtn" style="' +
  HAYALET_DUGME_STILI +
  '">Cevaplarımı düzenle</button>' +
  (oturumDurumu.stale ? '<button type="button" id="rfbtn" style="width:auto;padding:8px 16px">Açıklamaları yenile</button>' : "") +
  "</div>" +
  (oturumDurumu.stale
    ? '<p class="mu" style="margin:8px 0 0"><small>Açıklamalar eski cevaplarına göre. Yenilemek 1-2 yapay zekâ hakkı harcar. Yazılı kutuları değiştirdiysen yazdıkların yalnızca yenilerken hesaba katılır; sıralama biraz değişebilir.</small></p>'
    : "") +
  "</div>";

function bindEdit() {
  if (byId("edbtn")) byId("edbtn").onclick = editStart;
  if (byId("rfbtn")) byId("rfbtn").onclick = refreshAI;
}

function editStart() {
  oturumDurumu.editing = 1;
  oturumDurumu.noAdapt = 1; // düzenlerken bütün seçenekler görünsün, adım atlanmasın
  byId("out").style.display = "none";
  byId("qa").style.display = "";
  if (aktifSihirbaz) aktifSihirbaz.show(0);
  byId("fin").disabled = false;
  finEtiket();
  setMsg("Cevaplarını değiştirebilirsin. Son adımda “Tekrar hesapla” ya da “Sonuçlara dön” düğmesine bas.");
  byId("qa").scrollIntoView({ behavior: "smooth" });
}

function finEdit() {
  const ch = sigMain() != oturumDurumu.sigDone,
    tx = sigText() != oturumDurumu.sigTextDone;
  if (tx) oturumDurumu.textDirty = 1;
  if (!ch) {
    // hiçbir şey değişmediyse (ya da yalnızca yazı değiştiyse) eski sonuç aynen geri gelir
    if (tx) {
      oturumDurumu.stale = 1;
      oturumDurumu.sigTextDone = sigText();
      if (byId("edbar")) byId("edbar").outerHTML = edBar();
      bindEdit();
    }
    oturumDurumu.editing = 0;
    byId("qa").style.display = "none";
    byId("out").style.display = "";
    setMsg("");
    byId("out").scrollIntoView({ behavior: "smooth" });
    return;
  }
  oturumDurumu.oldTxt = {};
  (oturumDurumu.show || []).forEach((x, i) => {
    const e = byId("dt" + i);
    if (e && e.className === "") oturumDurumu.oldTxt[x.p.id] = e.innerHTML;
  });
  oturumDurumu.recalc = 1;
  oturumDurumu.noGate = 1;
  oturumDurumu.C = null;
  finish();
}

function refreshAI() {
  oturumDurumu.refresh = 1;
  oturumDurumu.noGate = 1;
  oturumDurumu.dk = null;
  if (oturumDurumu.textDirty) {
    oturumDurumu.textDirty = 0;
    oturumDurumu.r2 = null;
    oturumDurumu.C = null;
  }
  finish();
}

export { bindEdit, edBar, finEdit, finEtiket, sigMain, sigText };
