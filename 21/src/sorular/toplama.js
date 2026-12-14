import { ALAN } from "./alan.js";
import { BOYUTLAR, byId, tirnakTemizle } from "../temel/temel.js";
import { oturumDurumu } from "../temel/durum.js";
import { IKILI_SORULAR, KACINILANLAR, MEZUNIYET_ONCELIKLERI, SECIMLER } from "./sorular.js";
import { DETAY_SORULARI } from "./sihirbaz.js";

function collect() {
  const EV = (oturumDurumu.evd = {}),
    QH = new Set(),
    QE = {},
    ans = [],
    e2 = (d, p) => {
      if (p > 0) QH.add(d);
      QE[d] = (QE[d] || 0) + p;
    };
  IKILI_SORULAR.forEach(([q, a, b], i) => {
    const c = document.querySelector(`input[name=ab${i}]:checked`);
    if (!c) return;
    const k = +c.value,
      o = [a, b][k],
      oo = [a, b][1 - k];
    o[1].forEach(([d, w]) => {
      e2(d, w);
      if (w > 0) EV[d] = o[0];
    });
    oo[1].forEach(([d]) => e2(d, -1));
    ans.push({ soru: q, cevap: o[0] });
  });
  oturumDurumu.al = [...document.querySelectorAll("input[name=al]:checked")].map((x) => x.value);
  if (oturumDurumu.al.length) ans.push({ soru: "İlgilendiği alanlar", cevap: oturumDurumu.al.map((id) => ALAN.find((a) => a[0] == id)[1]).join(", ") });
  const cs = [...document.querySelectorAll("input[name=ch]:checked")].map((x) => SECIMLER[+x.value]);
  cs.forEach((c) => c[1].forEach((d) => e2(d, 2)));
  oturumDurumu.sk = {};
  oturumDurumu.avc = [];
  cs.forEach((c) => Object.entries(c[2] || {}).forEach(([k, w]) => (oturumDurumu.sk[k] = (oturumDurumu.sk[k] || 0) + w)));
  Object.entries((oturumDurumu.pr && oturumDurumu.pr.skx) || {}).forEach(([k, w]) => (oturumDurumu.sk[k] = (oturumDurumu.sk[k] || 0) + w));
  Object.entries(oturumDurumu.skF || {}).forEach(([k, w]) => (oturumDurumu.sk[k] = (oturumDurumu.sk[k] || 0) + w)); // ince soru cevapları (yeniden hesapta korunur)
  [...document.querySelectorAll("input[name=av]:checked")]
    .map((x) => KACINILANLAR[+x.value])
    .forEach((a) => {
      a[1].forEach((d) => oturumDurumu.avc.push(d));
      Object.entries(a[2]).forEach(([k, w]) => (oturumDurumu.sk[k] = (oturumDurumu.sk[k] || 0) + w));
      ans.push({ soru: "Kaçındığı iş", cevap: a[0] });
    });
  if (cs.length) ans.push({ soru: "Yaparken zamanın nasıl geçtiğini anlamadığın işler", cevap: cs.map((c) => c[0]).join(", ") });
  if (!oturumDurumu.t)
    oturumDurumu.ve = BOYUTLAR.map((_, i) => {
      const c = document.querySelector(`input[name=sa${i}]:checked`);
      return c ? [1, 3, 5, 7, 9][+c.value] : ((oturumDurumu.veCg || {})[i] ?? null);
    });
  oturumDurumu.en = -1;
  DETAY_SORULARI.forEach((g, gi) => {
    if (g.m) {
      const ch = [...document.querySelectorAll(`input[name=dqm${gi}]:checked`)].map((x) => g.o[+x.value]);
      ch.forEach((c) => c[1].forEach(([d, w]) => e2(d, w)));
      if (ch.length) ans.push({ soru: g.q, cevap: ch.map((c) => c[0]).join(", ") });
    } else if (g.e) {
      const c = document.querySelector(`input[name=dq${gi}_0]:checked`);
      if (c) {
        oturumDurumu.en = +c.value;
        ans.push({ soru: g.q, cevap: g.L[+c.value] });
      }
    } else {
      const tx = [];
      g.r.forEach(([t, d], k) => {
        const c = document.querySelector(`input[name=dq${gi}_${k}]:checked`);
        if (!c) return;
        if (g.W[+c.value]) e2(d, g.W[+c.value]);
        tx.push(t + ": " + g.L[+c.value]);
      });
      if (tx.length) ans.push({ soru: g.q, cevap: tx.join("; ") });
    }
  });
  const h = document.querySelector("input[name=hd]:checked");
  if (h) ans.push({ soru: "Mezun olunca en çok neyi önemsiyorsun", cevap: MEZUNIYET_ONCELIKLERI[+h.value] });
  const fr = tirnakTemizle(byId("oq0").value.trim().slice(0, 500));
  if (fr) ans.push({ soru: "Eklemek istediğin bir şey", yazili: fr });
  oturumDurumu.sc.forEach((q, i) => {
    const w = tirnakTemizle(
      byId("sc" + i)
        .value.trim()
        .slice(0, 700)
    );
    if (w) ans.push({ senaryo: q, yazili: w });
  });
  return { ans, QH, QE };
}

export { collect };
