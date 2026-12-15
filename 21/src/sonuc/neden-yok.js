import { YETENEKLER } from "../sorular/yetenek.js";
import { bolumAdi, BOYUTLAR, htmlKacis, PROGRAMLAR, uyrukaUygun } from "../temel/temel.js";
import { barajDurumu } from "../bilgi/taban-puan.js";
import { oturumDurumu } from "../temel/durum.js";
import { elOut } from "../sorular/eleme.js";
import { puanIstegi } from "../ag/puan.js";

// ===== Sonuçtan sonra soru: "Neden şu bölüm çıkmadı?" (yapay zekâ kullanmaz, hak harcamaz, en fazla 5 soru) =====
const ASK_MAX = 5;

function askCard() {
  const opts = [...PROGRAMLAR]
    .sort((a, b) => bolumAdi(a).localeCompare(bolumAdi(b), "tr"))
    .map((p) => `<option value="${htmlKacis(p.id)}">${htmlKacis(bolumAdi(p))}</option>`)
    .join("");
  return `<div class="card noprint" id="askc"><h2>Merak ettiğin bir bölüm var mı?</h2><p class="mu">Bir bölüm seç; önerilerde neden çıkmadığını ya da hangi sırada olduğunu söyleyeyim. En fazla ${ASK_MAX} soru sorabilirsin.</p><label for="askS">Bölüm</label><select id="askS">${opts}</select><button id="askB" type="button">Neden çıkmadı?</button><div id="askR" aria-live="polite" style="margin-top:10px"></div></div>`;
}

// Bölümün profil sayıları tarayıcıda olmadığı için dışlanma nedenleri sunucudan istenir (aynı cevaplarla yeniden hesaplanır).
async function whyNot(p) {
  if (oturumDurumu.show.some((y) => y.p == p)) return "<p>Bu bölüm zaten önerilerinin arasında, yukarıdaki kartına bak.</p>";
  const d = await puanIstegi("neden", { g: oturumDurumu.sonGirdi, id: p.id }),
    L = [];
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
  exclReasons(d.dislama).forEach((r) => L.push(htmlKacis(r.charAt(0).toLocaleUpperCase("tr") + r.slice(1)) + "."));
  if (d.alanDisi) L.push("Seçtiğin ilgi alanlarının dışında kaldığı için puanı biraz düştü.");
  const o = d.oc;
  if (!L.length) L.push(`Elemeye takılmadı ama puanı ${d.kart.s}; önerilen en düşük puan ${d.son}. Uygun ${d.havuz} program arasında ${d.sira}. sırada.`);
  const ad = (l) => l.map((i) => BOYUTLAR[i]);
  return (
    "<ul>" +
    L.map((t) => "<li>" + t + "</li>").join("") +
    "</ul>" +
    (o.cf.length ? `<p class="mu">En çok çatışan yönler: ${htmlKacis(ad(o.cf).join(", "))}.</p>` : "") +
    (o.ov.length ? `<p class="mu">Örtüşen yönler: ${htmlKacis(ad(o.ov).join(", "))}.</p>` : "")
  );
}

function bindAsk() {
  const b = document.getElementById("askB");
  if (!b) return;
  let n = 0;
  b.onclick = async () => {
    const r = document.getElementById("askR");
    if (n >= ASK_MAX) {
      r.textContent = "Bu sonuç için soru hakkın doldu. Daha fazlası için bölüm kartlarındaki ayrıntılara bakabilirsin.";
      return;
    }
    const p = PROGRAMLAR.find((q) => q.id == document.getElementById("askS").value);
    if (!p) return;
    n++;
    r.setAttribute("aria-busy", "true");
    let html;
    try {
      html = await whyNot(p);
    } catch {
      n--; // sunucuya ulaşılamadı: soru hakkı harcanmaz
      html = '<p class="err">Hesaplama sunucusuna ulaşılamadı. Biraz sonra tekrar dene.</p>';
    }
    r.innerHTML = `<b>${htmlKacis(bolumAdi(p))}</b>${html}<small class="mu">Kalan soru hakkı: ${ASK_MAX - n}</small>`;
    r.removeAttribute("aria-busy");
  };
}

// "Neden çıkmadı?" gerekçeleri: olmazsa olmaz boyut, yetenek ve kaçınma eşleşmeleri. d: sunucunun bildirdiği { cs: boyutlar, sk: yetenekler, av: boyutlar }.
function exclReasons(d) {
  const ad = (i) => BOYUTLAR[i].toLocaleLowerCase("tr"),
    R = [];
  (d.cs || []).forEach((i) => R.push(ad(i) + " konusunda zorlandığını belirttin"));
  (d.sk || []).forEach((s) => R.push(YETENEKLER[s].toLocaleLowerCase("tr") + " yeteneğinde zorlanacağını söyledin"));
  if ((d.av || []).length) R.push("kaçındığın şeylerle çatışıyor (" + d.av.map(ad).join(", ") + ")");
  return R;
}

// Sonuç sayfasında kısa özet: puanı yüksek olduğu halde öğrencinin cevapları yüzünden elenen bölümler (sunucu seçer)
function exclNote() {
  const ex = oturumDurumu.exclNote || [];
  if (!ex.length) return "";
  return (
    '<div class="card noprint"><h2>Neden bazı bölümler çıkmadı?</h2><p class="mu"><small>Bunlar genel olarak sana yakın olsa da cevaplarına göre önermedik:</small></p><ul>' +
    ex.map((x) => "<li><b>" + htmlKacis(bolumAdi(PROGRAMLAR.find((p) => p.id == x.id))) + ":</b> " + htmlKacis(exclReasons(x).join("; ")) + ".</li>").join("") +
    "</ul></div>"
  );
}

export { askCard, bindAsk, exclNote, exclReasons, whyNot };
