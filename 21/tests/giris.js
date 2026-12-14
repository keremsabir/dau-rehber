// Test girişi: uygulamanın tamamını yükler (ana.js) ve testlerin kullandığı iç öğeleri globalThis.__T üzerinden açar.
// Bu dosya yalnız testlerde, esbuild ile tek pakete çevrilip sahte tarayıcı ortamında çalıştırılır; siteye girmez.
import "../src/ana.js";
import { INDIRIM_BILGISI, infoBox, ingilizceNotu } from "../src/bilgi/okul-bilgisi.js";
import { TABAN_PUANLARI, barajDurumu, girisIhtimali } from "../src/bilgi/taban-puan.js";
import { EGMAX, ELEME_GRUPLARI, elOut, elemeGrubu } from "../src/sorular/eleme.js";
import { SENARYO_SORULARI, scenGate } from "../src/sorular/senaryo.js";
import { aiDenetimDurumu, aiList, aiOk, aiTxt } from "../src/ai/denetim.js";
import { BAGLAM_SORULARI, ctxAdj, pickCtx } from "../src/sorular/baglam.js";
import { askCard, exclNote, exclReasons, whyNot } from "../src/sonuc/neden-yok.js";
import { AV_MAX, CH_MAX, IKILI_SORULAR, KACINILANLAR, SECIMLER, SECIM_GRUPLARI } from "../src/sorular/sorular.js";
import { INCE_AYRIM_SORULARI, SKREQ, YETENEKLER, pickFine, skAdj, skState } from "../src/sorular/yetenek.js";
import { CORE_PEN_UNK, CORE_SORU, ZORUNLU_BOYUTLAR, coreDims, corePen, coreState } from "../src/sorular/cekirdek.js";
import { ALAN, ALAN_BONUS, alanOf } from "../src/sorular/alan.js";
import { dreamCard } from "../src/sonuc/hayal-karti.js";
import { DETAY_SORULARI, QUICK } from "../src/sorular/sihirbaz.js";
import { funnelHtml } from "../src/yonetim/yonetici-yardimci.js";
import { negDims, score, weakDims } from "../src/analiz/analiz.js";
import { BOYUTLAR, BOYUT_TURLERI, PROGRAMLAR, bolumAdi, htmlKacis } from "../src/temel/temel.js";
import { DATA_SURUM, PUAN } from "../src/veri/veri.js";
import { bolumKartlari } from "../src/veri/kartlar.js";
import { closeCard, tierOf } from "../src/sonuc/sonuc-kartlari.js";
import { KV_SURUM } from "../src/arayuz/onay.js";
import { oturumDurumu, setOturumDurumu } from "../src/temel/durum.js";

globalThis.__T = {
  infoBox,
  PT: TABAN_PUANLARI,
  INF: INDIRIM_BILGISI,
  EG: ELEME_GRUPLARI,
  SQ: SENARYO_SORULARI,
  scenGate,
  aiOk,
  aiTxt,
  aiList,
  AIG: aiDenetimDurumu,
  CQ: BAGLAM_SORULARI,
  pickCtx,
  ctxAdj,
  exclReasons,
  exclNote,
  CHG: SECIM_GRUPLARI,
  AV: KACINILANLAR,
  CH_MAX,
  AV_MAX,
  SK: YETENEKLER,
  SKREQ,
  FQ: INCE_AYRIM_SORULARI,
  pickFine,
  skAdj,
  skState,
  REQ: ZORUNLU_BOYUTLAR,
  CORE_SORU,
  coreDims,
  coreState,
  corePen,
  CORE_PEN_UNK,
  ALAN,
  alanOf,
  ALAN_BONUS,
  dreamCard,
  DQ: DETAY_SORULARI,
  CH: SECIMLER,
  QUICK,
  AB: IKILI_SORULAR,
  funnelHtml,
  whyNot,
  askCard,
  score,
  negDims,
  weakDims,
  ingilizceNotu,
  cc: girisIhtimali,
  bl: barajDurumu,
  P: PROGRAMLAR,
  PUAN,
  BK: bolumKartlari,
  GR: BOYUT_TURLERI,
  D: BOYUTLAR,
  egOf: elemeGrubu,
  elOut,
  EGMAX,
  tierOf,
  closeCard,
  esc: htmlKacis,
  nm: bolumAdi,
  KV_SURUM,
  DATA_SURUM,
  getS: () => oturumDurumu,
  get S() {
    return oturumDurumu;
  },
  set S(v) {
    setOturumDurumu(v);
  },
};
