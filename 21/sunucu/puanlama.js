// Puanlama çekirdeği: saf fonksiyonlar. DOM yok, genel (global) öğrenci durumu yok; öğrenciye ait her şey parametreyle gelir.
// "D" = öğrencinin o ana kadarki durumu (eskiden tarayıcıdaki oturumDurumu). Alanlar: sk (yetenek puanları), skF (kapı cevaplarından gelen yetenek puanları),
// avc, ctx, ctxDone, fqDone, sqDone, el, coreRound, fineDone, scenDone, round, ve, wants (bölüm nesneleri), pr (yapay zekâ profili), al (seçilen alanlar).
import {
  ALAN_KURAL,
  BAGLAM,
  CEKIRDEK_SORULU,
  CQCORE,
  ELEME_GRUP,
  FIELD_GRP,
  FQFAM,
  IKILI_AGIRLIK,
  INCE_AGIRLIK,
  KACIN_AGIRLIK,
  PROGRAMLAR,
  SECIM_AGIRLIK,
  SECIM_GRUPLARI,
  SKREQ,
  YETENEK_BOYUT_ESLESMESI,
  ZORUNLU_BOYUTLAR,
  ALAN_BONUS,
} from "./veri.js";

const BOYUT_TURLERI = "YIIIYIIITTTTYT"; // Y yetenek, I ilgi, T çalışma koşulu (puana girmez)
const SMAX = 95; // ekranda gösterilen en yüksek uyum yüzdesi

// Türkçe küçük harf: Worker ortamında yerel ayar verisine (ICU) güvenmemek için kendi çevirimiz. "İ"->"i", "I"->"ı", diğerleri standart.
const trKucuk = (s) =>
  String(s ?? "")
    .replace(/İ/g, "i")
    .replace(/I/g, "ı")
    .toLowerCase();

const boyutVektoru = (a) => {
  const v = (a || []).slice(0, 14).map((x) => (x == null || x === "" || !isFinite(+x) ? 4 : Math.max(0, Math.min(9, Math.round(+x)))));
  while (v.length < 14) v.push(4);
  return v;
};

const uyrukaUygun = (p, u) => (u == "TC" ? !/[kf]/.test(p.f) : u.startsWith("KKTC") ? !/[sf]/.test(p.f) : true);

// Başarı sırası / puan türü barajları (tarayıcıdaki src/bilgi/taban-puan.js ile aynı kurallar; tests/sunucu.test.js bunların eşitliğini denetler)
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

// ---------- 1. Uyum puanı ----------
function score(p, s, avoid, kn) {
  let w = 0,
    d = 0;
  s.forEach((x, i) => {
    const g = BOYUT_TURLERI[i];
    if (g == "T") return;
    const pv = p.v[i] ?? 4,
      df = pv - x;
    if (kn && !kn[i]) {
      d += 0.25 * 0.5 * Math.abs(df);
      w += 0.25;
      return;
    }
    const k = 0.6 + x / 3 + (avoid.includes(i) ? 1.5 : 0) + ((ZORUNLU_BOYUTLAR[p.n] || []).includes(i) ? 1 : 0);
    d += k * (g == "Y" ? (df > 0 ? df : pv >= 5 ? 0.2 * Math.max(0, -df - 2) : 0) : df > 0 ? df : 0.7 * -df);
    w += k;
  });
  let r = 100 * Math.max(0, 1 - d / w / 5.5);
  avoid.forEach((i) => {
    const pv = p.v[i] ?? 0;
    if (pv >= 6) r -= Math.min(30, (pv - 5) * (s[i] <= 2 ? 6 : 4));
  });
  // Öğrenci bir boyutu açıkça istemiyorsa (<=2) ve bölüm o boyutu çok istiyorsa (>=8) kaçınma kadar sert olmayan sabit bir düşüş uygulanır.
  // Çalışma koşulu (T) boyutlarında aynı kural geçerlidir ama üç cevap üst üste binmesin diye toplam en fazla 12 puan düşer.
  let kosulCezasi = 0;
  s.forEach((x, i) => {
    if (avoid.includes(i) || x > 2 || (p.v[i] ?? 0) < 8 || (kn && !kn[i])) return;
    if (BOYUT_TURLERI[i] == "T") kosulCezasi = Math.min(12, kosulCezasi + 8);
    else r -= 8;
  });
  r -= kosulCezasi;
  return Math.max(1, Math.min(99, Math.round(r)));
}

// ---------- 2. Yazıdaki olumsuz ifadeler ----------
const BOYUT_KELIMELERI = [
  /matemati|sayısal|sayılar|formül|hesap|geometri|analitik|problem çöz/,
  /yaratıcı|tasarım|çizim|resim|sanat/,
  /insanlarla|iletişim|sosyal(?! medya| bilim| bilgi)/,
  /el becerisi|tamir|atölye|elle /,
  /okum|(?<!kod |kodu |kodları |program |programı |yazılım |uygulama )yazma|kitap|edebiyat|makale/,
  /bilgisayar(?![a-zçğıöşü]* (?:oyun|oyna))|yazılım|kodlama|kod yaz|kodları yaz|program yaz|uygulama yaz|programlama|ekran|masa başı/,
  /yönetim|girişim|liderlik|ticaret/,
  /araştırma|deney|laboratuvar|bilimsel/,
  /stres|yoğun tempo|baskı/,
  /ekip|grup çalışma/,
  /dışarıda|saha|açık hava/,
  /konuşma|sunum|sahne/,
  /detay|titiz/,
  /fiziksel|ayakta|yorucu|nöbet/,
];
const CUMLE_BOLME = /[.!?;\n]+|(?<!\p{L})(?:ama|fakat|ancak|lakin)(?!\p{L})/u;
// İSTEK (sevmiyorum, istemiyorum) kaçınma sayılır; YETENEK (yapamıyorum, zayıfım) yalnızca düşük puan verir, kaçınma değildir
const OLUMSUZ_KALIP = /sevm|sevem|hoşlanm|nefret|sıkıl|sıkıcı|sıkıy|sıkar|çekin|korku|(?<!\p{L})istem|tercih etm|ilgimi çekm|ilgilenm|berbat|bıktım/u,
  ZAYIFLIK_KALIBI = /yapam|anlam(ıy|ay)|anlayam|iyi değil|kötüyüm|zayıf|zorlan|beceremi|başaram|yetersiz/u,
  OLUMLU_KALIP =
    /korkmuyor|korkmam|sıkılmıyor|sıkılmam|zorlanmıyor|zorlanmam|nefret etmiyor|nefret etmem|çekinmiyor|çekinmem|sorun değil|problemim yok|severim|seviyorum|hoşlanırım|bayılırım|merak ederim|ilgimi çeker/;

const dimsOf = (txt, test) => {
  const o = new Set();
  trKucuk(txt)
    .split(CUMLE_BOLME)
    .forEach((c) => {
      if (!test(c) || OLUMLU_KALIP.test(c)) return;
      BOYUT_KELIMELERI.forEach((r, i) => r.test(c) && o.add(i));
    });
  return o;
};
const negDims = (txt) => dimsOf(txt, (c) => OLUMSUZ_KALIP.test(c)),
  weakDims = (txt) => dimsOf(txt, (c) => ZAYIFLIK_KALIBI.test(c) && !OLUMSUZ_KALIP.test(c));

// ---------- 3. İlgi alanı ----------
const alanOf = (p) => ALAN_KURAL.filter(([, r]) => r.test(p.n)).map(([id]) => id);

// ---------- 4. Çekirdek yetenekler ----------
const CORE_ESIK = 8,
  CORE_LOW = 3,
  CORE_PEN_UNK = 8;

const coreDims = (p) =>
  ZORUNLU_BOYUTLAR[p.n] ||
  p.v
    .map((x, i) => [x, i])
    .filter(([x, i]) => x >= CORE_ESIK && BOYUT_TURLERI[i] != "T")
    .map(([, i]) => i);

const coreState = (p, v, kn) => {
  const c = coreDims(p);
  return {
    low: c.filter((i) => kn[i] && v[i] <= CORE_LOW),
    unk: c.filter((i) => !kn[i]),
    mid: c.filter((i) => kn[i] && v[i] > CORE_LOW && v[i] < 6).map((i) => [i, v[i]]),
  };
};

const corePen = (cs) =>
  (cs.low.length ? Math.min(45, 25 + 10 * (cs.low.length - 1)) : 0) +
  (cs.unk.length ? CORE_PEN_UNK : 0) +
  (cs.mid ? cs.mid.reduce((a, [, x]) => a + 7 * (6 - x), 0) : 0);

// ---------- 5. Bölüme özel yetenekler ----------
const skVal = (D, s) => (D.sk && D.sk[s] != null ? Math.max(0, Math.min(10, 5 + D.sk[s])) : null);

function skState(D, p) {
  const q = SKREQ[p.n] || {},
    low = [];
  Object.entries(q).forEach(([s, r]) => {
    const x = skVal(D, +s);
    if (x != null && r >= 8 && x <= 3) low.push(+s);
  });
  return { low };
}

function skAdj(D, p) {
  const q = SKREQ[p.n] || {};
  const pens = [];
  let bon = 0;
  Object.entries(q).forEach(([s, r]) => {
    const x = skVal(D, +s);
    if (x == null) return;
    const d = x - r;
    if (d < 0) pens.push(Math.min(14, -d * 3));
    else bon += x >= 7 && r >= 7 ? 1.5 : 0.7;
  });
  // Çok beceri isteyen bölümler haksız cezalanmasın: en büyük eksik tam, diğerleri %35 sayılır
  pens.sort((a, b) => b - a);
  const pen = (pens[0] || 0) + 0.35 * pens.slice(1).reduce((t, v) => t + v, 0);
  // Ödül en fazla +2 (bölüm sadece az şey istediği için puan kazanmasın); ceza %40 yumuşatıldı
  return Math.max(-20, Math.min(2, bon) - pen * 0.6);
}

// ---------- 6. Canlı eğilim: sihirbazdaki cevaplardan "ilgisiz / ilgili" boyutlar (eskiden DOM'dan okunurdu, şimdi cevap listelerinden) ----------
// R: sa (14 değer 0-4 ya da null), av/ch (işaretlenen seçenek numaraları), ab (8 değer 0/1/null), al (alan kimlikleri)
function liveEv(R, D) {
  const d = Array(14).fill(0),
    h = Array(14).fill(0);
  for (let i = 0; i < 14; i++) {
    const k = R.sa[i];
    if (k != null) {
      if (k == 0) d[i] += 3;
      else if (k == 1) d[i] += 2;
      else if (k == 3) h[i] += 2;
      else if (k == 4) h[i] += 3;
    }
  }
  R.av.forEach((x) => KACIN_AGIRLIK[x][0].forEach((i) => (d[i] += 3)));
  R.ch.forEach((x) => SECIM_AGIRLIK[x][0].forEach((i) => (h[i] += 2)));
  IKILI_AGIRLIK.forEach(([a, b], i) => {
    const c = R.ab[i];
    if (c == null) return;
    const ch = c == 0 ? a : b,
      ot = c == 0 ? b : a;
    ch.forEach(([x, w]) => (h[x] += w * 0.7));
    ot.forEach(([x, w]) => (d[x] += w * 0.4));
  });
  ((D.pr && D.pr.avoid) || []).forEach((i) => Number.isInteger(+i) && +i >= 0 && +i < 14 && (d[+i] += 3));
  (D.wants || []).filter(Boolean).forEach((p) => {
    (ZORUNLU_BOYUTLAR[p.n] || []).forEach((i) => (h[i] += 1.5));
    p.v.forEach((x, i) => x >= 8 && BOYUT_TURLERI[i] != "T" && (h[i] += 1));
  });
  const lo = new Set(d.map((x, i) => (x >= 3 && x > h[i] ? i : -1)).filter((i) => i >= 0));
  const lo2 = new Set(d.map((x, i) => (x >= 2 && x > h[i] ? i : -1)).filter((i) => i >= 0)); // "Az" da sayılır (yalnızca ilgi listesi için)
  const grp = {};
  R.al.forEach((id) => (FIELD_GRP[id] || []).forEach((g) => (grp[g] = (grp[g] || 0) + 3)));
  return { d, h, lo, lo2, grp };
}

// ---------- 7. İnce ayrım / senaryo soru seçimi ----------
// bank: soru başına seçenek ağırlık tablolarının listesi (INCE_AGIRLIK ya da SENARYO_AGIRLIK); usedKey: D içindeki "sorulmuş sorular" listesi
function pickFine(D, ev, cands, max = 3, focus = [], bank = INCE_AGIRLIK, usedKey = "fqDone", esik = 2.5, fam = FQFAM) {
  const FQ = bank,
    FQF = fam;
  const cs = cands.slice(0, 9).map((p) => SKREQ[p.n] || {});
  const used = new Set(D[usedKey] || []);
  const out = [];
  // 1) Öğrencinin hayalindeki bölümün bilinmeyen kritik yeteneklerini öncelikle sor
  const need = {};
  focus.forEach((p) =>
    Object.entries(SKREQ[p.n] || {}).forEach(([s, r]) => {
      if (r >= 7 && skVal(D, +s) == null) need[s] = Math.max(need[s] || 0, r);
    })
  );
  Object.entries(need)
    .sort((a, b) => b[1] - a[1])
    .forEach(([s]) => {
      if (out.length >= 2) return;
      let qi = -1,
        bw = 0;
      FQ.forEach((q, i) => {
        if (used.has(i) || out.includes(i)) return;
        const m = Math.max(0, ...q.map((w) => Math.abs(w[s] || 0))) - 0.01 * q.length; // o yeteneği en çok ölçen, en kısa soru
        if (m > bw) ((bw = m), (qi = i));
      });
      if (qi >= 0) out.push(qi);
    });
  out.forEach((q) => used.add(q));
  const aff = (q, c) => q.map((w) => Object.entries(w).reduce((a, [s, k]) => a + k * (c[s] || 0), 0));
  const cov = {};
  for (let n = out.length; n < max; n++) {
    let best = null,
      bs = 0;
    const lo = ev.lo2; // "Hiç" ve "Az" dediğin alanlar
    const top3 = cands.slice(0, 3).map((p) => SKREQ[p.n] || {});
    FQ.forEach((q, qi) => {
      if (used.has(qi)) return;
      // sevmediğini belirttiğin konuya başka sorudan dönme; ilk 3 aday o yeteneği güçlü istiyorsa yine sor
      const ks = [...new Set(q.flatMap((w) => Object.keys(w).map(Number)))];
      const guclu = top3.some((c) => ks.some((k) => (c[k] || 0) >= 8));
      const gFam = cands.slice(0, 3).some((p) => (ZORUNLU_BOYUTLAR[p.n] || []).some((i) => (FQF[qi] || []).includes(i)));
      if (!gFam && FQF[qi] && FQF[qi].every((i) => lo.has(i))) return;
      if (!guclu && ks.length && ks.every((k) => (YETENEK_BOYUT_ESLESMESI[k] || []).length && YETENEK_BOYUT_ESLESMESI[k].every((i) => lo.has(i)))) return;
      if (q.every((w) => Object.keys(w).every((s) => skVal(D, +s) != null))) return; // zaten bildiğimiz yeteneği tekrar sorma
      const A = cs.map((c) => aff(q, c));
      let sc = 0;
      for (let a = 0; a < cs.length; a++)
        for (let b = a + 1; b < cs.length; b++) {
          const sep = A[a].reduce((t, x, o) => t + Math.abs(x - A[b][o]), 0) / 10;
          sc += sep / (1 + (cov[a + "," + b] || 0));
        }
      cs.forEach((c) =>
        Object.keys(c).forEach((s) => {
          if (c[s] >= 8 && skVal(D, +s) == null && q.some((w) => w[s])) sc += 0.6;
        })
      );
      if (sc > bs) ((bs = sc), (best = qi));
    });
    if (best == null || bs < esik) break;
    used.add(best);
    out.push(best);
    const A = cs.map((c) => aff(FQ[best], c));
    for (let a = 0; a < cs.length; a++)
      for (let b = a + 1; b < cs.length; b++) cov[a + "," + b] = (cov[a + "," + b] || 0) + A[a].reduce((t, x, o) => t + Math.abs(x - A[b][o]), 0) / 10;
  }
  return out;
}

// ---------- 8. Ortam (bağlam) soruları ----------
function pickCtx(D, cands, lo2 = new Set()) {
  const done = new Set(D.ctxDone || []),
    names = cands.map((p) => p.n);
  return BAGLAM.map((q, i) => [q, i])
    .filter(
      ([q]) => !done.has(q[0]) && !lo2.has(CQCORE[q[0]]) && names[0] != null && q[1].includes(names[0]) && names.filter((n) => q[1].includes(n)).length >= q[3]
    )
    .map(([, i]) => i)
    .slice(0, 1); // lider tek aileden olduğu için tek ortam sorusu
}

// Cevaplanan ortam sorusuna göre: seçilen ortamın bölümleri öne, ailenin diğerleri biraz geri
function ctxAdj(D, p) {
  let a = 0;
  Object.entries(D.ctx || {}).forEach(([id, o]) => {
    const q = BAGLAM.find((x) => x[0] == id);
    if (!q || o < 0 || !q[1].includes(p.n)) return;
    a += q[2][o].includes(p.n) ? 8 : -4;
  });
  return a;
}

// ---------- 9. Evet/Hayır elemesi ----------
const elemeGrubu = (p) => ELEME_GRUP.find((g) => g[1](p));
const elemeCevabi = (D, p) => {
  const g = elemeGrubu(p),
    a = D.el && g && D.el[g[0]];
  return a ? { g, a } : null;
};
const elOut = (D, p) => {
  const o = elemeCevabi(D, p);
  return !!o && o.a.filter((y) => y == "1").length >= 2;
};
const bolumAilesi = (p) => {
  const g = elemeGrubu(p);
  return g ? g[0] : p.n;
};

const dispS = (u) => (u <= 85 ? Math.round(u) : Math.min(SMAX, Math.round(85 + (SMAX - 85) * (1 - Math.exp(-(u - 85) / 20)))));

export {
  alanOf,
  ALAN_BONUS,
  barajDurumu,
  BARAJ,
  BOYUT_TURLERI,
  bolumAilesi,
  boyutVektoru,
  CEKIRDEK_SORULU,
  coreDims,
  coreState,
  corePen,
  CORE_PEN_UNK,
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
  SECIM_GRUPLARI,
  skAdj,
  skState,
  skVal,
  SMAX,
  trKucuk,
  uyrukaUygun,
  weakDims,
};
