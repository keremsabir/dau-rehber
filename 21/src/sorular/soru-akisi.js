import { ZORUNLU_BOYUTLAR } from "./cekirdek.js";
import { BOYUT_TURLERI, byId } from "../temel/temel.js";
import { oturumDurumu } from "../temel/durum.js";
import { IKILI_SORULAR, KACINILANLAR, SECIMLER } from "./sorular.js";
import { DETAY_SORULARI } from "./sihirbaz.js";

// ===== Dinamik soru akışı: önceki cevaplara göre sonraki ekranlar şekillenir =====
// Sevmediğini ya da zorlandığını belirttiğin konu başka bir soruda yeni kılıkla tekrar karşına çıkmaz.
const FIELD_GRP = {
  sag: ["Sağlık ve insan"],
  muh: ["Bilgisayar ve teknik", "Sayı ve bilim"],
  bil: ["Bilgisayar ve teknik"],
  huk: ["Dil, hukuk ve toplum"],
  isl: ["İş ve hizmet"],
  egt: ["Dil, hukuk ve toplum"],
  san: ["Yaratıcılık ve medya"],
  tur: ["İş ve hizmet"],
  ilt: ["Yaratıcılık ve medya", "Dil, hukuk ve toplum"],
  spo: ["Çalışma tarzı", "Sağlık ve insan"],
  bilm: ["Sayı ve bilim"],
};

// yetenek → ilişkili ilgi boyutu (boyut gizlenmişse o yeteneği sorma)
const YETENEK_BOYUT_ESLESMESI = {
  0: [3],
  1: [0],
  2: [0, 5],
  3: [7],
  4: [2],
  5: [2],
  6: [11],
  7: [4],
  8: [4],
  9: [4],
  10: [5, 3],
  11: [5],
  12: [0, 12],
  13: [7],
  14: [3],
  15: [1],
  16: [1],
  17: [10],
  18: [6],
  19: [6],
  20: [12, 0],
  21: [2],
  22: [2],
  23: [13],
  24: [1],
  25: [11],
  26: [3],
  27: [2],
};

function liveEv() {
  const d = Array(14).fill(0),
    h = Array(14).fill(0),
    q = (sel) => document.querySelectorAll("#qaw " + sel);
  for (let i = 0; i < 14; i++) {
    const c = document.querySelector("#qaw input[name=sa" + i + "]:checked");
    if (c) {
      const k = +c.value;
      if (k == 0) d[i] += 3;
      else if (k == 1) d[i] += 2;
      else if (k == 3) h[i] += 2;
      else if (k == 4) h[i] += 3;
    }
  }
  q("input[name=av]:checked").forEach((x) => KACINILANLAR[+x.value][1].forEach((i) => (d[i] += 3)));
  q("input[name=ch]:checked").forEach((x) => SECIMLER[+x.value][1].forEach((i) => (h[i] += 2)));
  IKILI_SORULAR.forEach(([, a, b], i) => {
    const c = document.querySelector("#qaw input[name=ab" + i + "]:checked");
    if (!c) return;
    const ch = +c.value == 0 ? a : b,
      ot = +c.value == 0 ? b : a;
    ch[1].forEach(([x, w]) => (h[x] += w * 0.7));
    ot[1].forEach(([x, w]) => (d[x] += w * 0.4));
  });
  ((oturumDurumu.pr && oturumDurumu.pr.avoid) || []).forEach((i) => Number.isInteger(+i) && +i >= 0 && +i < 14 && (d[+i] += 3));
  (oturumDurumu.wants || []).filter(Boolean).forEach((p) => {
    (ZORUNLU_BOYUTLAR[p.n] || []).forEach((i) => (h[i] += 1.5));
    p.v.forEach((x, i) => x >= 8 && BOYUT_TURLERI[i] != "T" && (h[i] += 1));
  });
  const lo = new Set(d.map((x, i) => (x >= 3 && x > h[i] ? i : -1)).filter((i) => i >= 0));
  const lo2 = new Set(d.map((x, i) => (x >= 2 && x > h[i] ? i : -1)).filter((i) => i >= 0)); // "Az" da sayılır (yalnızca ilgi listesi için)
  const grp = {};
  q("input[name=al]:checked").forEach((x) => (FIELD_GRP[x.value] || []).forEach((g) => (grp[g] = (grp[g] || 0) + 3)));
  return { d, h, lo, lo2, grp };
}

function adaptStep(st, dir) {
  try {
    if (!st || oturumDurumu.noAdapt) return;
    // Genel ikili sorular: iki tarafın da düzeyini kendini değerlendirmede zaten belirttiysen soruyu atla (cevabı oradan türet)
    const ab = st.querySelector("input[name^=ab]");
    if (ab) {
      const n = +ab.name.slice(2),
        lv = (d) => {
          const c = document.querySelector("#qaw input[name=sa" + d + "]:checked");
          return c ? +c.value : null;
        },
        la = lv(IKILI_SORULAR[n][1][1][0][0]),
        lb = lv(IKILI_SORULAR[n][2][1][0][0]);
      if (la != null && lb != null && Math.abs(la - lb) >= 2) {
        const sec = st.querySelector("input[name=ab" + n + '][value="' + (la > lb ? 0 : 1) + '"]');
        if (sec && !st.querySelector("input:checked")) sec.checked = true;
        const go = st.querySelector(dir < 0 ? "[data-go=back]" : "[data-go=next]");
        if (go) setTimeout(() => go.click(), 40);
        return;
      }
    }
    // Kaçınma adımı: yalnızca kan/bakım/konuşma gibi risk taşıyan alanlarda (sağlık, eğitim, hukuk) veya alan seçilmemişse sorulur
    if (st.querySelector("input[name=av]")) {
      const al = [...document.querySelectorAll("input[name=al]:checked")].map((x) => x.value);
      if (al.length && !al.some((a) => ["sag", "egt", "huk"].includes(a))) {
        const go = st.querySelector(dir < 0 ? "[data-go=back]" : "[data-go=next]");
        if (go) setTimeout(() => go.click(), 40);
        return;
      }
    }
    const ev = liveEv(),
      note = (id, n, extra) => {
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
      };
    const hideIf = (labels, dimsOf, birincil, az) => {
      const L = az ? ev.lo2 : ev.lo;
      let n = 0;
      labels.forEach((l) => {
        const dm = dimsOf(l),
          inp = l.querySelector("input"),
          gizle = dm.length && (birincil ? L.has(dm[0]) : dm.every((i) => L.has(i))) && !(inp && inp.checked);
        l.hidden = !!gizle;
        if (gizle) n++;
      });
      return n;
    };
    if (st.querySelector("input[name=ch]")) {
      const n = hideIf([...st.querySelectorAll("label.rd")], (l) => SECIMLER[+l.querySelector("input").value][1], true, true);
      const groups = [...st.querySelectorAll("h3.chg")].map((h) => ({ h, o: h.nextElementSibling }));
      groups.forEach((g) => {
        const vis = [...g.o.querySelectorAll("label.rd")].filter((l) => !l.hidden);
        g.h.hidden = g.o.hidden = !vis.length;
        g.sc =
          (ev.grp[g.h.textContent] || 0) +
          vis.reduce((a, l) => a + SECIMLER[+l.querySelector("input").value][1].reduce((t, i) => t + ev.h[i], 0), 0) / (vis.length || 1);
      });
      const nav = st.querySelector("[data-go]").parentNode;
      [...groups].sort((a, b) => b.sc - a.sc).forEach((g) => (nav.insertAdjacentElement("beforebegin", g.h), nav.insertAdjacentElement("beforebegin", g.o)));
      note("chd", n, ", ilgini çeken gruplar öne alındı");
    } else if (st.querySelector("input[name=av]")) {
      note(
        "avd",
        hideIf([...st.querySelectorAll("label.rd")], (l) => KACINILANLAR[+l.querySelector("input").value][1]),
        " (bunlardan zaten kaçındığını belirttin)"
      );
    } else if (st.querySelector("input[name^=dqm]")) {
      const nm0 = st.querySelector("input[name^=dqm]").name,
        gi = +nm0.slice(3),
        n = hideIf([...st.querySelectorAll("label.rd")], (l) =>
          DETAY_SORULARI[gi].o[+l.querySelector("input").value][1].filter(([, w]) => w > 0).map(([i]) => i)
        );
      note("dqd" + gi, n, "");
      if (![...st.querySelectorAll("label.rd")].some((l) => !l.hidden))
        setTimeout(() => (st.querySelector("[data-go=next]") || {}).click && st.querySelector("[data-go=next]").click(), 60);
    }
  } catch (e) {
    console.error("adapt", e);
  }
}

export { adaptStep, liveEv, YETENEK_BOYUT_ESLESMESI };
