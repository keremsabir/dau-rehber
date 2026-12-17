// Test girişi: uygulamanın tamamını yükler (ana.js) ve testlerin kullandığı iç öğeleri globalThis.__T üzerinden açar.
// Bu dosya yalnız testlerde, esbuild ile tek pakete çevrilip sahte tarayıcı ortamında çalıştırılır; siteye girmez.
//
// Puanlama ve gizli veri artık tarayıcı kodunda (src/) değil, sunucu/ klasöründedir. Eski testler aynı iddialarla çalışsın diye burada
// "birleşik görünüm" kurulur: tarayıcıdaki soru metinleri + sunucudaki ağırlıklar eski tablo biçiminde bir araya getirilir,
// puanlama fonksiyonları eski imzalarla (öğrenci durumu = oturumDurumu) sunucu fonksiyonlarına sarılır. Üretim kodu bunların hiçbirini içermez.
import "../src/ana.js";
import * as V from "../sunucu/veri.js";
import * as Pz from "../sunucu/puanlama.js";
import * as M from "../sunucu/motor.js";
import { INDIRIM_BILGISI, infoBox, ingilizceNotu } from "../src/bilgi/okul-bilgisi.js";
import { BAGLANTISIZ, DAU_SAYFALARI, TEMEL as DAU_TEMEL, dauSayfalari } from "../src/bilgi/dau-sayfalari.js";
import { TABAN_PUANLARI, barajDurumu, girisIhtimali } from "../src/bilgi/taban-puan.js";
import { ELEME_GRUPLARI, elOut, elemeGrubu } from "../src/sorular/eleme.js";
import { SENARYO_SORULARI, scenGate } from "../src/sorular/senaryo.js";
import { aiDenetimDurumu, aiList, aiOk, aiTxt } from "../src/ai/denetim.js";
import { BAGLAM_SORULARI } from "../src/sorular/baglam.js";
import { askCard, exclNote, exclReasons, whyNot } from "../src/sonuc/neden-yok.js";
import { AV_MAX, CH_MAX, IKILI_SORULAR, KACINILANLAR, SECIMLER, SECIM_GRUPLARI } from "../src/sorular/sorular.js";
import { INCE_AYRIM_SORULARI, YETENEKLER } from "../src/sorular/yetenek.js";
import { CORE_SORU } from "../src/sorular/cekirdek.js";
import { ALAN } from "../src/sorular/alan.js";
import { dreamCard } from "../src/sonuc/hayal-karti.js";
import { DETAY_SORULARI, QUICK } from "../src/sorular/sihirbaz.js";
import { funnelHtml } from "../src/yonetim/yonetici-yardimci.js";
import { BOYUTLAR, BOYUT_TURLERI, PROGRAMLAR, bolumAdi, htmlKacis } from "../src/temel/temel.js";
import { DATA_SURUM, PUAN } from "../src/veri/veri.js";
import { bolumKartlari } from "../src/veri/kartlar.js";
import { closeCard, tierOf } from "../src/sonuc/sonuc-kartlari.js";
import { KV_SURUM, kayitIzni } from "../src/arayuz/onay.js";
import { puanIstegi } from "../src/ag/puan.js";
import { kayitHtml, kayitOzeti } from "../src/yonetim/kayit-paneli.js";
import { fbCard, olayGonder } from "../src/sonuc/sonuc-kartlari.js";
import { oturumDurumu, setOturumDurumu } from "../src/temel/durum.js";
import { setIstekJetonu } from "../src/ag/api.js";

// ---- Birleşik görünümler (eski tablo biçimi) ----
const sunucuProgram = new Map(V.PROGRAMLAR.map((p) => [p.id, p]));
const P = PROGRAMLAR.map((p) => ({ ...p, v: sunucuProgram.get(p.id).v }));
const AB = IKILI_SORULAR.map(([q, a, b], i) => [q, [a, V.IKILI_AGIRLIK[i][0]], [b, V.IKILI_AGIRLIK[i][1]]]);
const CH = SECIMLER.map((t, i) => [t, V.SECIM_AGIRLIK[i][0], V.SECIM_AGIRLIK[i][1]]);
const AV = KACINILANLAR.map((t, i) => [t, V.KACIN_AGIRLIK[i][0], V.KACIN_AGIRLIK[i][1]]);
const FQ = INCE_AYRIM_SORULARI.map(([q, o], i) => [q, o.map((t, k) => [t, V.INCE_AGIRLIK[i][k]])]);
const SQ = SENARYO_SORULARI.map(([q, o], i) => [q, o.map((t, k) => [t, V.SENARYO_AGIRLIK[i][k]])]);
const CQ = BAGLAM_SORULARI.map(([id, q, o], i) => [id, q, V.BAGLAM[i][1], o.map((t, k) => [t, V.BAGLAM[i][2][k]]), V.BAGLAM[i][3]]);
const DQ = DETAY_SORULARI.map((g, gi) => {
  const w = V.DETAY_AGIRLIK[gi];
  if (g.m) return { ...g, o: g.o.map((t, k) => [t, w.o[k]]) };
  if (g.e) return g;
  return { ...g, r: g.r.map((t, k) => [t, w.r[k]]), W: w.W };
});

// Hiç cevap verilmemiş ham cevaplar (sunucu fonksiyonları canlı kanıtı bunlardan okur)
const BOS_R = { sa: Array(14).fill(null), ab: Array(8).fill(null), al: [], ch: [], av: [], dqm: {}, dq: {} };
const ham = (bank) => bank && bank.map(([, o]) => o.map(([, w]) => w));

// "En çok ayrışan iki boyut" (sunucudaki sonucVerisi ile aynı kural)
const yakinHesapla = (show, kn) => {
  const [x, y] = show.map((s) => sunucuProgram.get(s.p.id)),
    duz = (n) => (n >= 7 ? "yüksek" : n <= 3 ? "düşük" : "orta");
  return Array.from({ length: 14 }, (_, i) => ({ i, d: Math.abs((x.v[i] ?? 4) - (y.v[i] ?? 4)) }))
    .filter((r) => BOYUT_TURLERI[r.i] != "T" && (!kn || kn[r.i]) && r.d >= 3)
    .sort((p, q) => q.d - p.d)
    .slice(0, 2)
    .map((r) => ({ i: r.i, a: duz(x.v[r.i] ?? 4), b: duz(y.v[r.i] ?? 4) }));
};

globalThis.__T = {
  infoBox,
  DAUS: { BAGLANTISIZ, DAU_SAYFALARI, DAU_TEMEL, dauSayfalari },
  PT: TABAN_PUANLARI,
  INF: INDIRIM_BILGISI,
  EG: ELEME_GRUPLARI,
  SQ,
  scenGate,
  aiOk,
  aiTxt,
  aiList,
  AIG: aiDenetimDurumu,
  CQ,
  pickCtx: (cands) => Pz.pickCtx(oturumDurumu, cands),
  ctxAdj: (p) => Pz.ctxAdj(oturumDurumu, p),
  // eski imza: exclReasons(x) — x'in dışlanma nedenleri sunucudaki kuralla çıkarılır, metni tarayıcı yazar
  exclReasons: (x) => exclReasons(M.dislama(x, oturumDurumu.avc)),
  // eski durum biçimi (S.all / S.show) ile verilen bölümlerden sunucu özeti hesaplanıp ekrana yazdırılır
  exclNote: () => {
    oturumDurumu.exclNote = M.exclNoteVerisi({
      all: oturumDurumu.all || [],
      show: oturumDurumu.show || [],
      D: oturumDurumu,
      kimlik: { u: oturumDurumu.u, lv: oturumDurumu.lv },
    });
    return exclNote();
  },
  CHG: SECIM_GRUPLARI,
  AV,
  CH_MAX,
  AV_MAX,
  SK: YETENEKLER,
  SKREQ: V.SKREQ,
  FQ,
  pickFine: (cands, max, focus, bank, usedKey, esik, fam) =>
    Pz.pickFine(oturumDurumu, Pz.liveEv(BOS_R, oturumDurumu), cands, max, focus, ham(bank), usedKey, esik, fam),
  skAdj: (p) => Pz.skAdj(oturumDurumu, p),
  skState: (p) => Pz.skState(oturumDurumu, p),
  REQ: V.ZORUNLU_BOYUTLAR,
  CORE_SORU,
  coreDims: Pz.coreDims,
  coreState: Pz.coreState,
  corePen: Pz.corePen,
  CORE_PEN_UNK: Pz.CORE_PEN_UNK,
  ALAN,
  alanOf: Pz.alanOf,
  ALAN_BONUS: V.ALAN_BONUS,
  // eski imza: dreamCard({ p, s }) — güçlü/zorlayıcı yönler sunucudaki kuralla S.v / S.kn'den hesaplanıp karta verilir
  dreamCard: (x) => {
    oturumDurumu.dream = [M.dreamVerisi(sunucuProgram.get(x.p.id), oturumDurumu.v, oturumDurumu.kn)];
    const alan = Pz.alanOf(x.p).filter((id) => (oturumDurumu.al || []).includes(id));
    return dreamCard({ band: "Uyumlu", cs: { low: [] }, alan: alan.length ? alan[0] : null, ...x }, 0);
  },
  DQ,
  CH,
  QUICK,
  AB,
  funnelHtml,
  whyNot,
  askCard,
  score: Pz.score,
  negDims: Pz.negDims,
  weakDims: Pz.weakDims,
  ingilizceNotu,
  cc: girisIhtimali,
  bl: barajDurumu,
  P,
  PUAN,
  BK: bolumKartlari,
  GR: BOYUT_TURLERI,
  D: BOYUTLAR,
  egOf: elemeGrubu,
  elOut,
  tierOf,
  closeCard: (show, kn) => closeCard(show, yakinHesapla(show, kn)),
  esc: htmlKacis,
  nm: bolumAdi,
  KV_SURUM,
  kayitIzni,
  puanIstegi,
  fbCard,
  olayGonder,
  kayitHtml,
  kayitOzeti,
  DATA_SURUM,
  setIstekJetonu,
  // tarayıcıdaki ham soru tabloları (yalnız metinler); sunucu tablolarıyla boyut uyumu tests/sunucu-veri.test.js'te sınanır
  istemci: {
    AB: IKILI_SORULAR,
    CH: SECIMLER,
    CHG: SECIM_GRUPLARI,
    AV: KACINILANLAR,
    FQ: INCE_AYRIM_SORULARI,
    SQ: SENARYO_SORULARI,
    CQ: BAGLAM_SORULARI,
    DQ: DETAY_SORULARI,
  },
  getS: () => oturumDurumu,
  get S() {
    return oturumDurumu;
  },
  set S(v) {
    setOturumDurumu(v);
  },
};
