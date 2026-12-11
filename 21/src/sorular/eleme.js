import { bolumAdi, byId, htmlKacis } from "../temel/temel.js";
import { oturumDurumu } from "../temel/durum.js";
import { sihirbazKur, wnav } from "./sihirbaz.js";
import { olayGonder } from "../sonuc/sonuc-kartlari.js";
import { finish } from "../sonuc/sonuc.js";

// Bölüm gruplarına özel eleyici sorular (Evet = bölüme uygun cevap). Sıra önemli: ilk eşleşen grup alınır.
const ELEME_GRUPLARI = [
  [
    (p) => /Öğretmenliği$/.test(p.n),
    "ogr",
    [
      "Her gün 25-30 kişilik bir sınıfı tek başına yönetip ders anlatmak sana çekici geliyor mu?",
      "Mezuniyetten sonra öğretmen olabilmek için ek sınavlara girip atamayı beklemeyi göze alır mısın?",
    ],
  ],
  [
    (p) =>
      /^(Hemşirelik|Ebelik|Paramedik)/.test(p.n) ||
      (p.l == "O" &&
        /Ağız|Ameliyathane|Anestezi|Diyaliz|Fizyoterapi|Radyoterapi|İlk ve Acil|Ortopedik|Tıbbi Görüntüleme/.test(p.n)),
    "sag",
    [
      "Kan, yara, hasta bedeni ve acil durumlar karşısında rahat kalabileceğinden emin misin?",
      "Gece nöbeti, vardiya ve ayakta geçen uzun saatlerle çalışmayı göze alır mısın?",
    ],
  ],
  [
    (p) => /Aşçılık|Pastacılık|Gastronomi/.test(p.n),
    "mut",
    [
      "Sıcak, gürültülü ve dar bir mutfakta günde 8-10 saat ayakta çalışabilir misin?",
      "Akşam, hafta sonu ve bayramlarda çalışmayı normal karşılar mısın?",
    ],
  ],
  [
    (p) => /Turizm|Sivil Havacılık|Rekreasyon/.test(p.n),
    "tur",
    [
      "Yorgun ve sinirli olsan bile müşteriye güler yüzle hizmet verebilir misin?",
      "Hafta sonu, bayram ve tatillerde çalışmayı kabul eder misin?",
    ],
  ],
  [
    (p) => p.l == "O",
    "otek",
    [
      "Teorik dersler yerine ağırlıklı olarak uygulama yaparak öğrenmeyi tercih eder misin?",
      "Mezuniyetten sonra mühendis değil, uygulayıcı ve teknik eleman olarak çalışmayı kabul eder misin?",
    ],
  ],
  [
    (p) => /^(Bilgisayar|Yazılım|Yapay Zeka|Bilişim Sistemleri|Bilgi Güvenliği|Yönetim Bilişim)/.test(p.n),
    "bil",
    [
      "Bir hatayı bulmak için saatlerce tek başına kod veya sistem içinde uğraşmaya sabredebilir misin?",
      "İlk yıllarda analiz, ayrık matematik ve algoritma gibi yoğun matematik derslerinde zorlansan da çalışıp geçmeyi göze alır mısın?",
    ],
  ],
  [
    (p) => /^(Elektrik|Elektronik|Enerji|Mekatronik|Biyomedikal)/.test(p.n),
    "elk",
    [
      "Fizik ve ileri matematik (devre analizi, diferansiyel denklemler) derslerine yoğun çalışmayı göze alır mısın?",
      "Laboratuvarda saatlerce devre kurup ölçüm yapmak sana keyifli gelir mi?",
    ],
  ],
  [
    (p) => /^(Makine|İnşaat)/.test(p.n),
    "mak",
    [
      "Statik, mukavemet ve termodinamik gibi hesaplamalı derslere yoğun çalışmayı göze alır mısın?",
      "Şantiye, atölye veya fabrika gibi sahada, açık havada ve gürültülü ortamda çalışmaya hazır mısın?",
    ],
  ],
  [
    (p) => /^(Endüstri|İşletme Mü)/.test(p.n),
    "end",
    [
      "Optimizasyon, olasılık ve istatistik gibi sayısal derslere yoğun çalışmayı göze alır mısın?",
      "Hem mühendislik hesabını hem yönetim ve iş süreçlerini birlikte öğrenmek ister misin?",
    ],
  ],
  [
    (p) => /Mimarlık$/.test(p.n),
    "mim",
    [
      "Haftalarca süren çizim ve maket projelerine ve jüride eleştirilmeye hazır mısın?",
      "Teslim öncesi geceleri stüdyoda geçirmeyi kabul eder misin?",
    ],
  ],
  [
    (p) => /^Hukuk/.test(p.n),
    "huk",
    [
      "Uzun ve ağır dille yazılmış kanun ve karar metinlerini her gün okumaya katlanır mısın?",
      "Kendi fikrine zıt bir tarafı bile savunmak ve karşı tarafla tartışmak sana doğal geliyor mu?",
    ],
  ],
  [
    (p) => /^(Psikoloji|Rehberlik)/.test(p.n),
    "psi",
    [
      "Başkalarının acı verici ve ağır hikâyelerini dinlerken duygusal olarak ayakta kalabileceğine inanıyor musun?",
      "İstatistik ve araştırma yöntemi derslerine yoğun çalışmayı göze alır mısın?",
    ],
  ],
  [
    (p) => /^(Fizik|Kimya|Matematik ve|İstatistik ve|Aktüerya|Moleküler)/.test(p.n),
    "bas",
    [
      "Soyut ve teorik derslere (ispat, kuram) uzun süre çalışmaya hazır mısın?",
      "Mezuniyetten sonra yüksek lisans veya akademik yolu da düşünür müsün?",
    ],
  ],
  [
    (p) => /^(Arkeoloji|Türk Dili)/.test(p.n),
    "hum",
    [
      "Haftada onlarca sayfa kitap ve makale okuyup yorumlamak sana keyif verir mi?",
      "Mezuniyet sonrası iş alanlarının dar olabileceğini kabul eder misin?",
    ],
  ],
  [
    (p) => /Mütercim/.test(p.n),
    "mut2",
    [
      "Hazırlık yılında ve sonrasında yoğun İngilizce çalışmaya hazır mısın?",
      "Metinleri kelime kelime, titizlikle çevirmek her gün saatlerce hoşuna gider mi?",
    ],
  ],
  [
    (p) => /^(Tıp|Diş Hekimliği|Eczacılık)$/.test(p.n),
    "tip",
    [
      "5-6 yıl boyunca yoğun ezber ve sınav temposuna dayanabilir misin?",
      "Hasta, kan ve acil durumlarla her gün karşılaşmaya hazır mısın?",
    ],
  ],
  [
    (p) => /^(Fizyoterapi ve|Beslenme|Egzersiz)/.test(p.n),
    "fiz",
    [
      "Anatomi ve fizyoloji gibi ezber ağırlıklı derslere yoğun çalışmayı göze alır mısın?",
      "İnsanlarla birebir ve uzun süre ilgilenerek çalışmayı kabul eder misin?",
    ],
  ],
  [
    (p) => /^(Finans|Muhasebe ve Finans|İktisat)/.test(p.n),
    "fin",
    [
      "Günde saatlerce rakamlar, tablolar ve grafiklerle çalışmaya dayanabilir misin?",
      "Küçük bir hatanın büyük sonuç doğurabileceği titiz bir işi kabul eder misin?",
    ],
  ],
  [
    (p) => /^(İşletme$|Pazarlama|İnsan Kaynakları|Uluslararası Ticaret|Sağlık Yönetimi)/.test(p.n),
    "isl",
    [
      "İnsanları ikna etmek, satış yapmak veya ekip yönetmek gibi aktif rollerde olmak ister misin?",
      "Hedef ve rekabet baskısının yüksek olduğu bir iş ortamı sana uyar mı?",
    ],
  ],
  [
    (p) => /^(Uluslararası İlişkiler|Siyaset|Kamu Yönetimi)/.test(p.n),
    "sos",
    [
      "Güncel siyaseti, tarihi ve dünya olaylarını her gün takip etmek ilgini çeker mi?",
      "Çok sayıda rapor, makale ve okuma ağırlıklı bir eğitime hazır mısın?",
    ],
  ],
  [
    (p) => /^(Halkla İlişkiler|Radyo, Televizyon|Görsel İletişim|Yeni Medya)/.test(p.n),
    "med",
    [
      "Kısa sürede yaratıcı fikir üretme ve teslim baskısı altında çalışmaya hazır mısın?",
      "Çalışmalarını başkalarına gösterip eleştiri almaya ve gerekirse baştan yapmaya açık mısın?",
    ],
  ],
  [
    (p) => /^Dijital Oyun/.test(p.n),
    "oyn",
    [
      "Oyun oynamak ile oyun yapmak farklı şeylerdir; kodlama ve 3D modelleme gibi teknik işlerle de uğraşmak ister misin?",
      "Aylarca tek bir projede ekiple çalışmayı kabul eder misin?",
    ],
  ],
];

const elemeGrubu = (p) => ELEME_GRUPLARI.find((g) => g[0](p));

const elemeCevabi = (p) => {
  const g = elemeGrubu(p),
    a = oturumDurumu.el && g && oturumDurumu.el[g[1]];
  return a ? { g, a } : null;
};

const elemeUyarisi = (p) => {
  const o = elemeCevabi(p);
  if (!o) return "";
  const n = o.g[2].filter((q, i) => o.a[i] == "1");
  return n.length
    ? `<div style="color:var(--no);margin-top:8px"><b>Dikkat:</b> şu sorulara "Hayır" dedin: ${htmlKacis(n.join(" / "))} Bu yüzden uyum puanı düşürüldü.</div>`
    : "";
};

const EGMAX = 3,
  elOut = (p) => {
    const o = elemeCevabi(p);
    return !!o && o.a.filter((y) => y == "1").length >= 2;
  };

const elNote = (p) => {
  const g = elemeGrubu(p);
  return g && oturumDurumu.el && !(g[1] in oturumDurumu.el)
    ? '<div class="mu"><small>Bu bölümün ön koşul soruları sorulmadı.</small></div>'
    : "";
};

// Tek tur: önerilen ilk bölümlerin en fazla 3 grubu, grup başına 2 soru (toplam en fazla 6)
function elGate(show) {
  if (oturumDurumu.round) return false;
  oturumDurumu.el = oturumDurumu.el || {};
  const gs = [];
  show.forEach((x) => {
    const g = elemeGrubu(x.p);
    if (!g) return;
    let e = gs.find((y) => y.g == g);
    if (!e) gs.push((e = { g, ps: [] }));
    e.ps.push(x.p);
  });
  const G = gs.slice(0, EGMAX);
  if (!G.length) return false;
  oturumDurumu.round = 1;
  if (byId("el")) byId("el").remove();
  if (!oturumDurumu.e) {
    oturumDurumu.e = 1;
    olayGonder("el");
  }
  const steps = G.flatMap((e, gi) =>
    e.g[2].map(
      (q, qi) =>
        `<div class="st" data-auto="1"><small>${htmlKacis(e.ps.map(bolumAdi).join(", "))}</small><p style="font-weight:600;margin:8px 0 12px">${htmlKacis(q)}</p><div class="opts" style="grid-template-columns:repeat(2,1fr)">${["Evet", "Hayır"].map((a, ai) => `<label class="rd" style="min-height:56px"><input type="radio" name="el${gi}_${qi}" value="${ai}">${a}</label>`).join("")}</div>${wnav("Atla")}</div>`,
    ),
  );
  byId("qa").insertAdjacentHTML(
    "beforeend",
    `<div class="card" id="el"><h2>Son eleme</h2><p class="mu" id="elp"></p><p class="mu"><small>Önerilen bölümlerin ön koşulları. Her "Hayır" bölümün puanını düşürür, iki "Hayır" bölümü öneri listesinden çıkarır. Atlayabilirsin.</small></p><div id="elw">${steps.join("")}</div><button id="fin2" style="display:none">Sonucu göster</button></div>`,
  );
  byId("fin2").onclick = () => {
    G.forEach((e, gi) => {
      oturumDurumu.el[e.g[1]] = e.g[2].map((q, qi) => {
        const c = document.querySelector(`input[name=el${gi}_${qi}]:checked`);
        if (c) oturumDurumu.C.ans.push({ soru: "Bölüm eleme sorusu: " + q, cevap: c.value == "0" ? "Evet" : "Hayır" });
        return c ? c.value : "";
      });
    });
    byId("fin2").disabled = true;
    byId("el").style.display = "none";
    byId("out").scrollIntoView({ behavior: "smooth" });
    finish();
  };
  sihirbazKur(byId("elw"), { prog: byId("elp"), onEnd: () => byId("fin2").click() });
  byId("el").scrollIntoView({ behavior: "smooth" });
  return true;
}

export { EGMAX, ELEME_GRUPLARI, elemeCevabi, elemeGrubu, elemeUyarisi, elGate, elNote, elOut };
