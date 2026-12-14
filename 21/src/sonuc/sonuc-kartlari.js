import { bolumKartlari } from "../veri/kartlar.js";
import { pickBtn } from "./liste.js";
import { bolumAdi, BOYUT_TURLERI, BOYUTLAR, byId, htmlKacis, PROGRAMLAR } from "../temel/temel.js";
import { kacinilanBoyutlar, warn } from "../analiz/analiz.js";
import { API, istekJetonu } from "../ag/api.js";
import { INDIRIM_BILGISI, infoBox } from "../bilgi/okul-bilgisi.js";
import { chance, girisIhtimali } from "../bilgi/taban-puan.js";
import { oturumDurumu } from "../temel/durum.js";
import { elemeGrubu, elemeUyarisi, elNote } from "../sorular/eleme.js";
import { finish } from "./sonuc.js";

// ===== Uyum yardımcıları: bant, örtüşme/çatışma, profil düzenleme, tercih katmanları =====
const bolumAilesi = (p) => {
  const g = elemeGrubu(p);
  return g ? g[1] : p.n;
};

// Bant, öğrencinin kendi puan dağılımına göre belirlenir (medyan ve sapma); dağılım düzse "Çok uyumlu" verilmez
// Ekranda gösterilen yüzde: 85'e kadar aynen, üstü yavaşça sıkışır ve 95'e yaklaşır (yakın bölümler hepsi %95 görünmesin)
const dispS = (u) => (u <= 85 ? Math.round(u) : Math.min(SMAX, Math.round(85 + (SMAX - 85) * (1 - Math.exp(-(u - 85) / 20)))));

const SMAX = 95; // ekranda gösterilen en yüksek uyum yüzdesi (%99 aşırı kesin görünüyordu)

const uyumBandi = (s, p) => {
    const b =
      oturumDurumu.bsd >= 8 && s >= oturumDurumu.bm + 1.5 * oturumDurumu.bsd
        ? "Çok uyumlu"
        : s >= oturumDurumu.bm + 0.5 * oturumDurumu.bsd
          ? "Uyumlu"
          : "Kısmen uyumlu";
    // sevmediğini belirttiğin alan bölümde yoğunsa ("Dikkat" uyarısı varsa) en üst etiket verilmez
    return b == "Çok uyumlu" && p && kacinilanBoyutlar.some((i) => (p.v[i] ?? 0) >= 6) ? "Uyumlu" : b;
  },
  bandTag = (s, p) => `<span class="tag${uyumBandi(s, p) == "Çok uyumlu" ? " ok" : ""}">${uyumBandi(s, p)} · %${s}</span>`;

const tierOf = (p) => {
  const o = girisIhtimali(p, oturumDurumu.pn, oturumDurumu.pt, oturumDurumu.sr);
  return o ? (o.x == "Yüksek ihtimalle girer" ? "Güvenli" : o.x.startsWith("Taban puana") ? "Hedef" : "İddialı") : null;
};

const tierTag = (p) => {
  const t = tierOf(p);
  return t ? `<span class="tag${t == "Güvenli" ? " ok" : ""}">${t}</span>` : "";
};

const simTag = (p) =>
  oturumDurumu.fm && oturumDurumu.fm.has(bolumAilesi(p)) ? `<span class="tag">${htmlKacis(bolumAdi(oturumDurumu.fm.get(bolumAilesi(p))))} benzeri</span>` : "";

function ortusmeCelisme(p) {
  const v = oturumDurumu.v,
    kn = oturumDurumu.kn,
    ov = [],
    cf = [];
  BOYUTLAR.forEach((n, i) => {
    if (!kn[i]) return;
    const g = BOYUT_TURLERI[i],
      pv = p.v[i] ?? 4,
      x = v[i];
    if (g != "T" && x >= 6 && pv >= 6 && Math.abs(pv - x) <= 2) ov.push([i, Math.min(x, pv)]);
    const c = g == "Y" ? pv - x : g == "I" ? (pv > x ? pv - x : 0.7 * (x - pv)) : x <= 3 && pv >= 7 ? pv - x - 2 : 0;
    if (c >= 3) cf.push([i, c]);
  });
  const t = (a) =>
    a
      .sort((a, b) => b[1] - a[1])
      .slice(0, 2)
      .map((a) => BOYUTLAR[a[0]]);
  return { ov: t(ov), cf: t(cf) };
}

const whyHtml = (p) => {
  const d = oturumDurumu.v
      .map((x, i) => [i, x, p.v[i] ?? 4])
      .filter(([i, x, pv]) => BOYUT_TURLERI[i] != "T" && oturumDurumu.kn[i] && x >= 6 && pv >= 6)
      .sort((a, b) => Math.min(b[1], b[2]) - Math.min(a[1], a[2]) || b[1] - a[1]),
    ev = d.find(([i]) => oturumDurumu.evd && oturumDurumu.evd[i]);
  if (!d.length)
    return `<div class="is" style="margin-top:8px"><b>Neden bu bölüm?</b> Cevaplarında bu bölümle belirgin örtüşen bir yön çıkmadı; sıralama genel uyuma dayanıyor.</div>`;
  const ad = d
    .slice(0, 2)
    .map(([i]) => BOYUTLAR[i].toLocaleLowerCase("tr"))
    .join(" ve ");
  return `<div class="is" style="margin-top:8px"><b>Neden bu bölüm?</b> ${ev ? `"${htmlKacis(String(oturumDurumu.evd[ev[0]]).slice(0, 80))}" cevabın ve ` : ""}${ev ? "diğer yanıtların" : "Yanıtların"} ${htmlKacis(ad)} alanlarında bölümün istediği düzeye yakın olduğunu gösteriyor.</div>`;
};

const ovHtml = (p) => {
  const o = ortusmeCelisme(p),
    top = BOYUTLAR.map((n, i) => [i, p.v[i] ?? 4])
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map((a) => BOYUTLAR[a[0]]);
  return (
    whyHtml(p) +
    `<details class="mu" style="margin-top:8px"><summary><small>Ayrıntı: örtüşen yönler</small></summary>` +
    `<div class="mu" style="margin-top:8px"><div><b style="color:var(--ok)">En çok örtüşen:</b> ${o.ov.length ? htmlKacis(o.ov.join(", ")) : "belirgin yok"}</div><div><b style="color:var(--no)">En çok çatışan:</b> ${o.cf.length ? htmlKacis(o.cf.join(", ")) : "belirgin yok"}</div><div>Bölümde öne çıkanlar: ${htmlKacis(top.join(", "))}</div></div></details>`
  );
};

const ocard = (p) =>
  `<div style="margin-top:10px">${/y/.test(p.f) ? '<span class="tag">yetenek sınavı</span>' : ""}${INDIRIM_BILGISI[p.id] ? "" : '<div class="mu">2026 yerleştirme tablosunda bu programı göremedim; kontenjanını okuldan doğrula.</div>'}${warn(p)}${elemeUyarisi(p)}${elNote(p)}${ovHtml(p)}${bkHtml(p)}${chance(p, oturumDurumu.pn, oturumDurumu.pt, oturumDurumu.sr)}${infoBox(p)}${pickBtn(p)}</div>`;

const tierCard = (l) => {
  if (!(oturumDurumu.sr || (oturumDurumu.pn && oturumDurumu.pt))) return "";
  const b = {};
  l.forEach((x) => {
    const t = tierOf(x.p);
    if (t && (!b[t] || x.u > b[t].u)) b[t] = x;
  });
  const o = ["İddialı", "Hedef", "Güvenli"].filter((t) => b[t]);
  return o.length > 1
    ? `<div class="card"><h2>Tercih listesi önerisi</h2><p>Farklı risk seviyelerinden seçmek işini sağlama alır: ${o.map((t) => `<b>${t}</b>: ${htmlKacis(bolumAdi(b[t].p))}`).join(" · ")}.</p><p class="mu"><small>Okulun yayınladığı puan ve sıralamaya göre kaba bir ayrımdır; kesin sonuç değildir.</small></p></div>`
    : "";
};

const profHtml = (v, kn, cur) =>
  `<div style="margin-top:12px"><b>İlgi, yetenek ve çalışma koşulu profilin</b> <small class="mu">Yanlış gördüğün çubuğu kaydır, sonra Yeniden hesapla'ya bas. Soluk satırlar için bilgi yetersizdi.</small><div style="margin:8px 0"><label for="cpS">Bölümle karşılaştır</label><select id="cpS">${oturumDurumu.show.map((x) => `<option value="${x.p.id}">${htmlKacis(bolumAdi(x.p))}</option>`).join("")}</select></div>` +
  BOYUTLAR.map(
    (n, i) =>
      `<div style="display:grid;grid-template-columns:1.3fr 1.6fr 70px;gap:8px;align-items:center;margin:4px 0;opacity:${kn[i] ? 1 : 0.55}"><label for="pv${i}" style="margin:0;font-size:.85rem">${htmlKacis(n)}</label><input type="range" id="pv${i}" min="0" max="9" value="${v[i]}" style="padding:0;border:0;background:none"><small id="pp${i}">bölüm: ${cur.v[i] ?? 4}</small></div>`
  ).join("") +
  `<button id="recalc" style="margin-top:8px">Yeniden hesapla</button></div>`;

function bindProf() {
  const cs = byId("cpS");
  if (!cs) return;
  cs.onchange = () => {
    const p = PROGRAMLAR.find((q) => q.id == cs.value);
    BOYUTLAR.forEach((_, i) => (byId("pp" + i).textContent = "bölüm: " + (p.v[i] ?? 4)));
  };
  BOYUTLAR.forEach(
    (_, i) =>
      (byId("pv" + i).oninput = (e) => {
        e.target.dataset.t = 1;
        e.target.parentNode.style.opacity = 1;
      })
  );
  byId("recalc").onclick = () => {
    oturumDurumu.ve = oturumDurumu.ve || [];
    BOYUTLAR.forEach((_, i) => {
      const e = byId("pv" + i);
      if (e.dataset.t) oturumDurumu.ve[i] = +e.value;
    });
    byId("fin").disabled = true;
    finish();
  };
}

const olayGonder = (n) => {
  if (!istekJetonu) return;
  try {
    fetch(API, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ ev: n, token: istekJetonu }),
    }).catch(() => {});
  } catch {
    // sayaç isteği başarısız olursa kullanıcıya yansımaz
  }
};

const bkHtml = (p) => {
  const k = typeof bolumKartlari != "undefined" && bolumKartlari[p.n];
  return k
    ? `<div class="is" style="margin-top:10px"><b>Kısaca bu bölüm</b><div><b>Ne öğrenilir:</b> ${htmlKacis(k.o)}</div><div><b>Mezunlar nerede çalışır:</b> ${htmlKacis(k.i)}</div><div><b>Sık yapılan yanlış beklenti:</b> ${htmlKacis(k.y)}</div><small>Genel bilgidir; okulun güncel programını ayrıca kontrol et.</small></div>`
    : "";
};

const fbCard = () =>
  '<div class="card" id="fbc"><h2>Bu öneriler sana uydu mu?</h2><p class="mu">Tek dokunuşla cevapla; sadece bu seçim sayılır, yazdıkların veya cevapların gönderilmez.</p><div style="display:flex;gap:8px;flex-wrap:wrap"><button class="fbb" data-f="fy" style="flex:1;min-width:90px;margin-top:8px">Uydu</button><button class="fbb" data-f="fp" style="flex:1;min-width:90px;margin-top:8px">Kısmen</button><button class="fbb" data-f="fn" style="flex:1;min-width:90px;margin-top:8px">Uymadı</button></div></div>';

const bindFb = () => {
  document.querySelectorAll("#fbc .fbb").forEach((b) => {
    b.onclick = () => {
      olayGonder(b.dataset.f);
      const c = byId("fbc");
      if (c) c.innerHTML = '<h2>Teşekkürler</h2><p class="mu">Geri bildirimin kaydedildi. Bu bilgi önerileri iyileştirmek için sayılıyor.</p>';
    };
  });
};

const duzeyEtiketi = (x) => (x >= 7 ? "yüksek" : x <= 3 ? "düşük" : "orta");

const closeCard = (show, kn) => {
  if (show.length < 2 || Math.abs(show[0].s - show[1].s) > 3) return "";
  const [a, b] = show,
    df = BOYUTLAR.map((n, i) => ({ n, i, d: Math.abs((a.p.v[i] ?? 4) - (b.p.v[i] ?? 4)) }))
      .filter((x) => BOYUT_TURLERI[x.i] != "T" && (!kn || kn[x.i]) && x.d >= 3)
      .sort((x, y) => y.d - x.d)
      .slice(0, 2);
  return `<div class="card"><h2>İlk iki öneri birbirine çok yakın</h2><p><b>${htmlKacis(bolumAdi(a.p))}</b> ve <b>${htmlKacis(bolumAdi(b.p))}</b> senin profilinle neredeyse aynı uyumda (%${a.s} ve %${b.s}). Bu yüzden sıralamayı kesin sayma.${df.length ? " İkisini ayıran en belirgin fark: " + df.map((x) => "<b>" + htmlKacis(x.n) + "</b> (" + htmlKacis(bolumAdi(a.p)) + ": " + duzeyEtiketi(a.p.v[x.i] ?? 4) + ", " + htmlKacis(bolumAdi(b.p)) + ": " + duzeyEtiketi(b.p.v[x.i] ?? 4) + ")").join(" ve ") + ". Hangisini daha çok istediğini düşünmek kararı kolaylaştırır." : ""}</p></div>`;
};

export {
  bandTag,
  bindFb,
  bindProf,
  bkHtml,
  bolumAilesi,
  closeCard,
  dispS,
  duzeyEtiketi,
  fbCard,
  ocard,
  olayGonder,
  ortusmeCelisme,
  ovHtml,
  profHtml,
  simTag,
  tierCard,
  tierOf,
  tierTag,
  uyumBandi,
};
