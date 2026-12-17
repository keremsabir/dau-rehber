import { bolumKartlari } from "../veri/kartlar.js";
import { pickBtn } from "./liste.js";
import { bolumAdi, BOYUTLAR, byId, htmlKacis } from "../temel/temel.js";
import { warn } from "../analiz/analiz.js";
import { API, istekJetonu } from "../ag/api.js";
import { puanIstegi } from "../ag/puan.js";
import { IKILI_SORULAR } from "../sorular/sorular.js";
import { INDIRIM_BILGISI, infoBox } from "../bilgi/okul-bilgisi.js";
import { chance, girisIhtimali } from "../bilgi/taban-puan.js";
import { oturumDurumu } from "../temel/durum.js";
import { elemeGrubu, elemeUyarisi, elNote } from "../sorular/eleme.js";
import { finish } from "./sonuc.js";
import { kayitIzni } from "../arayuz/onay.js";

// ===== Uyum yardımcıları: bant, örtüşme/çatışma, profil düzenleme, tercih katmanları =====
const bolumAilesi = (p) => {
  const g = elemeGrubu(p);
  return g ? g[1] : p.n;
};

// Uyum bandı ("Çok uyumlu" / "Uyumlu" / "Kısmen uyumlu") ve ekranda gösterilen yüzde artık sunucuda hesaplanır; burada yalnızca gösterilir.
// x.band: öğrencinin sevmediği alan bölümde yoğunsa en üst etiketin bir basamak düşürüldüğü hâl; x.band0: düşürme uygulanmamış hâl.
const bandTag = (x) => `<span class="tag${x.band == "Çok uyumlu" ? " ok" : ""}">${x.band} · %${x.s}</span>`;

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

// Örtüşen / çatışan boyutların adları (sunucu boyut numarası verir)
const boyutAdlari = (l) => (l || []).map((i) => BOYUTLAR[i]);

const whyHtml = (x) => {
  const w = x.why;
  if (!w.n)
    return `<div class="is" style="margin-top:8px"><b>Neden bu bölüm?</b> Cevaplarında bu bölümle belirgin örtüşen bir yön çıkmadı; sıralama genel uyuma dayanıyor.</div>`;
  const ad = w.dims.map((i) => BOYUTLAR[i].toLocaleLowerCase("tr")).join(" ve "),
    ev = w.ev && evCevabi(w.ev);
  return `<div class="is" style="margin-top:8px"><b>Neden bu bölüm?</b> ${ev ? `"${htmlKacis(String(ev).slice(0, 80))}" cevabın ve ` : ""}${ev ? "diğer yanıtların" : "Yanıtların"} ${htmlKacis(ad)} alanlarında bölümün istediği düzeye yakın olduğunu gösteriyor.</div>`;
};

// Sunucu, kanıt olarak kullanılan cevabı [soru numarası, seçenek] olarak bildirir; metni tarayıcıdaki soru tablosundan çözülür.
const evCevabi = ([, q, c]) => (typeof c == "number" && IKILI_SORULAR[q] ? IKILI_SORULAR[q][1 + c] : "");

const ovHtml = (x) => {
  const top = boyutAdlari(x.top);
  return (
    whyHtml(x) +
    `<details class="mu" style="margin-top:8px"><summary><small>Ayrıntı: örtüşen yönler</small></summary>` +
    `<div class="mu" style="margin-top:8px"><div><b style="color:var(--ok)">En çok örtüşen:</b> ${x.ov.length ? htmlKacis(boyutAdlari(x.ov).join(", ")) : "belirgin yok"}</div><div><b style="color:var(--no)">En çok çatışan:</b> ${x.cf.length ? htmlKacis(boyutAdlari(x.cf).join(", ")) : "belirgin yok"}</div><div>Bölümde öne çıkanlar: ${htmlKacis(top.join(", "))}</div></div></details>`
  );
};

const ocard = (x) => {
  const p = x.p;
  return `<div style="margin-top:10px">${/y/.test(p.f) ? '<span class="tag">yetenek sınavı</span>' : ""}${INDIRIM_BILGISI[p.id] ? "" : '<div class="mu">2026 yerleştirme tablosunda bu programı göremedim; kontenjanını okuldan doğrula.</div>'}${warn(x)}${elemeUyarisi(p)}${elNote(p)}${ovHtml(x)}${bkHtml(p)}${chance(p, oturumDurumu.pn, oturumDurumu.pt, oturumDurumu.sr)}${infoBox(p)}${pickBtn(p)}</div>`;
};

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

// "Bölüm: N" etiketleri: seçili bölümün 14 boyuttaki değeri. İlk bölümünki sonuçla birlikte gelir; diğerleri seçilince sunucudan istenir.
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
  cs.onchange = async () => {
    const id = cs.value,
      yaz = (v) => BOYUTLAR.forEach((_, i) => (byId("pp" + i).textContent = "bölüm: " + (v ? (v[i] ?? 4) : "?")));
    oturumDurumu.bolumV = oturumDurumu.bolumV || {};
    if (!oturumDurumu.bolumV[id]) {
      cs.setAttribute("aria-busy", "true");
      try {
        oturumDurumu.bolumV[id] = (await puanIstegi("bolum", { g: oturumDurumu.sonGirdi, id })).v;
      } catch {
        // sunucuya ulaşılamadı: etiketler "?" kalır; bölümü yeniden seçince tekrar denenir
      }
      cs.removeAttribute("aria-busy");
    }
    if (cs.value == id) yaz(oturumDurumu.bolumV[id]); // bu arada başka bölüm seçildiyse eski cevap yazılmaz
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
      // uydu/kısmen/uymadı: izinli kayıt varsa numarası da gider, sunucu seçimi o kayda ekler
      body: JSON.stringify({ ev: n, token: istekJetonu, ...(/^f[ypn]$/.test(n) && oturumDurumu.kid ? { kid: oturumDurumu.kid } : {}) }),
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
  '<div class="card" id="fbc"><h2>Bu öneriler sana uydu mu?</h2><p class="mu">' +
  (kayitIzni() && oturumDurumu.kid
    ? "Tek dokunuşla cevapla. Kayıt izni verdiğin için bu seçim, bu sonucunla birlikte (yazdıkların olmadan) saklanır."
    : "Tek dokunuşla cevapla; sadece bu seçim sayılır, yazdıkların veya cevapların gönderilmez.") +
  '</p><div style="display:flex;gap:8px;flex-wrap:wrap"><button class="fbb" data-f="fy" style="flex:1;min-width:90px;margin-top:8px">Uydu</button><button class="fbb" data-f="fp" style="flex:1;min-width:90px;margin-top:8px">Kısmen</button><button class="fbb" data-f="fn" style="flex:1;min-width:90px;margin-top:8px">Uymadı</button></div></div>';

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

// İlk iki öneri çok yakınsa uyarı kartı. yakin: sunucunun bulduğu en belirgin iki fark [{ i: boyut no, a: ilk bölümün düzeyi, b: ikincinin düzeyi }].
const closeCard = (show, yakin) => {
  if (show.length < 2 || Math.abs(show[0].s - show[1].s) > 3) return "";
  const [a, b] = show,
    df = yakin || [];
  return `<div class="card"><h2>İlk iki öneri birbirine çok yakın</h2><p><b>${htmlKacis(bolumAdi(a.p))}</b> ve <b>${htmlKacis(bolumAdi(b.p))}</b> senin profilinle neredeyse aynı uyumda (%${a.s} ve %${b.s}). Bu yüzden sıralamayı kesin sayma.${df.length ? " İkisini ayıran en belirgin fark: " + df.map((x) => "<b>" + htmlKacis(BOYUTLAR[x.i]) + "</b> (" + htmlKacis(bolumAdi(a.p)) + ": " + x.a + ", " + htmlKacis(bolumAdi(b.p)) + ": " + x.b + ")").join(" ve ") + ". Hangisini daha çok istediğini düşünmek kararı kolaylaştırır." : ""}</p></div>`;
};

export {
  bandTag,
  bindFb,
  bindProf,
  bkHtml,
  bolumAilesi,
  closeCard,
  duzeyEtiketi,
  fbCard,
  ocard,
  olayGonder,
  ovHtml,
  profHtml,
  simTag,
  tierCard,
  tierOf,
  tierTag,
};
