import { PUAN } from "../veri/veri.js";
import { htmlKacis } from "../temel/temel.js";

const BARAJ = [
  [(p) => p.n == "Tıp", 50000, "Tıp", "SAY"],
  [(p) => p.n == "Diş Hekimliği", 80000, "Diş Hekimliği", "SAY"],
  [(p) => p.n == "Eczacılık", 100000, "Eczacılık", "SAY"],
  [(p) => p.n == "Hukuk", 100000, "Hukuk", "EA"],
  [(p) => p.n == "Mimarlık", 250000, "Mimarlık", "SAY"],
  [(p) => /Mühendisliği/.test(p.n), 300000, "Mühendislik", "SAY"],
  [(p) => /Öğretmenliği/.test(p.n), 300000, "Öğretmenlik", ""],
];

const barajDurumu = (p, sr, pt) => {
  if (!sr) return null;
  const b = BARAJ.find(([f]) => f(p));
  if (!b) return null;
  const [, m, a, t] = b;
  if (t && pt && pt !== t) return { a, m, t, k: "tur" };
  return sr > m ? { a, m, t, k: "sira" } : null;
};

const TABAN_PUANLARI = {};

PUAN.trim()
  .split("\n")
  .filter(Boolean)
  .forEach((l) => {
    const a = l.split("|"),
      n = (x) => (x ? parseFloat(x) : NaN);
    (TABAN_PUANLARI[a[0] + a[1]] ??= { t: a[2], v: [] }).v.push({
      d: a[3],
      b: n(a[4]),
      u: a[5] ? parseFloat(a[5]) : 1e9,
      sb: n(a[6]),
      su: a[7] ? parseFloat(a[7]) : -1,
    });
  });

const girisIhtimali = (p, pn, pt, sr) => {
  const e = TABAN_PUANLARI[p.id];
  if (!e) return null;
  let best = null;
  for (const r of e.v) {
    const hp = pn && pt && e.t == pt && !isNaN(r.b),
      hs = sr && !isNaN(r.sb);
    if (!hp && !hs) continue;
    const hi = (hp && pn >= r.b + 5) || (hs && sr <= r.sb),
      nr = hp && pn >= r.b - 5,
      uc = (hp && pn >= r.u) || (hs && sr <= r.su),
      lv = hi ? 3 : nr ? 2 : uc ? 1 : 0;
    if (!best || lv > best.lv) best = { lv, r, hp, hs };
  }
  if (!best) return null;
  const { lv, r, hp, hs } = best;
  const [x, c] =
    lv == 3
      ? ["Yüksek ihtimalle girer", "ok"]
      : lv == 2
        ? ["Taban puana çok yakın, girebilir", "ok"]
        : lv == 1
          ? ["Burslu kontenjan için şansı düşük; ücretli veya %50 indirimli kontenjanda girebilir", "no"]
          : ["Yeterlilik karşılanamadı", "no"];
  return { x, c, r, hp, hs, lg: e.v.length > 1 ? r.d : "" };
};

const chance = (p, pn, pt, sr) => {
  const o = girisIhtimali(p, pn, pt, sr);
  if (!o) return "";
  const { x, c, r } = o;
  return `<div class="is" style="margin-top:10px"><b>Okulun yayınladığı puan ve sıralamaya göre</b><div style="color:var(--${c});font-weight:600">${x}</div><small>${[o.hp ? "Puanın " + pn + " (2026 taban " + r.b + ")" : "", o.hs ? "Sıran " + sr.toLocaleString("tr-TR") + " (2026 taban sıra " + r.sb.toLocaleString("tr-TR") + ")" : ""].filter(Boolean).join(" · ")}. ${o.lg ? "Esas alınan: " + htmlKacis(o.lg) + " programı (birden fazla kontenjan var, sana en uygun olan seçildi). " : ""}Kesin sonuç değildir.</small></div>`;
};

const barajEtiketi = (p, sr, pt) =>
  sr && BARAJ.some(([f, m, , t]) => f(p) && sr <= m && !(t && pt && pt !== t))
    ? '<span class="tag ok">✓ Barajı geçtin</span>'
    : "";

export { BARAJ, barajDurumu, barajEtiketi, chance, girisIhtimali, TABAN_PUANLARI };
