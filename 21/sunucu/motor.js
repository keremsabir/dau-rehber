// Değerlendirme motoru: öğrencinin cevaplarından profili, bölüm puanlarını, ek soru kapılarını ve sonuç ekranının ihtiyaç duyduğu hazır verileri üretir.
// Saf fonksiyonlar: DOM yok, oturum durumu yok. Her çağrı öğrencinin bütün girdisini alır, hiçbir şeyi saklamaz (sunucu cevapları depolamaz).
import {
  DETAY_AGIRLIK,
  IKILI_AGIRLIK,
  INCE_AGIRLIK,
  KACIN_AGIRLIK,
  ALAN_KIMLIKLERI,
  BAGLAM,
  CEKIRDEK_SORULU,
  SECIM_AGIRLIK,
  SENARYO_AGIRLIK,
  SKREQ,
} from "./veri.js";
import {
  alanOf,
  ALAN_BONUS,
  barajDurumu,
  BOYUT_TURLERI,
  bolumAilesi,
  boyutVektoru,
  coreState,
  corePen,
  ctxAdj,
  dispS,
  elemeCevabi,
  elemeGrubu,
  elOut,
  liveEv,
  negDims,
  pickCtx,
  pickFine,
  PROGRAMLAR,
  score,
  skAdj,
  skState,
  skVal,
  uyrukaUygun,
  weakDims,
} from "./puanlama.js";

const EGMAX = 3;
const bolumById = (id) => PROGRAMLAR.find((p) => p.id == id);

// ---------- 1. Cevaplardan ilgi/yetenek ağırlıklarını topla (eskiden collect() içindeki ağırlık kısmı) ----------
// R: ham cevaplar. sa/ab/al/ch/av/dqm/dq (bkz. dogrula.js). D: öğrenci durumu (pr.skx ve skF burada kullanılır).
function cevaplariIsle(R, D) {
  const evd = {},
    QH = new Set(),
    QE = {},
    e2 = (d, p) => {
      if (p > 0) QH.add(d);
      QE[d] = (QE[d] || 0) + p;
    };
  IKILI_AGIRLIK.forEach((ab, i) => {
    const k = R.ab[i];
    if (k == null) return;
    const o = ab[k],
      oo = ab[1 - k];
    o.forEach(([d, w]) => {
      e2(d, w);
      if (w > 0) evd[d] = [i, k];
    });
    oo.forEach(([d]) => e2(d, -1));
  });
  const cs = R.ch.map((i) => SECIM_AGIRLIK[i]);
  cs.forEach((c) => c[0].forEach((d) => e2(d, 2)));
  const sk = {},
    avc = [],
    ekle = (w) => Object.entries(w).forEach(([k, x]) => (sk[k] = (sk[k] || 0) + x));
  cs.forEach((c) => ekle(c[1] || {}));
  ekle((D.pr && D.pr.skx) || {});
  ekle(D.skF || {}); // ince soru / senaryo cevapları (yeniden hesapta korunur)
  R.av
    .map((i) => KACIN_AGIRLIK[i])
    .forEach((a) => {
      a[0].forEach((d) => avc.push(d));
      ekle(a[1]);
    });
  DETAY_AGIRLIK.forEach((g, gi) => {
    if (g.m) {
      const ch = (R.dqm[gi] || []).map((x) => g.o[x]);
      ch.forEach((c) => c.forEach(([d, w]) => e2(d, w)));
    } else if (!g.e) {
      g.r.forEach((d, k) => {
        const c = R.dq[gi + "_" + k];
        if (c == null) return;
        if (g.W[c]) e2(d, g.W[c]);
      });
    }
  });
  return { QH, QE, sk, avc, evd };
}

// Kapı cevaplarından (ham seçimler) yetenek puanı toplamı skF'yi çıkarır. G: kapı durumu (bkz. dogrula.js).
function kapiYetenekleri(G, sqxW) {
  const skF = {},
    ekle = (w) => Object.entries(w).forEach(([s, k]) => (skF[s] = (skF[s] || 0) + k));
  Object.entries(G.fqA || {}).forEach(([qi, c]) => INCE_AGIRLIK[qi] && INCE_AGIRLIK[qi][c] && ekle(INCE_AGIRLIK[qi][c]));
  (G.sqaA ? Object.entries(G.sqaA) : []).forEach(([i, c]) => sqxW[i] && sqxW[i][c] && ekle(sqxW[i][c]));
  Object.entries(G.sqA || {}).forEach(([qi, c]) => SENARYO_AGIRLIK[qi] && SENARYO_AGIRLIK[qi][c] && ekle(SENARYO_AGIRLIK[qi][c]));
  return skF;
}

// ---------- 2. Son profil vektörü ----------
function profilVektoru({ girdi, D, QH, QE, r2 }) {
  const { txtAll, v1 } = girdi,
    low = negDims(txtAll),
    wk = weakDims(txtAll),
    hi = new Set();
  QH.forEach((i) => hi.add(i));
  const v = boyutVektoru(r2.v).map((x, i) => Math.max(v1[i] - 5, Math.min(v1[i] + 5, x)));
  (D.avc || []).forEach((i) => low.add(i));
  low.forEach((i) => (v[i] = Math.min(v[i], 2)));
  hi.forEach((i) => {
    if (!low.has(i)) v[i] = Math.max(v[i], Math.min(9, 4 + (QE[i] || 2)));
  });
  const soft = new Set();
  Object.keys(QE).forEach((i) => {
    if (QE[i] < 0 && !hi.has(+i) && !low.has(+i)) {
      v[i] = Math.max(2, Math.min(v[i], 4 + QE[i]));
      if (QE[i] > -2) soft.add(+i);
    }
  }); // tek seferlik zayıf işaret puanı hafif çeker ama "biliniyor" saymaz
  wk.forEach((i) => {
    if (!low.has(i)) v[i] = Math.min(v[i], 3);
  });
  (D.ve || []).forEach((x, i) => {
    if (x != null) {
      v[i] = x;
      low.delete(i);
      if (x <= 2 && BOYUT_TURLERI[i] != "Y") low.add(i);
    }
  }); // öğrenci çubuğu elle düşürdüyse (yetenek hariç) bunu "istemiyorum" say
  const av = [...new Set([...(r2.avoid || []).map(Number).filter((i) => Number.isInteger(i) && i >= 0 && i < 14), ...low])];
  const g = D.pr && D.pr.g,
    kn = v.map((x, i) => (g && g[i] > 0) || low.has(i) || hi.has(i) || (x != 4 && !soft.has(i)) || QE[i] <= -2 || (D.ve && D.ve[i] != null)),
    nkn = kn.filter(Boolean).length,
    guv = nkn >= 13 ? "yüksek" : nkn >= 8 ? "orta" : "düşük";
  const bv = v.filter((x, i) => kn[i]),
    duz = nkn >= 8 && Math.max(...bv) - Math.min(...bv) <= 1 && !av.length && !girdi.R.av.length; // neredeyse bütün cevaplar aynı: ayırt edici bilgi yok
  return { v, av, kn: kn.map(Boolean), nkn, guv, duz };
}

// ---------- 3. Bölümlere puan ver ----------
function programlariPuanla({ D, wants, v, av, kn, nkn }) {
  const cf = Math.min(1, (nkn + 3) / 13);
  // olmazsa olmaz kontrolü için "biliniyor": yazısız modda yalnız öğrencinin doğrudan cevapladığı boyutlar
  const kc = D.t ? kn : kn.map((k, i) => k && !!(D.ve && D.ve[i] != null));
  const all = PROGRAMLAR.map((p) => {
    const cs = coreState(p, v, kc),
      s = Math.round(score(p, v, av, kn) * cf + 50 * (1 - cf));
    return { p, cs, sk: skState(D, p), raw: s, s: Math.max(1, Math.round(s - corePen(cs) + skAdj(D, p) + ctxAdj(D, p))) };
  });
  all.forEach((x) => {
    // x.u: kırpılmamış puan (sıralama bununla yapılır, yakın bölümlerin sırası kaybolmasın); x.s: ekranda gösterilen, en çok SMAX
    x.u = x.s;
    if (alanOf(x.p).some((id) => (D.al || []).includes(id))) x.u += ALAN_BONUS;
    else if ((D.al || []).length && !wants.includes(x.p)) x.u -= 3; // seçtiği alanların dışındaki bölümler biraz geriye düşer
    const o = elemeCevabi(D, x.p);
    if (o) {
      const no = o.a.filter((y) => y == "1").length,
        ye = o.a.filter((y) => y == "0").length;
      x.u += -22 * no + 3 * ye;
    }
    x.u = Math.max(1, x.u);
    x.s = Math.max(1, dispS(x.u));
  });
  return { kc, all };
}

// ---------- 4. Gösterilecek bölümleri seç ----------
function adaylariSec({ D, u, lv, wants, pt, sr, all }) {
  const pool = all.filter((x) => lv.includes(x.p.l) && uyrukaUygun(x.p, u) && !barajDurumu(x.p, sr, pt) && !elOut(D, x.p)).sort((a, b) => b.u - a.u);
  const wxs = wants.map((w) => all.find((x) => x.p == w)),
    cand = pool.filter((x) => !wants.includes(x.p)),
    strict = cand.filter((x) => !x.cs.low.length && !x.sk.low.length),
    // olmazsa olmazı eksik bölümler önerilmez; ama hiç bölüm kalmazsa boş ekran yerine "en az riskli" olanlar uyarıyla gösterilir
    rest = strict.length >= 5 ? strict : [...strict, ...cand.filter((x) => x.cs.low.length || x.sk.low.length)];
  const nk = wxs.length > 1 ? 4 : 5,
    fc = {},
    dv = [],
    lf = [];
  wxs.forEach((x) => (fc[bolumAilesi(x.p)] = (fc[bolumAilesi(x.p)] || 0) + 1));
  rest.forEach((x) => {
    const f = bolumAilesi(x.p);
    if ((fc[f] || 0) < 3 && dv.length < nk) {
      fc[f] = (fc[f] || 0) + 1;
      dv.push(x);
    } else lf.push(x);
  });
  while (dv.length < nk && lf.length) dv.push(lf.shift());
  // Seçilen her alandan (en çok 3) en az bir program öne çıksın: yoksa en iyi eşleşeni, en düşük puanlının yerine koy.
  (D.al || []).slice(0, 3).forEach((id) => {
    if ([...wxs, ...dv].some((x) => alanOf(x.p).includes(id))) return;
    const i = lf.findIndex((x) => alanOf(x.p).includes(id));
    if (i < 0 || !dv.length) return;
    const [yeni] = lf.splice(i, 1),
      dusuk = dv.reduce((m, x, j) => (x.u < dv[m].u ? j : m), 0);
    lf.unshift(dv[dusuk]);
    dv[dusuk] = yeni;
  });
  dv.sort((a, b) => b.u - a.u);
  const show = [...wxs, ...dv],
    oth = lf.slice(0, 20);
  return { pool, wxs, strict, rest, show, oth };
}

// ---------- 5. Sonuçtan önce ek soru gerekiyor mu? (çekirdek, ince, senaryo, Evet/Hayır) ----------
// Yan etkiler (sayaçlar) D üzerine yazılır: tarayıcı bunları bir sonraki istekte geri gönderir.
function soruKapilari({ D, R, wants, v, kc, rest, show }) {
  if (!D.noGate) {
    // çekirdek yetenek kapısı
    if ((D.coreRound || 0) < 3) {
      const say = new Map();
      show.forEach((x) => coreState(x.p, v, kc).unk.forEach((d) => say.set(d, (say.get(d) || 0) + 1)));
      const dims = [...say.keys()].filter((d) => CEKIRDEK_SORULU.includes(d)).sort((a, b) => say.get(b) - say.get(a));
      D.coreRound = (D.coreRound || 0) + 1;
      if (dims.length)
        return {
          tur: "cekirdek",
          boyutlar: dims.map((d) => ({
            d,
            ornek: show
              .filter((x) => coreState(x.p, v, kc).unk.includes(d))
              .map((x) => x.p.id)
              .slice(0, 3),
          })),
        };
    }
  }
  const w0 = wants[0],
    fdist = (a) => a.v.reduce((t, x, i) => t + Math.abs(x - w0.v[i]), 0),
    fcand = w0
      ? [
          ...wants,
          ...PROGRAMLAR.filter((q) => !wants.includes(q))
            .sort((a, b) => fdist(a) - fdist(b))
            .slice(0, 5),
        ]
      : rest
          .filter((x) => x.u >= rest[0].u - 15)
          .slice(0, 8)
          .map((x) => x.p);
  if (!D.noGate) {
    // ince ayrım + ortam soruları
    if (!D.fineDone) {
      D.fineDone = 1;
      const cx = pickCtx(D, fcand, liveEv(R, D).lo2),
        qs = pickFine(D, liveEv(R, D), fcand, 4, wants);
      if (qs.length || cx.length) return { tur: "ince", cx, qs };
    }
    // senaryolar
    if (!D.scenDone) {
      D.scenDone = 1;
      const own = (D.pr && D.pr.sqxW) || [],
        qs = pickFine(D, liveEv(R, D), fcand, 6, wants, SENARYO_AGIRLIK, "sqDone", 1.2, {});
      if (qs.length || own.length) return { tur: "senaryo", qs, own: own.length };
    }
    // Evet/Hayır eleme (tek tur: önerilen ilk bölümlerin en fazla 3 grubu)
    if (!D.round) {
      D.el = D.el || {};
      const gs = [];
      show.forEach((x) => {
        const g = elemeGrubu(x.p);
        if (!g) return;
        let e = gs.find((y) => y.g == g);
        if (!e) gs.push((e = { g, ps: [] }));
        e.ps.push(x.p);
      });
      const G = gs.slice(0, EGMAX);
      if (G.length) {
        D.round = 1;
        D.e = D.e || 0;
        const ilk = !D.e;
        D.e = 1;
        return { tur: "eleme", ilk, gruplar: G.map((e) => ({ g: e.g[0], ps: e.ps.map((p) => p.id) })) };
      }
    }
  }
  return null;
}

// ---------- 6. Bölüm başına sonuç ekranı verisi ----------
const duzeyEtiketi = (x) => (x >= 7 ? "yüksek" : x <= 3 ? "düşük" : "orta");

// Öğrencinin profili ile bölümün örtüşen / çatışan boyutları (en çok ikişer tane, boyut numarası olarak)
function ortusmeCelisme(p, v, kn) {
  const ov = [],
    cf = [];
  BOYUT_TURLERI.split("").forEach((g, i) => {
    if (!kn[i]) return;
    const pv = p.v[i] ?? 4,
      x = v[i];
    if (g != "T" && x >= 6 && pv >= 6 && Math.abs(pv - x) <= 2) ov.push([i, Math.min(x, pv)]);
    const c = g == "Y" ? pv - x : g == "I" ? (pv > x ? pv - x : 0.7 * (x - pv)) : x <= 3 && pv >= 7 ? pv - x - 2 : 0;
    if (c >= 3) cf.push([i, c]);
  });
  const t = (a) =>
    a
      .sort((a, b) => b[1] - a[1])
      .slice(0, 2)
      .map((a) => a[0]);
  return { ov: t(ov), cf: t(cf) };
}

// "Neden bu bölüm?" için: öğrencinin ve bölümün ikisinin de yüksek olduğu boyutlar
function nedenBu(p, v, kn, evd) {
  const d = v
      .map((x, i) => [i, x, p.v[i] ?? 4])
      .filter(([i, x, pv]) => BOYUT_TURLERI[i] != "T" && kn[i] && x >= 6 && pv >= 6)
      .sort((a, b) => Math.min(b[1], b[2]) - Math.min(a[1], a[2]) || b[1] - a[1]),
    ev = d.find(([i]) => evd && evd[i]);
  return { n: d.length, dims: d.slice(0, 2).map(([i]) => i), ev: ev ? [ev[0], ...evd[ev[0]]] : null };
}

// Dışlanma nedenleri (neden çıkmadı?): çekirdek eksik, yetenek eksik ve kaçınılan işlerle çatışan boyutlar
const dislama = (x, avc) => ({ cs: x.cs.low.slice(), sk: x.sk.low.slice(), av: (avc || []).filter((i) => x.p.v[i] >= 6) });

// Bölüm boyunca tek tek kart verisi
function kartVerisi({ x, ctx }) {
  const { v, kn, av, evd, bm, bsd } = ctx,
    p = x.p;
  const uyar = av.filter((i) => (p.v[i] ?? 0) >= 6),
    bant = (s, kullanProfil) => {
      const b = bsd >= 8 && s >= bm + 1.5 * bsd ? "Çok uyumlu" : s >= bm + 0.5 * bsd ? "Uyumlu" : "Kısmen uyumlu";
      // sevmediğini belirttiğin alan bölümde yoğunsa ("Dikkat" uyarısı varsa) en üst etiket verilmez
      return b == "Çok uyumlu" && kullanProfil && av.some((i) => (p.v[i] ?? 0) >= 6) ? "Uyumlu" : b;
    };
  const oc = ortusmeCelisme(p, v, kn),
    top = p.v
      .map((n, i) => [i, p.v[i] ?? 4])
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map((a) => a[0]),
    alan = alanOf(p).filter((id) => (ctx.al || []).includes(id));
  return {
    id: p.id,
    s: x.s,
    u: x.u,
    band: bant(x.s, true),
    band0: bant(x.s, false),
    cs: { low: x.cs.low.slice(), unk: x.cs.unk.slice() },
    sk: { low: x.sk.low.slice() },
    uyar,
    ov: oc.ov,
    cf: oc.cf,
    top,
    why: nedenBu(p, v, kn, evd),
    alan: alan.length ? alan[0] : null,
  };
}

// Hayal bölüm kartı: öğrencinin güçlü yanları, zorlanacağı yönler ve bilgi eksik yönler (boyut numaraları)
function dreamVerisi(p, v, kn) {
  const pvv = (i) => p.v[i] ?? 4,
    n14 = [...Array(14).keys()];
  return {
    id: p.id,
    guc: n14
      .filter((i) => kn[i] && v[i] >= 6 && pvv(i) >= 6)
      .sort((x1, y1) => Math.min(v[y1], pvv(y1)) - Math.min(v[x1], pvv(x1)))
      .slice(0, 3),
    zor: n14
      .filter((i) => kn[i] && v[i] <= 4 && pvv(i) >= 7)
      .sort((x1, y1) => pvv(y1) - v[y1] - (pvv(x1) - v[x1]))
      .slice(0, 3),
    bil: n14.filter((i) => !kn[i] && pvv(i) >= 7 && BOYUT_TURLERI[i] != "T").slice(0, 3),
  };
}

// "Neden bazı bölümler çıkmadı?" özeti: puanı yüksek olduğu halde öğrencinin cevapları yüzünden elenen en çok dört bölüm
function exclNoteVerisi({ all, show, D, kimlik }) {
  const alt = Math.min(...show.map((y) => y.s)),
    alanda = (x) => alanOf(x.p).some((id) => (D.al || []).includes(id));
  return all
    .filter((x) => !show.some((y) => y.p == x.p) && x.raw != null && uyrukaUygun(x.p, kimlik.u) && (!kimlik.lv || kimlik.lv.includes(x.p.l)))
    .filter((x) => {
      const r = dislama(x, D.avc);
      return r.cs.length || r.sk.length; // yalnızca "çatışıyor" olanlar sayılmaz
    })
    .filter((x) => x.raw >= alt - 5 || (alanda(x) && x.raw >= 55))
    .sort((p, q) => (alanda(q) ? 1 : 0) - (alanda(p) ? 1 : 0) || q.raw - p.raw)
    .slice(0, 4)
    .map((x) => ({ id: x.p.id, ...dislama(x, D.avc) }));
}

// Yapay zekâ istemine ve hayal bölüm kartına giren eksikler: çekirdek eksikleri ve bilinen yetenek açıkları
function bosluklar(D, x) {
  return {
    cek: x.cs && x.cs.low ? x.cs.low.slice() : [],
    yet: Object.entries(SKREQ[x.p.n] || {})
      .filter(([s, r]) => skVal(D, +s) != null && r - skVal(D, +s) >= 2)
      .map(([s]) => +s),
  };
}

// ---------- 7. Girdiden sonuca (tek giriş noktası) ----------
// girdi: dogrula.js'in temizlediği istek gövdesi. Dönen nesne doğrudan JSON olarak istemciye gider.
function degerlendirIc(girdi) {
  const { kimlik } = girdi,
    G = girdi.G,
    wants = kimlik.wants.map(bolumById).filter(Boolean);
  const D = {
    t: girdi.yazili,
    u: kimlik.u,
    lv: kimlik.lv,
    wants,
    pr: { g: girdi.pr.g, avoid: girdi.pr.avoid, skx: girdi.pr.skx, sqxW: girdi.pr.sqxW },
    al: girdi.R.al,
    ve: girdi.ve,
    ctx: G.ctx,
    ctxDone: G.ctxDone,
    fqDone: G.fqDone,
    sqDone: G.sqDone,
    el: G.el ? Object.fromEntries(Object.entries(G.el)) : undefined,
    coreRound: G.coreRound,
    fineDone: G.fineDone,
    scenDone: G.scenDone,
    round: G.round,
    e: G.e,
    noGate: girdi.kapiYok,
  };
  D.skF = kapiYetenekleri(G, girdi.pr.sqxW);
  const C = cevaplariIsle(girdi.R, D);
  D.sk = C.sk;
  D.avc = C.avc;
  D.evd = C.evd;
  const pv = profilVektoru({ girdi, D, QH: C.QH, QE: C.QE, r2: girdi.r2 });
  const profil = { v: pv.v, kn: pv.kn, nkn: pv.nkn, guv: pv.guv, duz: pv.duz, av: pv.av };
  const donus = { profil, evd: C.evd },
    ic = { D, wants, pv };
  // bilgi yetersizse eleme yapmadan döner (tarayıcı eski davranışı uygular)
  if (pv.guv == "düşük" || pv.duz) {
    donus.yetersiz = true;
    donus.durum = sayaclar(D);
    return { donus, ic };
  }
  const { kc, all } = programlariPuanla({ D, wants, v: pv.v, av: pv.av, kn: pv.kn, nkn: pv.nkn });
  const sec = adaylariSec({ D, u: kimlik.u, lv: kimlik.lv, wants, pt: kimlik.pt, sr: kimlik.sr, all });
  Object.assign(ic, { all, sec });
  const kapi = soruKapilari({ D, R: girdi.R, wants, v: pv.v, kc, rest: sec.rest, show: sec.show });
  donus.durum = sayaclar(D);
  if (kapi) {
    donus.kapi = kapi;
    return { donus, ic };
  }
  donus.sonuc = sonucVerisi({ D, kimlik, wants, pv, all, sec });
  ic.sonuc = donus.sonuc;
  return { donus, ic };
}

// Tarayıcıya giden yanıt (iç ayrıntılar olmadan)
const degerlendir = (girdi) => degerlendirIc(girdi).donus;

// Sayaçlar: kapı değerlendirmesinin bıraktığı izler. Tarayıcı bunları saklayıp sonraki isteğe ekler.
const sayaclar = (D) => ({
  coreRound: D.coreRound || 0,
  fineDone: D.fineDone || 0,
  scenDone: D.scenDone || 0,
  round: D.round || 0,
  e: D.e || 0,
  elVar: D.el ? 1 : 0,
});

function sonucVerisi({ D, kimlik, wants, pv, all, sec }) {
  const { pool, wxs, strict, show, oth } = sec;
  const a = pool.map((x) => x.s).sort((p, q) => p - q),
    bm = a[Math.floor(a.length / 2)] || 50,
    bsd = Math.sqrt(a.reduce((q, x) => q + (x - bm) ** 2, 0) / (a.length || 1));
  const ctx = { v: pv.v, kn: pv.kn, av: pv.av, evd: D.evd, bm, bsd, al: D.al };
  const kart = {};
  [...show, ...oth].forEach((x) => (kart[x.p.id] = kartVerisi({ x, ctx })));
  const bar2 = [
    ...all
      .filter((x) => kimlik.lv.includes(x.p.l) && uyrukaUygun(x.p, kimlik.u))
      .sort((p, q) => q.u - p.u)
      .slice(0, 5)
      .map((x) => x.p),
    ...wants,
  ]
    .filter((p) => barajDurumu(p, kimlik.sr, kimlik.pt))
    .map((p) => p.id);
  // ilk iki öneri çok yakınsa: onları ayıran en belirgin iki boyut
  let yakin = null;
  if (show.length >= 2 && Math.abs(show[0].s - show[1].s) <= 3) {
    const [x, y] = show;
    yakin = pv.v
      .map((n, i) => ({ i, d: Math.abs((x.p.v[i] ?? 4) - (y.p.v[i] ?? 4)) }))
      .filter((r) => BOYUT_TURLERI[r.i] != "T" && (!pv.kn || pv.kn[r.i]) && r.d >= 3)
      .sort((p, q) => q.d - p.d)
      .slice(0, 2)
      .map((r) => ({ i: r.i, a: duzeyEtiketi(x.p.v[r.i] ?? 4), b: duzeyEtiketi(y.p.v[r.i] ?? 4) }));
  }
  // hayal bölüm kartları: güçlü yanlar, zorlanılacak yönler, bilgi eksik yönler
  const dream = wxs.map((x) => dreamVerisi(x.p, pv.v, pv.kn));
  // "Neden bazı bölümler çıkmadı?" özeti
  const exclNote = exclNoteVerisi({ all, show, D, kimlik });
  // yapay zekâ istemi ve hayal yol haritası için gerçekler
  const bos = show.map((x) => bosluklar(D, x)),
    altOf = (x) =>
      strict
        .filter((c) => c.p != x.p && uyrukaUygun(c.p, kimlik.u) && kimlik.lv.includes(c.p.l))
        .map((c) => [c.p.n, x.p.v.reduce((s2, y, k) => s2 + Math.abs(y - c.p.v[k]), 0)])
        .sort((p1, p2) => p1[1] - p2[1])
        .slice(0, 4)
        .map((z) => z[0]),
    yolOn = wxs.map((x) => {
      const g = bosluklar(D, x);
      return g.cek.length + g.yet.length > 0 ? altOf(x) : null;
    });
  return {
    bm,
    bsd,
    bolum0: { id: show[0].p.id, v: show[0].p.v.map((x) => x ?? 4) }, // "bölüm: N" etiketleri için ilk önerinin değerleri (başka bölümün profili gönderilmez)
    show: show.map((x) => x.p.id),
    oth: oth.map((x) => x.p.id),
    wxs: wxs.map((x) => x.p.id),
    havuzSayi: pool.length,
    havuzSira: wxs.map((x) => pool.indexOf(x) + 1),
    kart,
    bar2,
    yakin,
    dream,
    exclNote,
    bosluk: bos,
    yolOn,
    wxsBosluk: wxs.map((x) => bosluklar(D, x)),
  };
}

export {
  cevaplariIsle,
  degerlendir,
  degerlendirIc,
  dislama,
  dreamVerisi,
  exclNoteVerisi,
  kartVerisi,
  kapiYetenekleri,
  ortusmeCelisme,
  profilVektoru,
  programlariPuanla,
  adaylariSec,
  soruKapilari,
  sonucVerisi,
  bolumById,
  ALAN_KIMLIKLERI,
  BAGLAM,
};
