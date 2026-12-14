import { INCE_AYRIM_SORULARI, pickFine } from "./yetenek.js";
import { liveEv } from "./soru-akisi.js";
import { byId, htmlKacis } from "../temel/temel.js";
import { oturumDurumu, setMsg } from "../temel/durum.js";
import { finish } from "../sonuc/sonuc.js";

// Ortam soruları: kardeş bölümleri yetenekle değil, çalışılacak ortamla ayırır. Kısa listede aynı aileden en az 3 bölüm varsa sorulur.
// [id, soru, aile bölümleri, [[seçenek, öne çıkan bölümler]]]
const BAGLAM_SORULARI = [
  [
    "saglik",
    "Sağlıkta hangi ortamda çalışmak seni daha çok çeker?",
    [
      "Tıp",
      "Diş Hekimliği",
      "Hemşirelik",
      "Ebelik",
      "Diyaliz",
      "Paramedik",
      "İlk ve Acil Yardım",
      "Anestezi",
      "Ameliyathane Hizmetleri",
      "Fizyoterapi ve Rehabilitasyon",
      "Fizyoterapi",
      "Ortopedik Protez ve Ortez",
      "Egzersiz ve Spor Bilimleri",
      "Ağız ve Diş Sağlığı",
      "Radyoterapi",
      "Tıbbi Görüntüleme Teknikleri",
      "Tıbbi Dökümantasyon ve Sekreterlik",
      "Sağlık Yönetimi",
    ],
    [
      ["Doğum, anne ve yeni doğan bebekle", ["Ebelik"]],
      ["Hastane servisinde hastalara bakım vermek", ["Hemşirelik"]],
      ["Böbrek hastalarının makineyle uzun süreli tedavisinde", ["Diyaliz"]],
      ["Ambulansta, kaza veya acil durum yerinde", ["Paramedik", "İlk ve Acil Yardım"]],
      ["Ameliyat odasında hekime yardım etmek", ["Ameliyathane Hizmetleri", "Anestezi"]],
      [
        "Hareket ve egzersizle iyileşmeye destek olmak",
        ["Fizyoterapi ve Rehabilitasyon", "Fizyoterapi", "Egzersiz ve Spor Bilimleri", "Ortopedik Protez ve Ortez"],
      ],
      ["Röntgen, tomografi, ışın tedavisi gibi cihazlarla", ["Tıbbi Görüntüleme Teknikleri", "Radyoterapi"]],
      ["Diş ve ağız sağlığıyla ilgilenmek", ["Ağız ve Diş Sağlığı", "Diş Hekimliği"]],
      ["Hekim olup hastalığı bulmak ve tedavi etmek", ["Tıp"]],
      ["Hastane kayıtlarını ve işleyişini düzenlemek", ["Tıbbi Dökümantasyon ve Sekreterlik", "Sağlık Yönetimi"]],
    ],
  ],
  [
    "bilisim",
    "Bilgisayarla ilgili hangi iş seni daha çok çeker?",
    [
      "Bilgisayar Mühendisliği",
      "Yazılım Mühendisliği",
      "Yapay Zeka Mühendisliği",
      "Bilişim Sistemleri Mühendisliği",
      "Bilişim Sistemleri ve Teknolojileri",
      "Bilgi Güvenliği Teknolojisi",
      "Bilişim Güvenliği Teknolojisi",
      "Yönetim Bilişim Sistemleri",
      "Bilgisayar Programcılığı",
      "Bilgisayar Teknolojileri ve Programlama",
      "Kurumsal Bilişim Uzmanlığı",
      "Yapay Zeka Operatörlüğü",
      "Dijital Oyun Tasarımı",
      "Bilgisayar ve Öğretim Teknolojileri Öğretmenliği",
      "Matematik ve Bilgisayar Bilimleri",
      "İstatistik ve Bilgisayar Bilimleri",
    ],
    [
      [
        "Uygulama, site veya oyunun kodunu yazıp sıfırdan yapmak",
        ["Yazılım Mühendisliği", "Bilgisayar Mühendisliği", "Bilgisayar Programcılığı", "Bilgisayar Teknolojileri ve Programlama"],
      ],
      [
        "Verilerden öğrenen, tahmin yapan sistemler kurmak (yapay zekâ)",
        ["Yapay Zeka Mühendisliği", "İstatistik ve Bilgisayar Bilimleri", "Matematik ve Bilgisayar Bilimleri"],
      ],
      ["Hazır yapay zekâ araçlarını kullanıp işe yarar sonuç aldırmak", ["Yapay Zeka Operatörlüğü"]],
      ["Sistemleri ve ağları saldırılara karşı korumak", ["Bilgi Güvenliği Teknolojisi", "Bilişim Güvenliği Teknolojisi"]],
      ["Bir kurumun bilgisayar sistemlerini kurup çalışır tutmak", ["Kurumsal Bilişim Uzmanlığı", "Bilişim Sistemleri ve Teknolojileri"]],
      ["İşletmenin ihtiyacını anlayıp teknolojiyi ona uyarlamak", ["Yönetim Bilişim Sistemleri", "Bilişim Sistemleri Mühendisliği"]],
      ["Oyun veya görsel bir dünya tasarlamak", ["Dijital Oyun Tasarımı"]],
      ["Bilgisayarla çocuklara ve öğrencilere bir şey öğretmek", ["Bilgisayar ve Öğretim Teknolojileri Öğretmenliği"]],
    ],
  ],
  [
    "dil",
    "Dil ve edebiyatla ilgili hangi iş seni daha çok çeker?",
    ["Türk Dili ve Edebiyatı", "İngilizce Mütercim-Tercümanlık", "İngilizce Öğretmenliği", "Türkçe Öğretmenliği", "Sosyal Bilgiler Öğretmenliği"],
    [
      ["Edebiyat eserlerini incelemek, yazı yazmak, dili araştırmak", ["Türk Dili ve Edebiyatı"]],
      ["Bir yabancı dilden diğerine çeviri yapmak", ["İngilizce Mütercim-Tercümanlık"]],
      ["Okulda yabancı dil öğretmek", ["İngilizce Öğretmenliği"]],
      ["Okulda Türkçe ve yazı yazmayı öğretmek", ["Türkçe Öğretmenliği"]],
      ["Tarih, coğrafya ve toplumu öğretmek", ["Sosyal Bilgiler Öğretmenliği"]],
    ],
  ],
  [
    "hukuk",
    "Devlet, hukuk ve toplumla ilgili hangi iş seni daha çok çeker?",
    ["Hukuk", "Siyaset Bilimi", "Uluslararası İlişkiler", "Kamu Yönetimi"],
    [
      ["Mahkemede insanları savunmak, kanunları yorumlamak", ["Hukuk"]],
      ["Siyasetin ve yönetimlerin nasıl işlediğini incelemek", ["Siyaset Bilimi"]],
      ["Ülkeler arası ilişkilerde ve diplomaside çalışmak", ["Uluslararası İlişkiler"]],
      ["Devlet kurumlarının günlük işlerini yürütmek", ["Kamu Yönetimi"]],
    ],
    3,
  ],
  [
    "isletme",
    "İş dünyasında hangi iş seni daha çok çeker?",
    [
      "İşletme",
      "İşletme Mühendisliği",
      "Pazarlama",
      "İnsan Kaynakları Yönetimi",
      "Uluslararası Ticaret ve İşletmecilik",
      "Finans, Bankacılık ve Sigortacılık",
      "Muhasebe ve Finans Yönetimi",
      "Muhasebe ve Vergi Uygulamaları",
      "İktisat",
      "Aktüerya Bilimleri",
      "Endüstri Mühendisliği",
    ],
    [
      ["Bir ürünü veya markayı müşteriye tanıtıp satmak", ["Pazarlama"]],
      ["Çalışanları işe almak, işyeri düzenini kurmak", ["İnsan Kaynakları Yönetimi"]],
      ["Başka ülkelerle mal alıp satmak", ["Uluslararası Ticaret ve İşletmecilik"]],
      ["Para, yatırım ve bankacılıkla ilgilenmek", ["Finans, Bankacılık ve Sigortacılık"]],
      ["Şirketin gelir-gider kayıtlarını ve vergisini tutmak", ["Muhasebe ve Finans Yönetimi", "Muhasebe ve Vergi Uygulamaları"]],
      ["Ekonominin nasıl işlediğini, fiyatların nedenini anlamak", ["İktisat"]],
      ["Risk ve ihtimalleri hesaplayıp sigorta planlamak", ["Aktüerya Bilimleri"]],
      ["Üretimi daha verimli ve ucuz hâle getirmek", ["Endüstri Mühendisliği", "İşletme Mühendisliği"]],
      ["Bir şirketi baştan sona yönetmek", ["İşletme"]],
    ],
    3,
  ],
  [
    "tasarim",
    "Tasarım dendiğinde hangisi seni daha çok heyecanlandırır?",
    ["Mimarlık", "İç Mimarlık", "Görsel İletişim Tasarımı", "Dijital Oyun Tasarımı"],
    [
      ["Bina, yapı ve şehir tasarlamak", ["Mimarlık"]],
      ["Odanın içini, mobilya ve dekoru tasarlamak", ["İç Mimarlık"]],
      ["Logo, afiş ve görsel kimlik tasarlamak", ["Görsel İletişim Tasarımı"]],
      ["Oyun dünyası ve karakter tasarlamak", ["Dijital Oyun Tasarımı"]],
    ],
    2,
  ],
  [
    "muhendislik",
    "Mühendislikte hangi iş seni daha çok çeker?",
    [
      "İnşaat Mühendisliği",
      "Makine Mühendisliği",
      "Mekatronik Mühendisliği",
      "Elektrik ve Elektronik Mühendisliği",
      "Elektronik ve Haberleşme Mühendisliği",
      "Elektrik ve Yenilenebilir Enerji Mühendisliği",
      "Enerji Sistemleri Mühendisliği",
      "Endüstri Mühendisliği",
      "İşletme Mühendisliği",
      "Biyomedikal Mühendisliği",
      "İnşaat Teknolojisi",
      "Harita ve Kadastro",
      "Elektrik ve Elektronik Teknolojisi",
      "Biyomedikal Cihaz Teknolojisi",
    ],
    [
      ["Bina, köprü ve yol gibi yapıların yapımını yönetmek", ["İnşaat Mühendisliği", "İnşaat Teknolojisi"]],
      ["Arazide ölçüm yapıp harita ve plan çıkarmak", ["Harita ve Kadastro"]],
      ["Motor, makine ve mekanik parçaları tasarlamak", ["Makine Mühendisliği"]],
      ["Robot ve otomasyon kurmak (mekanik ile elektronik birlikte)", ["Mekatronik Mühendisliği"]],
      ["Elektrik devreleri, panolar ve şebeke ile uğraşmak", ["Elektrik ve Elektronik Mühendisliği", "Elektrik ve Elektronik Teknolojisi"]],
      ["Telefon, internet ve kablosuz haberleşme sistemleri", ["Elektronik ve Haberleşme Mühendisliği"]],
      ["Güneş ve rüzgâr gibi yenilenebilir elektrik tesisleri", ["Elektrik ve Yenilenebilir Enerji Mühendisliği"]],
      ["Santral, ısıtma-soğutma ve enerji sistemlerini kurmak", ["Enerji Sistemleri Mühendisliği"]],
      ["Fabrika ve iş süreçlerini daha verimli hale getirmek", ["Endüstri Mühendisliği", "İşletme Mühendisliği"]],
      ["Tıbbi cihaz tasarlamak veya bakımını yapmak", ["Biyomedikal Mühendisliği", "Biyomedikal Cihaz Teknolojisi"]],
    ],
  ],
  [
    "egitim",
    "Öğretmenlikte hangi iş seni daha çok çeker?",
    [
      "Okul Öncesi Öğretmenliği",
      "Sınıf Öğretmenliği",
      "Özel Eğitim Öğretmenliği",
      "Türkçe Öğretmenliği",
      "İlköğretim Matematik Öğretmenliği",
      "İngilizce Öğretmenliği",
      "Müzik Öğretmenliği",
      "Bilgisayar ve Öğretim Teknolojileri Öğretmenliği",
      "Sosyal Bilgiler Öğretmenliği",
    ],
    [
      ["3-6 yaş çocuklarla oyun ve etkinlik yapmak", ["Okul Öncesi Öğretmenliği"]],
      ["İlkokulda bir sınıfa bütün temel dersleri öğretmek", ["Sınıf Öğretmenliği"]],
      ["Özel gereksinimli çocuklarla birebir çalışmak", ["Özel Eğitim Öğretmenliği"]],
      ["Türkçeyi, okumayı ve yazmayı sevdirmek", ["Türkçe Öğretmenliği"]],
      ["Matematiği anlaşılır hale getirip sevdirmek", ["İlköğretim Matematik Öğretmenliği"]],
      ["Öğrencilere yabancı dil öğretmek", ["İngilizce Öğretmenliği"]],
      ["Müzik öğretmek, koro veya çalgı çalıştırmak", ["Müzik Öğretmenliği"]],
      ["Bilgisayar ve teknolojiyi derslere katmak", ["Bilgisayar ve Öğretim Teknolojileri Öğretmenliği"]],
      ["Tarih, coğrafya ve toplumu öğretmek", ["Sosyal Bilgiler Öğretmenliği"]],
    ],
  ],
  [
    "turizm",
    "Yemek ve turizmde hangi iş seni daha çok çeker?",
    [
      "Gastronomi ve Mutfak Sanatları",
      "Aşçılık",
      "Pastacılık ve Ekmekçilik",
      "Sivil Havacılık Kabin Hizmetleri",
      "Turizm ve Otel İşletmeciliği",
      "Turizm İşletmeciliği",
      "Rekreasyon",
    ],
    [
      ["Mutfakta yoğun tempoda yemek pişirmek", ["Aşçılık"]],
      ["Yeni tarifler ve mutfak kültürü üzerine çalışmak", ["Gastronomi ve Mutfak Sanatları"]],
      ["Pasta, tatlı ve ekmek yapmak", ["Pastacılık ve Ekmekçilik"]],
      ["Uçakta yolcuları karşılayıp güvenliğini sağlamak", ["Sivil Havacılık Kabin Hizmetleri"]],
      ["Otelde misafir ağırlamak, resepsiyon ve konaklama işleri", ["Turizm ve Otel İşletmeciliği"]],
      ["Turizm işletmesini yönetmek, tur ve seyahat planlamak", ["Turizm İşletmeciliği"]],
      ["Eğlence, spor ve açık hava etkinlikleri düzenlemek", ["Rekreasyon"]],
    ],
  ],
  [
    "fen",
    "Bilim ve matematikte hangi iş seni daha çok çeker?",
    ["Fizik", "Kimya", "Moleküler Biyoloji ve Genetik", "Matematik ve Bilgisayar Bilimleri", "İstatistik ve Bilgisayar Bilimleri", "Aktüerya Bilimleri"],
    [
      ["Evrenin ve maddenin işleyişini fizik yasalarıyla çözmek", ["Fizik"]],
      ["Madde ve tepkimeleri laboratuvarda incelemek", ["Kimya"]],
      ["Canlıların hücre ve gen yapısını araştırmak", ["Moleküler Biyoloji ve Genetik"]],
      ["Soyut matematikle problem ve ispat üzerinde çalışmak", ["Matematik ve Bilgisayar Bilimleri"]],
      ["Veriden istatistikle sonuç çıkarıp tahmin yapmak", ["İstatistik ve Bilgisayar Bilimleri"]],
      ["Sigorta ve risk hesapları yapmak", ["Aktüerya Bilimleri"]],
    ],
  ],
  [
    "psiko",
    "İnsanlara nasıl yardım etmek istersin?",
    ["Psikoloji", "Rehberlik ve Psikolojik Danışmanlık", "Özel Eğitim Öğretmenliği", "Okul Öncesi Öğretmenliği"],
    [
      ["İnsan davranışını ve zihni araştırıp anlamak", ["Psikoloji"]],
      ["Okulda öğrencilere rehberlik ve danışmanlık yapmak", ["Rehberlik ve Psikolojik Danışmanlık"]],
      ["Özel gereksinimli çocuklarla eğitim çalışması yapmak", ["Özel Eğitim Öğretmenliği"]],
      ["Küçük çocukların gelişimini oyunla desteklemek", ["Okul Öncesi Öğretmenliği"]],
    ],
    2,
  ],
];

const CQCORE = { saglik: 2, bilisim: 5, dil: 4, hukuk: 4, isletme: 6, tasarim: 1, muhendislik: 0, egitim: 2, turizm: 3, fen: 7, psiko: 2 };

function pickCtx(cands, lo2 = new Set()) {
  const done = new Set(oturumDurumu.ctxDone || []),
    names = cands.map((p) => p.n);
  return BAGLAM_SORULARI.map((q, i) => [q, i])
    .filter(
      ([q, i]) =>
        !done.has(q[0]) && !lo2.has(CQCORE[q[0]]) && names[0] != null && q[2].includes(names[0]) && names.filter((n) => q[2].includes(n)).length >= (q[4] || 3)
    )
    .map(([, i]) => i)
    .slice(0, 1); // lider tek aileden olduğu için tek ortam sorusu
}

// Cevaplanan ortam sorusuna göre: seçilen ortamın bölümleri öne, ailenin diğerleri biraz geri
function ctxAdj(p) {
  let a = 0;
  Object.entries(oturumDurumu.ctx || {}).forEach(([id, o]) => {
    const q = BAGLAM_SORULARI.find((x) => x[0] == id);
    if (!q || o < 0 || !q[2].includes(p.n)) return;
    a += q[3][o][1].includes(p.n) ? 8 : -4;
  });
  return a;
}

function fineGate(cands, focus = []) {
  if (oturumDurumu.fineDone) return false;
  oturumDurumu.fineDone = 1;
  const cx = pickCtx(cands, liveEv().lo2),
    qs = pickFine(cands, 4, focus);
  if (!qs.length && !cx.length) return false;
  if (byId("fg")) byId("fg").remove();
  const rd = (n, i, t) => '<label class="rd"><input type="radio" name="' + n + '" value="' + i + '">' + htmlKacis(t) + "</label>";
  byId("qa").insertAdjacentHTML(
    "beforeend",
    '<div class="card" id="fg"><h2>Son birkaç ince soru</h2><p class="mu">Sana yakın çıkan bölümleri birbirinden ayırmak için ' +
      (qs.length + cx.length) +
      " kısa soru soruyoruz. İstediğini boş bırakabilirsin; seçtiğine tekrar dokunursan seçim kalkar.</p>" +
      cx
        .map(
          (ci) =>
            '<div class="qb" style="margin-bottom:12px"><p style="font-weight:600;margin:0 0 8px">' +
            htmlKacis(BAGLAM_SORULARI[ci][1]) +
            '</p><div class="opts" style="grid-template-columns:1fr">' +
            BAGLAM_SORULARI[ci][3].map(([t], o) => rd("cq" + ci, o, t)).join("") +
            rd("cq" + ci, -1, BAGLAM_SORULARI[ci][0] == "hukuk" ? "Hepsi" : "Emin değilim, hepsi olabilir") +
            "</div></div>"
        )
        .join("") +
      qs
        .map(
          (qi) =>
            '<div class="qb" style="margin-bottom:12px"><p style="font-weight:600;margin:0 0 8px">' +
            htmlKacis(INCE_AYRIM_SORULARI[qi][0]) +
            '</p><div class="opts" style="grid-template-columns:1fr">' +
            INCE_AYRIM_SORULARI[qi][1].map(([t], o) => rd("fq" + qi, o, t)).join("") +
            "</div></div>"
        )
        .join("") +
      '<button id="fgb" type="button">Devam</button></div>'
  );
  // Seçili şıkka ikinci kez dokununca seçim kalksın
  byId("fg").addEventListener("click", (ev) => {
    const r = ev.target;
    if (!r || r.tagName != "INPUT" || r.type != "radio") return;
    if (r._was) {
      r.checked = false;
      r._was = false;
    } else {
      document.querySelectorAll("#fg input[name=" + r.name + "]").forEach((x) => (x._was = false));
      r._was = true;
    }
  });
  byId("fgb").onclick = () => {
    oturumDurumu.sk = oturumDurumu.sk || {};
    oturumDurumu.fqDone = [...(oturumDurumu.fqDone || []), ...qs];
    oturumDurumu.ctx = oturumDurumu.ctx || {};
    oturumDurumu.ctxDone = oturumDurumu.ctxDone || [];
    cx.forEach((ci) => {
      const c = document.querySelector("input[name=cq" + ci + "]:checked");
      oturumDurumu.ctx[BAGLAM_SORULARI[ci][0]] = c ? +c.value : -1; // boş bırakılan = "hepsi"
      oturumDurumu.ctxDone.push(BAGLAM_SORULARI[ci][0]);
    });
    qs.forEach((qi) => {
      const c = document.querySelector("input[name=fq" + qi + "]:checked");
      if (!c) return; // boş bırakılan soru puana girmez
      oturumDurumu.skF = oturumDurumu.skF || {};
      Object.entries(INCE_AYRIM_SORULARI[qi][1][+c.value][1]).forEach(
        ([s, w]) => ((oturumDurumu.sk[s] = (oturumDurumu.sk[s] || 0) + w), (oturumDurumu.skF[s] = (oturumDurumu.skF[s] || 0) + w))
      );
    });
    setMsg("");
    byId("fg").remove();
    byId("out").scrollIntoView({ behavior: "smooth" });
    finish();
  };
  byId("fg").scrollIntoView({ behavior: "smooth" });
  return true;
}

export { BAGLAM_SORULARI, ctxAdj, fineGate, pickCtx };
