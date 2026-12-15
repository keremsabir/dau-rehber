import { ALAN } from "./alan.js";
import { byId, htmlKacis } from "../temel/temel.js";
import { oturumDurumu } from "../temel/durum.js";
import {
  AV_MAX,
  CH_MAX,
  HAYALET_DUGME_STILI,
  IKILI_SORULAR,
  KACINILANLAR,
  KENDINI_DEGERLENDIRME,
  MEZUNIYET_ONCELIKLERI,
  SECIM_GRUPLARI,
  SECIMLER,
} from "./sorular.js";

const wnav = (skip) =>
  `<div style="display:flex;gap:8px;margin-top:14px"><button type="button" data-go="back" style="${HAYALET_DUGME_STILI}">Geri</button>${skip ? `<button type="button" data-go="next" style="${HAYALET_DUGME_STILI}">${skip}</button>` : ""}</div>`;

let aktifSihirbaz = null;

function sihirbazKur(root, o) {
  const vis = () => [...root.querySelectorAll(".st")].filter((e) => !e.hidden);
  let st = vis(),
    i = 0,
    last = -1;
  const end = () => o.onEnd && o.onEnd();
  const show = (k) => {
    i = Math.max(0, Math.min(st.length - 1, k));
    [...root.querySelectorAll(".st")].forEach((e) => (e.style.display = e == st[i] ? "" : "none"));
    root.querySelectorAll("[data-go=back]").forEach((b) => (b.style.visibility = i ? "visible" : "hidden"));
    if (o.prog) o.prog.textContent = o.fin && i == st.length - 1 ? "Son adım" : "Soru " + (i + 1) + " / " + (o.fin ? st.length - 1 : st.length);
    const dir = i < last ? -1 : 1,
      last0 = last;
    last = i;
    if (o.onShow && st[i]) o.onShow(st[i], dir);
    if (dir && last0 >= 0) {
      const r = root.getBoundingClientRect();
      if (r.top < 0 || r.top > window.innerHeight * 0.6) window.scrollTo({ top: Math.max(0, window.scrollY + r.top - 12) });
    }
    const fp = st[i] && st[i].querySelector("p");
    if (fp && i && fp.focus) {
      fp.setAttribute("tabindex", "-1");
      fp.focus({ preventScroll: true });
    }
  };
  root.addEventListener("change", (e) => {
    const s = e.target.closest(".st");
    if (s && s.dataset.auto) setTimeout(() => (i < st.length - 1 ? show(i + 1) : end()), 250);
  });
  root.addEventListener("click", (e) => {
    const b = e.target.closest("[data-go]");
    if (!b) return;
    if (b.dataset.go == "back") show(i - 1);
    else i < st.length - 1 ? show(i + 1) : end();
  });
  show(0);
  return {
    show,
    refresh() {
      const cur = st[i];
      st = vis();
      show(Math.max(0, st.indexOf(cur)));
    },
  };
}

// Detaylı yolda eklenen sorular (yalnızca metinler; ağırlıklar sunucudadır). Hepsi dokunarak cevaplanır.
// m: çoklu seçim (o: seçenek metinleri); L/r: satır başına 3 seçenek (L) ve satır metinleri (r); e: yalnızca bilgi (puana girmez).
const DETAY_SORULARI = [
  {
    m: 1,
    q: "Okulda hangi dersleri seviyorsun?",
    h: "Birden fazla seçebilirsin.",
    o: [
      "Matematik",
      "Fizik",
      "Kimya veya Biyoloji",
      "Edebiyat veya Türkçe",
      "Tarih, coğrafya veya felsefe",
      "Yabancı dil",
      "Bilişim",
      "Resim veya müzik",
      "Beden eğitimi",
    ],
  },
  {
    q: "Şu konularda ne kadar iyisin?",
    h: "Her satırda sana en yakın olanı seç.",
    L: ["İyiyim", "Orta", "Zorlanırım"],
    r: ["Matematik ve problem çözme", "Yazı yazma ve anlatma", "Çizim, tasarım, hayal gücü", "Elle ve teknik işler"],
  },
  {
    q: "Şunları yapmak sana nasıl gelir?",
    h: "Her satırda birini seç.",
    L: ["Sorun değil", "Olur", "İstemem"],
    r: [
      "Kalabalık önünde konuşmak",
      "Yoğun ders ve sınav temposu",
      "Gün boyu ayakta veya fiziksel iş",
      "Hasta, çocuk gibi insanlarla birebir ilgilenmek",
      "Çok titiz çalışıp hata bırakmamak",
    ],
  },
  {
    m: 1,
    q: "Mezun olunca nerede çalıştığını hayal edersin?",
    h: "Birden fazla seçebilirsin.",
    o: [
      "Ofiste, ekran başında",
      "Hastane veya klinikte",
      "Okulda, sınıfta",
      "Laboratuvar veya atölyede",
      "Sahada, şantiyede, dışarıda",
      "Otel, restoran, havalimanında",
      "Stüdyo, sahne, medyada",
    ],
  },
  {
    e: 1,
    q: "Derslerin İngilizce olması senin için…",
    h: "Bu cevap puanı değiştirmez; yapay zekâ yorumunda dikkate alınabilir.",
    L: ["Rahatım", "Zorlanırım ama olur", "İstemem"],
  },
];

const dqHtml = (rd, q) =>
  DETAY_SORULARI.map((g, gi) => {
    const hd = q(g.q) + (g.h ? `<p class="mu"><small>${htmlKacis(g.h)}</small></p>` : "");
    if (g.m)
      return `<div class="st" data-d="1">${hd}<div class="opts" style="grid-template-columns:repeat(2,1fr)">${g.o.map((t, i) => `<label class="rd"><input type="checkbox" name="dqm${gi}" value="${i}">${htmlKacis(t)}</label>`).join("")}</div>${wnav("Devam")}</div>`;
    if (g.e)
      return `<div class="st" data-d="1" data-auto="1">${hd}<div class="opts" style="grid-template-columns:1fr">${g.L.map((t, i) => rd("dq" + gi + "_0", i, t)).join("")}</div>${wnav("Atla")}</div>`;
    return `<div class="st" data-d="1">${hd}${g.r.map((t, k) => `<div class="qb" style="margin-bottom:8px"><div style="font-weight:600;margin-bottom:6px">${htmlKacis(t)}</div><div class="opts" style="grid-template-columns:repeat(3,1fr)">${g.L.map((l, i) => rd("dq" + gi + "_" + k, i, l)).join("")}</div></div>`).join("")}${wnav("Devam")}</div>`;
  }).join("");

const QUICK = [0, 1, 2, 3, 5]; // hızlı yolda sorulan ikili sorular: 14 boyutun hepsini kapsar

oturumDurumu.quick = true;

const setQuick = (on) => {
  oturumDurumu.quick = on;
  document.querySelectorAll("#qaw .st[data-d]").forEach((e) => (e.hidden = on));
  const a = byId("qmq"),
    b = byId("qmd");
  if (a && b) {
    const tum = [...document.querySelectorAll("#qaw .st")],
      nq = tum.filter((e) => !e.hasAttribute("data-d")).length - 1,
      nd = tum.length - 1;
    a.textContent = "Hızlı sonuç (" + nq + " soru)";
    b.textContent = "Detaylı sonuç (" + nd + " soru)";
    a.setAttribute("aria-pressed", on ? "true" : "false");
    b.setAttribute("aria-pressed", on ? "false" : "true");
    a.style.background = on ? "var(--btn)" : "var(--sf)";
    a.style.color = on ? "#fff" : "var(--tx)";
    b.style.background = on ? "var(--sf)" : "var(--btn)";
    b.style.color = on ? "var(--tx)" : "#fff";
  }
  if (aktifSihirbaz && aktifSihirbaz.refresh) aktifSihirbaz.refresh();
};

const initQaMode = (q) => {
  oturumDurumu.quick = q;
  setQuick(q);
  byId("qmq").onclick = () => setQuick(true);
  byId("qmd").onclick = () => setQuick(false);
};

const qaHtml = () => {
  const rd = (n, v, t) => `<label class="rd" style="min-height:56px"><input type="radio" name="${n}" value="${v}">${htmlKacis(t)}</label>`,
    q = (t) => `<p style="font-weight:600;margin:0 0 10px">${htmlKacis(t)}</p>`,
    tx = (id, h) => `<textarea id="${id}" style="min-height:${h}px"></textarea>`;
  return (
    `<div class="card"><h2>Seni daha iyi tanıyalım</h2><p class="mu" id="qp" aria-live="polite"></p><p class="mu"><small>Doğru ya da yanlış cevap yok, dokunman yeterli.</small></p><p class="uy" role="note"><b>Önemli:</b> Yazdığın yerlere ad-soyad, T.C. kimlik no, telefon, adres, okul adı gibi seni belli eden bilgileri yazma.</p><div style="display:flex;gap:8px;margin:6px 0 4px"><button type="button" id="qmq" aria-pressed="true" style="margin:0;padding:9px;font-size:.9rem">Hızlı sonuç</button><button type="button" id="qmd" aria-pressed="false" style="margin:0;padding:9px;font-size:.9rem">Detaylı sonuç</button></div><div id="qaw">` +
    `<div class="st">${q("Hangi alanlar ilgini çekiyor?")}<p class="mu"><small>Birden fazla seçebilirsin. Emin değilsen boş geç.</small></p><div class="opts" style="grid-template-columns:repeat(2,1fr)">` +
    ALAN.map(([id, t]) => `<label class="rd"><input type="checkbox" name="al" value="${id}">${htmlKacis(t)}</label>`).join("") +
    `</div>${wnav("Devam")}</div>` +
    (oturumDurumu.t
      ? ""
      : `<div class="st">${q("Bunlarda ne kadar iyisin?")}<p class="mu"><small>Yazı yazmadığın için bu adım sonucu en çok belirleyen kısım. Her satırda sana en yakın olanı seç; emin olmadıklarını boş bırakabilirsin.</small></p>` +
        KENDINI_DEGERLENDIRME.map(
          (t, i) =>
            `<div class="qb" style="margin-bottom:8px"><div style="font-weight:600;margin-bottom:6px">${htmlKacis(t)}</div><div class="opts" style="grid-template-columns:repeat(5,1fr)">${rd("sa" + i, 0, "Hiç")}${rd("sa" + i, 1, "Az")}${rd("sa" + i, 2, "Orta")}${rd("sa" + i, 3, "İyi")}${rd("sa" + i, 4, "Çok")}</div></div>`
        ).join("") +
        `${wnav("Devam")}</div>`) +
    IKILI_SORULAR.map(
      ([t, a, b], i) =>
        `<div class="st" data-auto="1"${QUICK.includes(i) ? "" : ' data-d="1"'}>${q(t)}<div class="opts" style="grid-template-columns:1fr">${rd("ab" + i, 0, a)}${rd("ab" + i, 1, b)}</div>${wnav("Atla")}</div>`
    ).join("") +
    `<div class="st">${q("Zamanın nasıl geçtiğini anlamadığın işler hangileri?")}<p class="mu"><small>En fazla ${CH_MAX} tane seç. <b id="chn">0/${CH_MAX}</b></small></p>` +
    SECIM_GRUPLARI.map(
      ([g, o], gi) =>
        `<h3 class="chg" data-gi="${gi}">${htmlKacis(g)}</h3><div class="opts" style="grid-template-columns:repeat(2,1fr)">` +
        o.map((t) => `<label class="rd"><input type="checkbox" name="ch" value="${SECIMLER.indexOf(t)}">${htmlKacis(t)}</label>`).join("") +
        "</div>"
    ).join("") +
    `${wnav("Devam")}</div>` +
    `<div class="st">${q("Bunlardan hangilerinden kaçınırsın?")}<p class="mu"><small>En fazla ${AV_MAX} seç, seçmek zorunda değilsin. Sana uymayan bölümleri elememize yardım eder. <b id="avn">0/${AV_MAX}</b></small></p><div class="opts" style="grid-template-columns:1fr">` +
    KACINILANLAR.map((t, i) => `<label class="rd"><input type="checkbox" name="av" value="${i}">${htmlKacis(t)}</label>`).join("") +
    `</div>${wnav("Atla")}</div>` +
    `<div class="st" data-auto="1" data-d="1">${q("Mezun olunca en çok neyi önemsiyorsun?")}<p class="mu"><small>Bu cevap puanı değiştirmez; yapay zekâ yorumunda dikkate alınabilir.</small></p><div class="opts" style="grid-template-columns:repeat(2,1fr)">` +
    MEZUNIYET_ONCELIKLERI.map((t, i) => rd("hd", i, t)).join("") +
    `</div>${wnav("Atla")}</div>` +
    dqHtml(rd, q) +
    `<div class="st">${q("Eklemek istediğin bir şey var mı? (isteğe bağlı)")}${tx("oq0", 70)}<button id="fin" style="margin-top:14px">Geç</button><p class="mu" style="margin:8px 0 0"><small>Yazmak zorunda değilsin. Sonucu görmeden önce birkaç kısa soru daha çıkabilir.</small></p><div id="qm" class="mu" style="margin-top:10px"></div>${wnav("")}</div></div></div>`
  );
};

export function setAktifSihirbaz(v) {
  return (aktifSihirbaz = v);
}

export { aktifSihirbaz, DETAY_SORULARI, initQaMode, qaHtml, QUICK, setQuick, sihirbazKur, wnav };
