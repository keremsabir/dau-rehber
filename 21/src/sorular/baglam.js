import { INCE_AYRIM_SORULARI } from "./yetenek.js";
import { byId, htmlKacis } from "../temel/temel.js";
import { oturumDurumu, setMsg } from "../temel/durum.js";
import { finish } from "../sonuc/sonuc.js";

// Ortam soruları: kardeş bölümleri yetenekle değil, çalışılacak ortamla ayırır. [id, soru, seçenek metinleri]
// Hangi bölümlerin hangi seçeneğe bağlı olduğu ve sorunun ne zaman sorulacağı sunucudadır.
const BAGLAM_SORULARI = [
  [
    "saglik",
    "Sağlıkta hangi ortamda çalışmak seni daha çok çeker?",
    [
      "Doğum, anne ve yeni doğan bebekle",
      "Hastane servisinde hastalara bakım vermek",
      "Böbrek hastalarının makineyle uzun süreli tedavisinde",
      "Ambulansta, kaza veya acil durum yerinde",
      "Ameliyat odasında hekime yardım etmek",
      "Hareket ve egzersizle iyileşmeye destek olmak",
      "Röntgen, tomografi, ışın tedavisi gibi cihazlarla",
      "Diş ve ağız sağlığıyla ilgilenmek",
      "Hekim olup hastalığı bulmak ve tedavi etmek",
      "Hastane kayıtlarını ve işleyişini düzenlemek",
    ],
  ],
  [
    "bilisim",
    "Bilgisayarla ilgili hangi iş seni daha çok çeker?",
    [
      "Uygulama, site veya oyunun kodunu yazıp sıfırdan yapmak",
      "Verilerden öğrenen, tahmin yapan sistemler kurmak (yapay zekâ)",
      "Hazır yapay zekâ araçlarını kullanıp işe yarar sonuç aldırmak",
      "Sistemleri ve ağları saldırılara karşı korumak",
      "Bir kurumun bilgisayar sistemlerini kurup çalışır tutmak",
      "İşletmenin ihtiyacını anlayıp teknolojiyi ona uyarlamak",
      "Oyun veya görsel bir dünya tasarlamak",
      "Bilgisayarla çocuklara ve öğrencilere bir şey öğretmek",
    ],
  ],
  [
    "dil",
    "Dil ve edebiyatla ilgili hangi iş seni daha çok çeker?",
    [
      "Edebiyat eserlerini incelemek, yazı yazmak, dili araştırmak",
      "Bir yabancı dilden diğerine çeviri yapmak",
      "Okulda yabancı dil öğretmek",
      "Okulda Türkçe ve yazı yazmayı öğretmek",
      "Tarih, coğrafya ve toplumu öğretmek",
    ],
  ],
  [
    "hukuk",
    "Devlet, hukuk ve toplumla ilgili hangi iş seni daha çok çeker?",
    [
      "Mahkemede insanları savunmak, kanunları yorumlamak",
      "Siyasetin ve yönetimlerin nasıl işlediğini incelemek",
      "Ülkeler arası ilişkilerde ve diplomaside çalışmak",
      "Devlet kurumlarının günlük işlerini yürütmek",
    ],
  ],
  [
    "isletme",
    "İş dünyasında hangi iş seni daha çok çeker?",
    [
      "Bir ürünü veya markayı müşteriye tanıtıp satmak",
      "Çalışanları işe almak, işyeri düzenini kurmak",
      "Başka ülkelerle mal alıp satmak",
      "Para, yatırım ve bankacılıkla ilgilenmek",
      "Şirketin gelir-gider kayıtlarını ve vergisini tutmak",
      "Ekonominin nasıl işlediğini, fiyatların nedenini anlamak",
      "Risk ve ihtimalleri hesaplayıp sigorta planlamak",
      "Üretimi daha verimli ve ucuz hâle getirmek",
      "Bir şirketi baştan sona yönetmek",
    ],
  ],
  [
    "tasarim",
    "Tasarım dendiğinde hangisi seni daha çok heyecanlandırır?",
    [
      "Bina, yapı ve şehir tasarlamak",
      "Odanın içini, mobilya ve dekoru tasarlamak",
      "Logo, afiş ve görsel kimlik tasarlamak",
      "Oyun dünyası ve karakter tasarlamak",
    ],
  ],
  [
    "muhendislik",
    "Mühendislikte hangi iş seni daha çok çeker?",
    [
      "Bina, köprü ve yol gibi yapıların yapımını yönetmek",
      "Arazide ölçüm yapıp harita ve plan çıkarmak",
      "Motor, makine ve mekanik parçaları tasarlamak",
      "Robot ve otomasyon kurmak (mekanik ile elektronik birlikte)",
      "Elektrik devreleri, panolar ve şebeke ile uğraşmak",
      "Telefon, internet ve kablosuz haberleşme sistemleri",
      "Güneş ve rüzgâr gibi yenilenebilir elektrik tesisleri",
      "Santral, ısıtma-soğutma ve enerji sistemlerini kurmak",
      "Fabrika ve iş süreçlerini daha verimli hale getirmek",
      "Tıbbi cihaz tasarlamak veya bakımını yapmak",
    ],
  ],
  [
    "egitim",
    "Öğretmenlikte hangi iş seni daha çok çeker?",
    [
      "3-6 yaş çocuklarla oyun ve etkinlik yapmak",
      "İlkokulda bir sınıfa bütün temel dersleri öğretmek",
      "Özel gereksinimli çocuklarla birebir çalışmak",
      "Türkçeyi, okumayı ve yazmayı sevdirmek",
      "Matematiği anlaşılır hale getirip sevdirmek",
      "Öğrencilere yabancı dil öğretmek",
      "Müzik öğretmek, koro veya çalgı çalıştırmak",
      "Bilgisayar ve teknolojiyi derslere katmak",
      "Tarih, coğrafya ve toplumu öğretmek",
    ],
  ],
  [
    "turizm",
    "Yemek ve turizmde hangi iş seni daha çok çeker?",
    [
      "Mutfakta yoğun tempoda yemek pişirmek",
      "Yeni tarifler ve mutfak kültürü üzerine çalışmak",
      "Pasta, tatlı ve ekmek yapmak",
      "Uçakta yolcuları karşılayıp güvenliğini sağlamak",
      "Otelde misafir ağırlamak, resepsiyon ve konaklama işleri",
      "Turizm işletmesini yönetmek, tur ve seyahat planlamak",
      "Eğlence, spor ve açık hava etkinlikleri düzenlemek",
    ],
  ],
  [
    "fen",
    "Bilim ve matematikte hangi iş seni daha çok çeker?",
    [
      "Evrenin ve maddenin işleyişini fizik yasalarıyla çözmek",
      "Madde ve tepkimeleri laboratuvarda incelemek",
      "Canlıların hücre ve gen yapısını araştırmak",
      "Soyut matematikle problem ve ispat üzerinde çalışmak",
      "Veriden istatistikle sonuç çıkarıp tahmin yapmak",
      "Sigorta ve risk hesapları yapmak",
    ],
  ],
  [
    "psiko",
    "İnsanlara nasıl yardım etmek istersin?",
    [
      "İnsan davranışını ve zihni araştırıp anlamak",
      "Okulda öğrencilere rehberlik ve danışmanlık yapmak",
      "Özel gereksinimli çocuklarla eğitim çalışması yapmak",
      "Küçük çocukların gelişimini oyunla desteklemek",
    ],
  ],
];

// Sunucunun belirlediği ince soruları çizer: spec = { cx: [ortam sorusu no], qs: [ince soru no] }
function fineGate({ cx, qs }) {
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
            BAGLAM_SORULARI[ci][2].map((t, o) => rd("cq" + ci, o, t)).join("") +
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
            INCE_AYRIM_SORULARI[qi][1].map((t, o) => rd("fq" + qi, o, t)).join("") +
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
    oturumDurumu.fqDone = [...(oturumDurumu.fqDone || []), ...qs];
    oturumDurumu.ctx = oturumDurumu.ctx || {};
    oturumDurumu.ctxDone = oturumDurumu.ctxDone || [];
    cx.forEach((ci) => {
      const c = document.querySelector("input[name=cq" + ci + "]:checked");
      oturumDurumu.ctx[BAGLAM_SORULARI[ci][0]] = c ? +c.value : -1; // boş bırakılan = "hepsi"
      oturumDurumu.ctxDone.push(BAGLAM_SORULARI[ci][0]);
    });
    oturumDurumu.fqA = oturumDurumu.fqA || {};
    qs.forEach((qi) => {
      const c = document.querySelector("input[name=fq" + qi + "]:checked");
      if (c) oturumDurumu.fqA[qi] = +c.value; // boş bırakılan soru puana girmez
    });
    setMsg("");
    byId("fg").remove();
    byId("out").scrollIntoView({ behavior: "smooth" });
    finish();
  };
  byId("fg").scrollIntoView({ behavior: "smooth" });
  return true;
}

export { BAGLAM_SORULARI, fineGate };
