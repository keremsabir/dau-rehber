import { byId } from "../temel/temel.js";
import { oturumDurumu } from "../temel/durum.js";
import { puanIstegi } from "../ag/puan.js";
import { hamCevaplar } from "./toplama.js";

// ===== Dinamik soru akışı: önceki cevaplara göre sonraki ekranlar şekillenir =====
// Sevmediğini ya da zorlandığını belirttiğin konu başka bir soruda yeni kılıkla tekrar karşına çıkmaz.
// Hangi seçeneğin gizleneceğine, hangi grubun öne alınacağına ve hangi ikili sorunun otomatik cevaplanacağına SUNUCU karar verir
// (ağırlık tabloları tarayıcıda yoktur); burada yalnızca gelen karar ekrana uygulanır. Sunucuya ulaşılamazsa bütün seçenekler görünür kalır.

// Adımın bir sonraki / önceki adıma otomatik geçmesi
const gec = (st, dir) => {
  const go = st.querySelector(dir < 0 ? "[data-go=back]" : "[data-go=next]");
  if (go) setTimeout(() => go.click(), 40);
};

// Sunucuya sorulacak adım türü: ikili soru (ab), seçim grupları (ch), kaçınılanlar (av) ya da çoklu detay sorusu (dqm)
const adimTuru = (st) =>
  st.querySelector("input[name^=ab]")
    ? "ab"
    : st.querySelector("input[name=ch]")
      ? "ch"
      : st.querySelector("input[name=av]")
        ? "av"
        : st.querySelector("input[name^=dqm]")
          ? "dqm"
          : null;

// Gizlenen seçenek sayısını ve "Hepsini göster" düğmesini adımın altına yazar.
function not(st, id, n, extra) {
  let e = byId(id);
  if (!e) {
    e = document.createElement("p");
    e.id = id;
    e.className = "mu";
    const nav = st.querySelector("[data-go]");
    (nav ? nav.parentNode : st).insertAdjacentElement("beforebegin", e);
  }
  e.className = "";
  e.hidden = !n;
  e.style.cssText = n
    ? "margin:14px 0;padding:14px 16px;border:2px solid var(--a2,#b45309);border-radius:12px;background:rgba(245,158,11,.12);font-size:1.05rem;line-height:1.5;font-weight:600"
    : "";
  e.innerHTML = n
    ? "Cevaplarına göre " +
      n +
      " seçenek gizlendi" +
      (extra || "") +
      '.<br><button type="button" class="adall" style="width:auto;background:transparent;box-shadow:none;border:0;text-decoration:underline;padding:6px 0 0;color:inherit;cursor:pointer;font:inherit">Hepsini göster</button>'
    : "";
  const b = e.querySelector(".adall");
  if (b)
    b.onclick = () => (
      (oturumDurumu.noAdapt = 1),
      st.querySelectorAll("label.rd,h3.chg,.opts").forEach((x) => (x.hidden = false)),
      (e.innerHTML = ""),
      (e.style.cssText = ""),
      (e.hidden = true)
    );
}

// Seçeneklerden sunucunun gizle dediklerini gizler (işaretli olanlar zaten gizlenmez). Gizlenen sayısını döndürür.
function gizle(st, liste) {
  const g = new Set(liste);
  let n = 0;
  [...st.querySelectorAll("label.rd")].forEach((l) => {
    const inp = l.querySelector("input"),
      gizli = g.has(+inp.value) && !inp.checked;
    l.hidden = !!gizli;
    if (gizli) n++;
  });
  return n;
}

// Sunucunun kararını adıma uygular.
function uygula(st, karar, tur) {
  if (tur == "ab") {
    if (karar.oto == null) return;
    const n = +st.querySelector("input[name^=ab]").name.slice(2),
      sec = st.querySelector("input[name=ab" + n + '][value="' + karar.oto + '"]');
    if (sec && !st.querySelector("input:checked")) sec.checked = true;
    return "oto";
  }
  if (tur == "ch") {
    const n = gizle(st, karar.gizle),
      groups = [...st.querySelectorAll("h3.chg")].map((h) => ({ h, o: h.nextElementSibling }));
    groups.forEach((g) => {
      const vis = [...g.o.querySelectorAll("label.rd")].filter((l) => !l.hidden);
      g.h.hidden = g.o.hidden = !vis.length;
    });
    // grupların yeni sırası: sunucu, tarayıcının gönderdiği mevcut sıraya göre grup numaralarını sıralar
    const nav = st.querySelector("[data-go]").parentNode;
    karar.sira.forEach((gi) => {
      const g = groups.find((x) => +x.h.dataset.gi == gi);
      if (!g) return;
      nav.insertAdjacentElement("beforebegin", g.h);
      nav.insertAdjacentElement("beforebegin", g.o);
    });
    not(st, "chd", n, ", ilgini çeken gruplar öne alındı");
    return;
  }
  if (tur == "av") {
    not(st, "avd", gizle(st, karar.gizle), " (bunlardan zaten kaçındığını belirttin)");
    return;
  }
  const gi = +st.querySelector("input[name^=dqm]").name.slice(3),
    n = gizle(st, karar.gizle);
  not(st, "dqd" + gi, n, "");
  if (![...st.querySelectorAll("label.rd")].some((l) => !l.hidden))
    setTimeout(() => (st.querySelector("[data-go=next]") || {}).click && st.querySelector("[data-go=next]").click(), 60);
}

async function adaptStep(st, dir) {
  try {
    if (!st || oturumDurumu.noAdapt) return;
    // Kaçınma adımı: yalnızca kan/bakım/konuşma gibi risk taşıyan alanlarda (sağlık, eğitim, hukuk) veya alan seçilmemişse sorulur
    if (st.querySelector("input[name=av]")) {
      const al = [...document.querySelectorAll("input[name=al]:checked")].map((x) => x.value);
      if (al.length && !al.some((a) => ["sag", "egt", "huk"].includes(a))) return gec(st, dir);
    }
    const tur = adimTuru(st);
    if (!tur) return;
    const sira = tur == "ab" ? +st.querySelector("input[name^=ab]").name.slice(2) : tur == "dqm" ? +st.querySelector("input[name^=dqm]").name.slice(3) : 0;
    // seçenekler kararı beklerken kısa süre görünmez kalır (gizlenecek seçenekler bir an görünüp kaybolmasın)
    const istek = {
      tur,
      sira,
      R: hamCevaplar(),
      wants: (oturumDurumu.wants || []).filter(Boolean).map((p) => p.id),
      pr: { avoid: ((oturumDurumu.pr && oturumDurumu.pr.avoid) || []).filter((i) => Number.isInteger(+i) && +i >= 0 && +i < 14).map(Number) },
    };
    if (tur == "ch") istek.grupSirasi = [...st.querySelectorAll("h3.chg")].map((h) => +h.dataset.gi);
    st.setAttribute("aria-busy", "true");
    st.style.visibility = "hidden";
    let karar = null;
    try {
      karar = await puanIstegi("adim", { adim: istek }, 2500);
    } catch {
      karar = null; // sunucuya ulaşılamadı: bütün seçenekler görünür kalır, soru atlanmaz
    }
    st.removeAttribute("aria-busy");
    st.style.visibility = "";
    // yanıt gelene kadar öğrenci başka adıma geçtiyse ya da "Hepsini göster"e bastıysa uygulanmaz
    if (!karar || oturumDurumu.noAdapt || st.style.display == "none") return;
    if (uygula(st, karar, tur) == "oto") gec(st, dir);
  } catch (e) {
    console.error("adapt", e);
  }
}

export { adaptStep };
