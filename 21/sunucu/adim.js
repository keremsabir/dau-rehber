// Sihirbaz adım uyarlaması: o ana kadarki cevaplara göre sonraki ekranlarda hangi seçeneklerin gizleneceği, hangi grupların öne alınacağı ve
// hangi ikili sorunun otomatik cevaplanacağı. Ağırlık tabloları yalnızca burada kalır; tarayıcıya yalnızca karar (numaralar) döner.
import { DETAY_AGIRLIK, IKILI_AGIRLIK, KACIN_AGIRLIK, SECIM_AGIRLIK, SECIM_GRUPLARI } from "./veri.js";
import { liveEv, PROGRAMLAR } from "./puanlama.js";

const bolumById = (id) => PROGRAMLAR.find((p) => p.id == id);

// a: dogrula.js'ten gelen temiz istek. Dönüş: { tur, ... } (tür bazlı karar)
function adimOner(a) {
  const D = { pr: { avoid: a.avoid }, wants: a.wants.map(bolumById).filter(Boolean) },
    ev = liveEv(a.R, D);
  if (a.tur == "ab") {
    // Genel ikili sorular: iki tarafın da düzeyini kendini değerlendirmede zaten belirttiysen soruyu atla (cevabı oradan türet)
    const n = a.sira,
      kayit = IKILI_AGIRLIK[n];
    if (!kayit) return { tur: "ab", oto: null };
    const la = a.R.sa[kayit[0][0][0]],
      lb = a.R.sa[kayit[1][0][0]];
    return { tur: "ab", oto: la != null && lb != null && Math.abs(la - lb) >= 2 ? (la > lb ? 0 : 1) : null };
  }
  if (a.tur == "av") {
    // "Bunlardan kaçınırsın?" adımı: zaten kaçındığın alanlar gizlenir (işaretli olanlar hariç)
    const gizle = KACIN_AGIRLIK.map((k, i) => [k[0], i])
      .filter(([dm, i]) => dm.length && dm.every((d) => ev.lo.has(d)) && !a.R.av.includes(i))
      .map(([, i]) => i);
    return { tur: "av", gizle };
  }
  if (a.tur == "ch") {
    const gizle = SECIM_AGIRLIK.map((k, i) => [k[0], i])
      .filter(([dm, i]) => dm.length && ev.lo2.has(dm[0]) && !a.R.ch.includes(i))
      .map(([, i]) => i);
    const gizliSet = new Set(gizle),
      mevcut = a.grupSirasi && a.grupSirasi.length == SECIM_GRUPLARI.length ? a.grupSirasi : SECIM_GRUPLARI.map((_, i) => i);
    const puan = SECIM_GRUPLARI.map(([ad, opts]) => {
      const gor = opts.filter((i) => !gizliSet.has(i));
      return (ev.grp[ad] || 0) + gor.reduce((t, i) => t + SECIM_AGIRLIK[i][0].reduce((u, d) => u + ev.h[d], 0), 0) / (gor.length || 1);
    });
    const sira = [...mevcut].sort((x, y) => puan[y] - puan[x]);
    return { tur: "ch", gizle, sira };
  }
  // dqm: çoklu seçimli detay sorusu; yalnızca olumlu ağırlıklı boyutların hepsi ilgisizse gizlenir
  const g = DETAY_AGIRLIK[a.sira];
  if (!g || !g.m) return { tur: "dqm", gizle: [] };
  const gizle = g.o
    .map((w, i) => [w.filter(([, x]) => x > 0).map(([d]) => d), i])
    .filter(([dm, i]) => dm.length && dm.every((d) => ev.lo.has(d)) && !(a.R.dqm[a.sira] || []).includes(i))
    .map(([, i]) => i);
  return { tur: "dqm", gizle };
}

export { adimOner };
