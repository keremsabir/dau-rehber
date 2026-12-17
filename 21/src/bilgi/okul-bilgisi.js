import { INF_RAW } from "../veri/veri.js";
import { bolumAdi, byId, htmlKacis, PROGRAMLAR } from "../temel/temel.js";
import { kktcModu } from "../arayuz/kktc.js";
import { TABAN_PUANLARI } from "./taban-puan.js";
import { dauSayfalari } from "./dau-sayfalari.js";
import { bkHtml } from "../sonuc/sonuc-kartlari.js";

const OKUL_GENEL =
  "Okul genel: 12 fakülte, 110 ülkeden 16 binden fazla öğrenci var; İngilizce programlarda geçerli yeterlik belgesi yoksa İngilizce Hazırlık Okulu yeterlik sınavı gerekir (2026 genel tanıtım broşürü).";

// Derslerin İngilizce olmasını istemeyen (cevap 2 = "İstemem") öğrenciye okulun genel İngilizce hazırlık bilgisini gösterir.
// Bölümlerin hangi dilde okutulduğuna dair verimiz yok; bu yüzden puana girmez ve bölüm adı vermez, yalnızca kaynaklı genel bilgiyi ve doğrulama önerisini yazar.
const ingilizceNotu = (cevap) =>
  cevap === 2
    ? '<div class="card"><b>İngilizce hakkında:</b> Derslerin İngilizce olmasını istemediğini söyledin. Okulda İngilizce yürütülen programlarda geçerli bir yeterlik belgen yoksa önce İngilizce Hazırlık Okulu yeterlik sınavı gerekir (okulun 2026 genel tanıtım broşürü). Bazı bölümlerin hem Türkçe hem İngilizce programı var; başvurmadan önce istediğin bölümün hangi dilde okutulduğunu okuldan doğrula. Bu cevap bölümlerin puanını değiştirmedi.</div>'
    : "";

const BOLUM_NOTLARI = [
  [
    ["Radyo", "Sinema"],
    "İletişim Fakültesi broşürü (2023): müfredatta Görüntü Yönetmenliği, Senaryo Yazımı, Televizyon Stüdyosu, Belgesel Yapımı ve Kurgu dersleri var; bitirme projesi kısa film veya belgesel; 30 günlük zorunlu staj; okulun TV ve radyosuyla uygulama imkânı; kamera, kurgu ve ışık ekipmanları bölümden kullanılır.",
  ],
  [
    ["Yeni Medya"],
    "İletişim Fakültesi broşürü (2023): basılı, video, dijital ve veri gazeteciliği ile halkla ilişkileri birlikte öğretmeyi hedefler; Haber Portalı, Basın Fotoğrafçılığı, Video Haberciliği, İnternet Gazeteciliği dersleri; zorunlu staj; öğrenci gazetesi Gündem, okul radyosu ve TV’si; mezunlar medya kuruluşlarında ve sosyal medya planlayıcısı olarak çalışıyor.",
  ],
  [
    ["Halkla"],
    "İletişim Fakültesi broşürü (2023): Halkla İlişkiler ve Reklamcılık Proje Merkezi ve Genesis IMC ajansıyla kampanya uygulaması; 5. dönemde halkla ilişkiler veya reklamcılık alan seçmelisi; Türkçe ve İngilizce programı var; Kampanya Tasarımı, Medya Planlaması, Sunum Becerileri dersleri; mezunlar şirket PR/reklam birimlerinde, ajanslarda, STK, kamu ve medya tanıtım birimlerinde çalışabilir.",
  ],
  [
    ["Görsel İletişim"],
    "İletişim Fakültesi broşürü (2023): üç alt dal (grafik animasyon, web tasarımı, grafik tasarım); Mac laboratuvarları, fotoğraf ve ses stüdyoları, okul TV’si; iki yaz stajı; portfolyo ve mezuniyet projesi; başarılı öğrenciler tezsiz yüksek lisansa devam edebilir.",
  ],
  [
    ["Dijital Oyun"],
    "İletişim Fakültesi broşürü (2023): 2D/3D animasyon, 3D modelleme, Oyun Programlama I-II, hareket yakalama (MOCAP) ve yeşil ekran stüdyoları, oyun motorları dersi, mezuniyet projesi; oyun jam etkinlikleri düzenleniyor.",
  ],
  [
    ["Mimarlık"],
    "Mimarlık Fakültesi broşürü: Mimarlık lisans programı MİAK ve NAAB akreditasyonlu; İç Mimarlık Türkçe ve İngilizce programları AQAS akreditasyonlu.",
  ],
  [["Turizm", "Gastronomi"], "2026 genel tanıtım broşürü: Shanghai Ranking’de Ağırlama ve Turizm Yönetimi alanında KKTC ve Türkiye’de 1. sırada."],
];

const bolumNotu = (n) =>
  BOLUM_NOTLARI.filter(([k]) => k.some((w) => n.includes(w)))
    .map(([, t]) => t)
    .join(" ");

const accTxt = (n) => {
  const p = PROGRAMLAR.find((x) => x.n == n),
    a = p ? bolumAkreditasyonlari(p) : [];
  return a.length ? " Akreditasyon (okulun logo listesi): " + a.join(", ") + "." : "";
};

const kaynakMetni = (n) => bolumNotu(n) + accTxt(n);

// Yerleştirme tablosu (PUAN) ve indirim kodları (INF_RAW) src/veri/veri.js'tedir; veri/*.csv dosyalarından üretilir (bkz. veri/OKU-BENI.md).
// Başarı sırası barajları: [program testi, en büyük başarı sırası, alan adı, gereken puan türü ("" = ilgili puan türü]
// --- Akreditasyon, indirim ve bölüm bilgisi ---
const AKREDITASYONLAR = Object.fromEntries(
  `ABET|Accreditation Board for Engineering and Technology
AQAS|Agency for Quality Assurance through Accreditation of Study Programs
CIDA|Council for Interior Design Accreditation
EPDAD|Öğretmenlik Eğitim Programları Değerlendirme ve Akreditasyon Derneği
EAQUALS|Evaluation and Accreditation of Quality Language Services
ACPE|Accreditation Council for Pharmacy Education
NAAB|National Architectural Accrediting Board
ASIIN|Accreditation Agency for Degree Programmes in Engineering, Informatics, Natural Sciences and Mathematics
Euro-Inf|Euro-Inf Bachelor Quality Label (EQANIE)
FIBAA|Foundation for International Business Administration Accreditation
PCN|Pharmacists Council of Nigeria
AHPGS|Accreditation Agency in Health and Social Sciences
MİAK|Mimarlık Eğitimi Akreditasyon Kurulu
SABAK|Sağlık Bilimleri Eğitim Programları Değerlendirme ve Akreditasyon Derneği
TEDQUAL|Teaching Education Quality in Tourism (UNWTO.TedQual)
TEPDAD|Tıp Eğitimi Programları Değerlendirme ve Akreditasyon Derneği
TPD|Türk Psikologlar Derneği
DEDAK|Dil Eğitimi Değerlendirme ve Akreditasyon Kurulu`
    .split("\n")
    .map((l) => l.split("|"))
);

// Program adı (regex) -> akreditasyonlar. Eşleştirme logoların tam adlarına göre alan bazında yapıldı.
const AKREDITASYON_KURALLARI = [
  [/Mühendisliği/, "ABET ASIIN"],
  [/^(Bilgisayar|Yazılım|Yapay Zeka|Bilişim Sistemleri) Mühendisliği/, "Euro-Inf"],
  [/^(Bilişim Sistemleri ve Teknolojileri|Bilgi Güvenliği)/, "ASIIN Euro-Inf"],
  [/^(Fizik|Kimya|Matematik ve|İstatistik ve|Aktüerya|Moleküler)/, "ASIIN"],
  [/^Mimarlık$/, "MİAK NAAB"],
  [/^İç Mimarlık/, "AQAS CIDA"],
  [/Öğretmenliği/, "EPDAD"],
  [/^İngilizce (Öğretmenliği|Mütercim)/, "DEDAK EAQUALS"],
  [/^Eczacılık/, "ACPE PCN"],
  [/^Tıp$/, "TEPDAD"],
  [/^(Hemşirelik|Fizyoterapi ve|Beslenme|Sağlık Yönetimi|Ebelik|Paramedik|Egzersiz)/, "SABAK AHPGS"],
  [/^Psikoloji$/, "TPD"],
  [/^(İşletme$|İktisat|Finans|Bankacılık|Muhasebe ve Finans|Pazarlama|İnsan Kaynakları|Uluslararası (Finans|Ticaret)|Yönetim Bilişim)/, "FIBAA"],
  [/^(Turizm|Gastronomi|Rekreasyon|Sivil Havacılık|Aşçılık|Pastacılık)/, "TEDQUAL"],
];

const bolumAkreditasyonlari = (q) => [...new Set(AKREDITASYON_KURALLARI.filter(([r]) => r.test(q.n)).flatMap(([, a]) => a.split(" ")))];

// Ad|L/O|puan türü (Y=özel yetenek)|ücretli indirim kodu: a=ilk 3 tercihe %75, 4-5. tercihe %50; b=ilk 3 tercihe %25; c=%75; n=ücretli kontenjan yok. "+" = %50 indirimli kontenjanda ilk 3 tercihe ek %25
const INDIRIM_BILGISI = {};

INF_RAW.split("\n").forEach((l) => {
  const [n, lv, t, c] = l.split("|");
  INDIRIM_BILGISI[n + lv] = { n, l: lv, t, c };
});

const PUAN_TURU_ADLARI = { SAY: "Sayısal", EA: "Eşit Ağırlık", SÖZ: "Sözel", DİL: "Dil", TYT: "TYT", Y: "Özel yetenek" };

const INDIRIM_METINLERI = {
  a: "Ücretli kontenjan: ilk 3 tercihe %75, 4. ve 5. tercihe %50 indirim.",
  b: "Ücretli kontenjan: ilk 3 tercihe %25 indirim.",
  c: "Ücretli kontenjan: %75 indirim.",
  d: "Ücretli kontenjan: ilk 3 tercihe %50 indirim.",
  e: "Ücretli kontenjan: İngilizce programda ilk 3 tercihe %75, 4. ve 5. tercihe %50; Türkçe programda ilk 3 tercihe %50 indirim.",
  n: "Tabloda bu program için ücretli kontenjan görünmüyor.",
};

const sureYil = (q) => (q.l == "O" ? 2 : q.n == "Tıp" ? 6 : /^(Diş Hekimliği|Eczacılık)$/.test(q.n) ? 5 : 4);

const acTags = (q) =>
  bolumAkreditasyonlari(q)
    .map((x) => `<span class="tag ok" title="${htmlKacis(AKREDITASYONLAR[x])}">${htmlKacis(x)}</span>`)
    .join("");

// Bölüm kartı: okulun yerleştirme tablosundaki taban puan ve başarı sırası. Okul "ücretli" ile "%50 indirimli" kontenjanı tek sütunda verdiği için ikisi birlikte gösterilir.
const puanBicim = (x) => x.toFixed(2).replace(".", ","),
  sayiBicim = (x) => x.toLocaleString("tr-TR");

const tabanSatirlari = (e) => {
  if (!e || !e.v.length)
    return `<div style="margin-top:8px"><small>Bu program okulun yerleştirme tablosunda yer almıyor, yeni açılmış olabilir. Güncel bilgi için okula danış.</small></div>`;
  const satir = (et, p, s) =>
    `<div><span>${et}</span> ${isNaN(p) ? "–" : `<span>taban puan</span> ${puanBicim(p)}` + (isNaN(s) ? "" : ` · <span>başarı sırası</span> ${sayiBicim(s)}`)}</div>`;
  const bloklar = e.v.map((v) => {
    const uc =
      v.u < 1e9
        ? satir("%50 indirimli veya ücretli:", v.u, v.su >= 0 ? v.su : NaN)
        : "<div><span>%50 indirimli veya ücretli:</span> <span>okul tablosunda değer yok</span></div>";
    return `${e.v.length > 1 && v.d ? `<div style="margin-top:6px"><b>${htmlKacis(v.d)}</b></div>` : ""}${satir("Burslu:", v.b, v.sb)}${uc}`;
  });
  return `<div style="margin-top:8px"><b>Taban puan ve başarı sırası</b></div>${bloklar.join("")}<small><span>Okul %50 indirimli ve ücretli kontenjanı tek sütunda yayınlıyor.</span></small>`;
};

// Okulun kendi program sayfasına bağlantı (yeni sekmede açılır). Adres her zaman dau-sayfalari.js'ten gelir, kullanıcı girdisinden değil.
const sayfaBaglantilari = (q) => {
  const s = dauSayfalari(q);
  if (!s.length) return "";
  const baglanti = (x) =>
    `<a href="${htmlKacis(x.adres)}" target="_blank" rel="noopener noreferrer">${htmlKacis(x.d ? x.d + " programı" : "Program sayfasını aç")}</a>`;
  return `<div style="margin-top:8px"><b>DAÜ'nün resmi program sayfası</b></div><div>${s.map(baglanti).join(" · ")}</div>`;
};

const infoBox = (q) => {
  const r = INDIRIM_BILGISI[q.n + q.l],
    a = bolumAkreditasyonlari(q),
    sayfa = sayfaBaglantilari(q);
  if (!r && !a.length && !sayfa) return "";
  return `<div class="is" style="margin-top:10px">${r ? `<b>İndirim ve burs</b><div>${INDIRIM_METINLERI[r.c[0]]}${r.c[1] ? " %50 indirimli kontenjana ilk 3 tercihle yerleşirsen %25 ek indirimle toplam %75, sonraki tercihlerde %50 olur." : ""}</div><small>${sureYil(q)} yıllık · ${PUAN_TURU_ADLARI[r.t]} puan türü</small>${kktcModu ? "" : tabanSatirlari(TABAN_PUANLARI[q.n + q.l])}` : ""}${a.length ? `<div style="margin-top:8px"><b>Akreditasyon</b></div><div>${a.map((x) => htmlKacis(x) + " (" + htmlKacis(AKREDITASYONLAR[x]) + ")").join(" · ")}</div>` : ""}${sayfa}<div class="mu"><small>Bilgiler okulun yayınladığı tablo ve akreditasyon listesinden aktarıldı; akreditasyonlar alana göre eşleştirildi. Kesin bilgi için okula danış.</small></div></div>`;
};

const bolumBilgiSecimi = byId("ib");

Object.values(INDIRIM_BILGISI)
  .sort((a, b) => a.n.localeCompare(b.n, "tr"))
  .forEach((q) => {
    const o = document.createElement("option");
    o.value = q.n + q.l;
    o.textContent = bolumAdi(q);
    bolumBilgiSecimi.appendChild(o);
  });

bolumBilgiSecimi.onchange = () => {
  const q = INDIRIM_BILGISI[bolumBilgiSecimi.value];
  byId("ibo").innerHTML = q
    ? `<h2 style="margin-top:12px">${htmlKacis(bolumAdi(q))}</h2>` +
      bkHtml(q) +
      infoBox(q) +
      (bolumNotu(q.n) ? `<p class="mu"><small>${htmlKacis(bolumNotu(q.n))}</small></p>` : "")
    : "";
};

byId("aca").innerHTML = Object.entries(AKREDITASYONLAR)
  .map(([k, v]) => `<div><b>${htmlKacis(k)}</b>: ${htmlKacis(v)}</div>`)
  .join("");

export { acTags, bolumBilgiSecimi, INDIRIM_BILGISI, infoBox, ingilizceNotu, kaynakMetni, OKUL_GENEL, sureYil };
