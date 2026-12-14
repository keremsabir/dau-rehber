import { alanOf } from "../sorular/alan.js";
import { YETENEKLER } from "../sorular/yetenek.js";
import { bolumAdi, BOYUTLAR, htmlKacis, PROGRAMLAR, uyrukaUygun } from "../temel/temel.js";
import { barajDurumu } from "../bilgi/taban-puan.js";
import { oturumDurumu } from "../temel/durum.js";
import { elOut } from "../sorular/eleme.js";
import { ortusmeCelisme } from "./sonuc-kartlari.js";

// ===== Sonuçtan sonra soru: "Neden şu bölüm çıkmadı?" (yapay zekâ kullanmaz, hak harcamaz, en fazla 5 soru) =====
const ASK_MAX = 5;

function askCard() {
  const opts = [...PROGRAMLAR]
    .sort((a, b) => bolumAdi(a).localeCompare(bolumAdi(b), "tr"))
    .map((p) => `<option value="${htmlKacis(p.id)}">${htmlKacis(bolumAdi(p))}</option>`)
    .join("");
  return `<div class="card noprint" id="askc"><h2>Merak ettiğin bir bölüm var mı?</h2><p class="mu">Bir bölüm seç; önerilerde neden çıkmadığını ya da hangi sırada olduğunu söyleyeyim. En fazla ${ASK_MAX} soru sorabilirsin.</p><label for="askS">Bölüm</label><select id="askS">${opts}</select><button id="askB" type="button">Neden çıkmadı?</button><div id="askR" aria-live="polite" style="margin-top:10px"></div></div>`;
}

function whyNot(p) {
  const x = oturumDurumu.all.find((y) => y.p == p),
    pr = oturumDurumu.pool.findIndex((y) => y.p == p) + 1,
    L = [];
  if (oturumDurumu.show.some((y) => y.p == p)) return "<p>Bu bölüm zaten önerilerinin arasında, yukarıdaki kartına bak.</p>";
  if (!oturumDurumu.lv.includes(p.l)) L.push("Seçtiğin düzeyde (lisans / ön lisans) değil.");
  if (!uyrukaUygun(p, oturumDurumu.u)) L.push("Uyruk seçimine göre bu programa başvuru açık olmayabilir.");
  const b = barajDurumu(p, oturumDurumu.sr, oturumDurumu.pt);
  if (b)
    L.push(
      b.k == "tur"
        ? `${htmlKacis(b.a)} için ${htmlKacis(b.t)} puan türü gerekiyor; sen ${htmlKacis(oturumDurumu.pt || "puan türü belirtmedin")}.`
        : `${htmlKacis(b.a)} için başarı sırası ${b.m.toLocaleString("tr-TR")} ve daha iyi olmalı; senin sıran ${oturumDurumu.sr.toLocaleString("tr-TR")}.`
    );
  if (elOut(p)) L.push("Evet / Hayır sorularındaki cevapların bu bölümün temel şartlarıyla uyuşmadı.");
  if (x) exclReasons(x).forEach((r) => L.push(htmlKacis(r.charAt(0).toLocaleUpperCase("tr") + r.slice(1)) + "."));
  if ((oturumDurumu.al || []).length && !alanOf(p).some((id) => oturumDurumu.al.includes(id)) && !(oturumDurumu.wants || []).includes(p))
    L.push("Seçtiğin ilgi alanlarının dışında kaldığı için puanı biraz düştü.");
  const o = ortusmeCelisme(p);
  if (!L.length) {
    const son = Math.min(...oturumDurumu.show.map((y) => y.s));
    L.push(`Elemeye takılmadı ama puanı ${x ? x.s : "?"}; önerilen en düşük puan ${son}. Uygun ${oturumDurumu.pool.length} program arasında ${pr}. sırada.`);
  }
  return (
    "<ul>" +
    L.map((t) => "<li>" + t + "</li>").join("") +
    "</ul>" +
    (o.cf.length ? `<p class="mu">En çok çatışan yönler: ${htmlKacis(o.cf.join(", "))}.</p>` : "") +
    (o.ov.length ? `<p class="mu">Örtüşen yönler: ${htmlKacis(o.ov.join(", "))}.</p>` : "")
  );
}

function bindAsk() {
  const b = document.getElementById("askB");
  if (!b) return;
  let n = 0;
  b.onclick = () => {
    const r = document.getElementById("askR");
    if (n >= ASK_MAX) {
      r.textContent = "Bu sonuç için soru hakkın doldu. Daha fazlası için bölüm kartlarındaki ayrıntılara bakabilirsin.";
      return;
    }
    const p = PROGRAMLAR.find((q) => q.id == document.getElementById("askS").value);
    if (!p) return;
    n++;
    r.innerHTML = `<b>${htmlKacis(bolumAdi(p))}</b>${whyNot(p)}<small class="mu">Kalan soru hakkı: ${ASK_MAX - n}</small>`;
  };
}

// "Neden çıkmadı?" gerekçeleri: olmazsa olmaz boyut, yetenek ve kaçınma eşleşmeleri
function exclReasons(x) {
  const ad = (i) => BOYUTLAR[i].toLocaleLowerCase("tr"),
    R = [];
  ((x.cs && x.cs.low) || []).forEach((i) => R.push(ad(i) + " konusunda zorlandığını belirttin"));
  ((x.sk && x.sk.low) || []).forEach((s) => R.push(YETENEKLER[s].toLocaleLowerCase("tr") + " yeteneğinde zorlanacağını söyledin"));
  const av = (oturumDurumu.avc || []).filter((i) => x.p.v[i] >= 6);
  if (av.length) R.push("kaçındığın şeylerle çatışıyor (" + av.map(ad).join(", ") + ")");
  return R;
}

// Sonuç sayfasında kısa özet: puanı yüksek olduğu halde öğrencinin cevapları yüzünden elenen bölümler
function exclNote() {
  if (!oturumDurumu.all || !oturumDurumu.show || !oturumDurumu.show.length) return "";
  const alt = Math.min(...oturumDurumu.show.map((y) => y.s)),
    ex = oturumDurumu.all
      .filter(
        (x) =>
          !oturumDurumu.show.some((y) => y.p == x.p) &&
          x.raw != null &&
          uyrukaUygun(x.p, oturumDurumu.u) &&
          (!oturumDurumu.lv || oturumDurumu.lv.includes(x.p.l)) &&
          exclReasons(x).some((r) => !/çatışıyor/.test(r))
      )
      // sınıra yakın olanlar ya da öğrencinin seçtiği alandaki ve genel olarak yüksek puanlı (sessizce kaybolmaması gereken) bölümler
      .filter((x) => x.raw >= alt - 5 || (alanOf(x.p).some((id) => (oturumDurumu.al || []).includes(id)) && x.raw >= 55))
      .sort(
        (a, b) =>
          (alanOf(b.p).some((id) => (oturumDurumu.al || []).includes(id)) ? 1 : 0) - (alanOf(a.p).some((id) => (oturumDurumu.al || []).includes(id)) ? 1 : 0) ||
          b.raw - a.raw
      )
      .slice(0, 4);
  if (!ex.length) return "";
  return (
    '<div class="card noprint"><h2>Neden bazı bölümler çıkmadı?</h2><p class="mu"><small>Bunlar genel olarak sana yakın olsa da cevaplarına göre önermedik:</small></p><ul>' +
    ex.map((x) => "<li><b>" + htmlKacis(bolumAdi(x.p)) + ":</b> " + htmlKacis(exclReasons(x).join("; ")) + ".</li>").join("") +
    "</ul></div>"
  );
}

export { askCard, bindAsk, exclNote, exclReasons, whyNot };
