import { ALAN } from "./alan.js";
import { BOYUTLAR, byId, tirnakTemizle } from "../temel/temel.js";
import { oturumDurumu } from "../temel/durum.js";
import { IKILI_SORULAR, KACINILANLAR, MEZUNIYET_ONCELIKLERI, SECIMLER } from "./sorular.js";
import { DETAY_SORULARI } from "./sihirbaz.js";

const isaretli = (ad) => [...document.querySelectorAll(`input[name=${ad}]:checked`)],
  tek = (ad) => {
    const c = document.querySelector(`input[name=${ad}]:checked`);
    return c ? +c.value : null;
  };

// Sihirbazdaki işaretli cevapların HAM hâli (seçenek numaraları). Hangi cevabın hangi boyutu ne kadar etkilediği tarayıcıda bilinmez;
// bu ham cevaplar puanlama için sunucuya gönderilir.
function hamCevaplar() {
  const R = {
    sa: BOYUTLAR.map((_, i) => tek("sa" + i)),
    ab: IKILI_SORULAR.map((_, i) => tek("ab" + i)),
    al: isaretli("al").map((x) => x.value),
    ch: isaretli("ch").map((x) => +x.value),
    av: isaretli("av").map((x) => +x.value),
    dqm: {},
    dq: {},
  };
  DETAY_SORULARI.forEach((g, gi) => {
    if (g.m) {
      const l = isaretli("dqm" + gi).map((x) => +x.value);
      if (l.length) R.dqm[gi] = l;
    } else if (!g.e) {
      g.r.forEach((_, k) => {
        const c = tek(`dq${gi}_${k}`);
        if (c != null) R.dq[gi + "_" + k] = c;
      });
    }
  });
  return R;
}

// Cevapları toplar: ans = yapay zekâya giden soru-cevap metinleri; R = sunucuya giden ham cevaplar.
function collect() {
  const R = hamCevaplar(),
    ans = [];
  IKILI_SORULAR.forEach(([q, a, b], i) => {
    if (R.ab[i] == null) return;
    ans.push({ soru: q, cevap: [a, b][R.ab[i]] });
  });
  oturumDurumu.al = R.al;
  if (oturumDurumu.al.length) ans.push({ soru: "İlgilendiği alanlar", cevap: oturumDurumu.al.map((id) => ALAN.find((a) => a[0] == id)[1]).join(", ") });
  R.av.forEach((i) => ans.push({ soru: "Kaçındığı iş", cevap: KACINILANLAR[i] }));
  if (R.ch.length) ans.push({ soru: "Yaparken zamanın nasıl geçtiğini anlamadığın işler", cevap: R.ch.map((i) => SECIMLER[i]).join(", ") });
  if (!oturumDurumu.t) oturumDurumu.ve = R.sa.map((v, i) => (v != null ? [1, 3, 5, 7, 9][v] : ((oturumDurumu.veCg || {})[i] ?? null)));
  oturumDurumu.en = -1;
  DETAY_SORULARI.forEach((g, gi) => {
    if (g.m) {
      const ch = R.dqm[gi] || [];
      if (ch.length) ans.push({ soru: g.q, cevap: ch.map((i) => g.o[i]).join(", ") });
    } else if (g.e) {
      const c = tek(`dq${gi}_0`);
      if (c != null) {
        oturumDurumu.en = c;
        ans.push({ soru: g.q, cevap: g.L[c] });
      }
    } else {
      const tx = [];
      g.r.forEach((t, k) => {
        const c = R.dq[gi + "_" + k];
        if (c != null) tx.push(t + ": " + g.L[c]);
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
  return { ans, R };
}

export { collect, hamCevaplar };
