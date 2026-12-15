import { YETENEKLER } from "./yetenek.js";
import { byId, htmlKacis } from "../temel/temel.js";
import { oturumDurumu, setMsg } from "../temel/durum.js";
import { olayGonder } from "../sonuc/sonuc-kartlari.js";
import { finish } from "../sonuc/sonuc.js";

// ===== Senaryo soruları (çoktan seçmeli; yalnızca metinler) =====
// [senaryo, [seçenek metinleri]]. Seçeneklerin yetenek ağırlıkları ve hangi senaryonun ne zaman sorulacağı sunucudadır.
// Her senaryonun en az bir seçeneği "hiçbirine yakın değil" demektir ve puana girmez. Cevap seçmek zorunlu değildir.
const SENARYO_SORULARI = [
  [
    "Arkadaş grubunuzun okul pikniğini planlamak sana kaldı. Ne yaparsın?",
    [
      "Kim ne getirecek, bütçe ne, listeyi çıkarıp herkese iş dağıtırım",
      "Eğlenceli oyunlar ve sürprizler düşünürüm",
      "Mekânı gezip uygun yeri bulurum, gerisini diğerleri yapsın",
      "Katılıp ne dersem yaparım, planı başkası yapsın",
    ],
  ],
  [
    "Okulda bir arkadaşın kötü bir not aldı ve çok üzgün. Ne yaparsın?",
    [
      "Yanında oturur, dinler, moral veririm",
      "Birlikte çalışma planı çıkarır, ona konu anlatırım",
      "Notu hocayla konuşmasını önerir, haksızlık varsa savunurum",
      "Bir süre yalnız kalmak isteyebilir, ona karışmam",
    ],
  ],
  [
    "Evde bozuk bir cihaz buldun (radyo, fan, priz). Ne yaparsın?",
    [
      "Açıp içine bakar, neyin bozuk olduğunu anlamaya çalışırım",
      "İnternetten nasıl tamir edildiğini bulur, adım adım izlerim",
      "Ailemden birine veririm, tamirciye götürsün",
    ],
  ],
  [
    "Telefon uygulaman beklenmedik şekilde sürekli kapanıyor. Sen ne yaparsın?",
    ["Ne zaman kapandığını not eder, hatayı bulana kadar denerim", "Güncelleme veya ayar arar, olmazsa vazgeçerim", "Başka uygulamaya geçerim, uğraşmam"],
  ],
  [
    "Sınıfta bir konuyu anlatman istendi ama arkadaşların dinlemiyor. Ne yaparsın?",
    ["Örnekler ve espriyle dikkatlerini çekmeye çalışırım", "Sakince devam eder, ilgilenenlere anlatırım", "Gergin olurum, sunumdan kaçarım"],
  ],
  [
    "Bir yarışmada ekibin takıldı, süre azalıyor. Ne yaparsın?",
    [
      "Toparlar, görev paylaştırır, kararları ben alırım",
      "Sakin kalıp çözüm bulmaya odaklanırım",
      "Heyecandan kararsız kalırım, başkasının karar vermesini beklerim",
    ],
  ],
  [
    "Haftasonu iki saatini boş geçirebileceğin bir yer buldun. Hangisini seçersin?",
    ["Çizim, fotoğraf veya tasarım denemesi", "Müzik çalmak ya da şarkı söylemek", "Kısa bir video çekip kurgulamak", "Hiçbiri, dinlenirim"],
  ],
  [
    "Yeni taşındığın evin odasını düzenleyeceksin. Önce neye bakarsın?",
    ["Renkler, ışık, eşyaların uyumu", "Ölçüler, yerleşim planı, eşyanın sığıp sığmayacağı", "Rahat kullanım, hızlıca bitirmek"],
  ],
  [
    "Bir kitabın bin sayfalık hâlini okuman gerekiyor. Ne düşünürsün?",
    ["Merak ederim, yavaş yavaş okurum", "Özet çıkarıp önemli yerleri okurum", "Mümkünse okumam, bir özetle yetinirim"],
  ],
  [
    "Bir konuda arkadaşınla fikir ayrılığın var. Ne yaparsın?",
    ["Argümanlarımı sıralar, onu ikna etmeye çalışırım", "Dinler, ortak nokta bulmaya çalışırım", "Tartışmayı uzatmam, konuyu kapatırım"],
  ],
  [
    "Bir yazı ödevi aldın: konu serbest, 3 sayfa. Nasıl hissedersin?",
    ["İyi bir fırsat, anlatmayı severim", "Yazarım ama zorlanırım", "Yazı yazmayı hiç sevmem, kaçınırım"],
  ],
  ["İngilizce bir videoyu altyazısız izlemen gerekiyor. Sen…", ["Rahat anlar, takip ederim", "Anlarım ama yorulurum", "Altyazı olmadan zorlanırım"]],
  [
    "Bir deneyde sonuçlar her seferinde biraz farklı çıkıyor. Ne yaparsın?",
    ["Neden farklı çıktığını bulmak için tekrar tekrar denerim", "Ortalamasını alır, geçerim", "Sıkılırım, sonucu kabul ederim"],
  ],
  [
    "Elinde bir tablo var: bir mağazanın aylara göre satışları. Ne yaparsın?",
    ["Eğilimi bulur, neden arttı veya azaldı diye araştırırım", "Bakar ama çok ilgimi çekmez", "Başka biri baksın, ben bakmam"],
  ],
  [
    "Okul kantininin kasasında 5 lira fark çıktı. Sen…",
    ["Fişleri tek tek kontrol edip farkı bulana kadar bırakmam", "Bir kez bakarım, bulamazsam bırakırım", "Küçük fark, önemsemem"],
  ],
  [
    "Küçük kardeşin veya akrabanın çocuğu ağlıyor, anne baba yok. Ne yaparsın?",
    ["Oyun veya hikâyeyle oyalar, sakinleştiririm", "Yanında olurum ama ne yapacağımı bilmem", "Başka birinin gelmesini beklerim, çocuklarla zorlanırım"],
  ],
  [
    "Yanında biri yere yığıldı, çevredekiler paniklemiş. Ne yaparsın?",
    ["Sakin kalır, yardım çağırır, ilk yardımı denerim", "Yardım çağırırım ama uzak dururum", "Çok korkarım, olay yerinden uzaklaşmak isterim"],
  ],
  [
    "Hastane koridorunda kanlı bir yara gördün. Ne hissedersin?",
    ["Rahatım, yardım etmek isterim", "Rahatsız olurum ama dayanırım", "Çok rahatsız olurum, bakamam"],
  ],
  [
    "Bir saatin içindeki küçük bir vidayı yerine takman gerekiyor. Sen…",
    ["Sabırla, el titremeden yaparım", "Yaparım ama zaman alır", "Elim titrer, çabuk sıkılırım"],
  ],
  [
    "Hafta sonu şantiyede veya arazide gezi yapılacak. Sen…",
    ["Heyecanlanırım, açık havada çalışmak hoşuma gider", "Giderim, ama çok uzun sürmesin", "Masa başında çalışmayı tercih ederim"],
  ],
  [
    "Gün boyu ayakta kalıp koşuşturman gereken bir etkinlik var. Sen…",
    ["Enerjik olurum, yorgunluk beni durdurmaz", "Yapabilirim ama akşam yorulurum", "Uzun süre ayakta kalmak beni çok yorar"],
  ],
  [
    "Mutfakta misafirler için yoğun bir yemek hazırlığı var. Sen…",
    ["Mutfağa girip yönetmeyi severim", "Yardım ederim ama sorumluluk almam", "Mutfaktan uzak dururum"],
  ],
  [
    "Kapıdan gelen misafirleri karşılayıp onları rahat ettirmen gerekiyor. Sen…",
    ["Güler yüzle karşılar, sohbet ederim", "Yaparım ama yorulurum", "Bu iş bana göre değil"],
  ],
  [
    "Bir ürünü tanıtıp arkadaşlarına satman gerekiyor. Sen…",
    ["İlginç anlatır, kendime güvenirim", "Yaparım ama pek rahat değilim", "Satış yapmaktan kaçınırım"],
  ],
  [
    "Sınıf temsilciliği için aday olmanı istiyorlar. Sen…",
    ["Kabul ederim, sınıfı yönetmeyi severim", "Düşünürüm, gerekirse yaparım", "Kesinlikle istemem, sorumluluk almak istemem"],
  ],
  ["Üç boyutlu bir cismin dönmüş hâlini zihninde canlandırman isteniyor. Sen…", ["Kolayca yaparım", "Biraz uğraşırım ama yaparım", "Çok zorlanırım"]],
  [
    "Bir matematik sorusunda ispat yapman istendi, çözüm yolu yok. Sen…",
    ["Yolu bulana kadar uğraşırım, bunu severim", "Çözüm yolu verilirse yaparım", "İspat işleri beni sıkar"],
  ],
  ["Bir sınavda 300 sayfa ezber bilgi çıkacak. Sen…", ["Ezberlemeyi iyi yaparım, planlı çalışırım", "Yaparım ama zorlanırım", "Ezberlemeyi hiç sevmem"]],
  [
    "Bir sahnede kısa bir konuşma yapacaksın, herkes seni izleyecek. Sen…",
    ["Heyecanlanırım ama keyif alırım", "Yapabilirim, yeter ki kısa olsun", "Çok gerilirim, mümkünse kaçınırım"],
  ],
];

// Sunucunun belirlediği senaryoları çizer: spec = { qs: [hazır senaryo no], own: yapay zekânın ürettiği senaryo sayısı }
function scenGate({ qs, own: ownSayi }) {
  const own = ((oturumDurumu.pr && oturumDurumu.pr.sqx) || []).slice(0, ownSayi);
  if (byId("sg")) byId("sg").remove();
  const rd = (n, i, t) => '<label class="rd"><input type="radio" name="' + n + '" value="' + i + '">' + htmlKacis(t) + "</label>",
    blok = (name, q, o) =>
      '<div class="qb" style="margin-bottom:14px"><p style="font-weight:600;margin:0 0 8px">' +
      htmlKacis(q) +
      '</p><div class="opts" style="grid-template-columns:1fr">' +
      o.map((t, k) => rd(name, k, t)).join("") +
      "</div></div>";
  byId("qa").insertAdjacentHTML(
    "beforeend",
    '<div class="card" id="sg"><h2>Kısa senaryolar</h2><p class="mu">Bu ' +
      (qs.length + own.length) +
      " senaryoda sana en yakın cevabı seç. Doğru ya da yanlış yok. İstediğini boş bırakabilirsin; seçtiğine tekrar dokunursan seçim kalkar.</p>" +
      own
        .map((o, i) =>
          blok(
            "sqa" + i,
            o.q,
            o.o.map((x) => x.t)
          )
        )
        .join("") +
      qs.map((qi) => blok("sq" + qi, SENARYO_SORULARI[qi][0], SENARYO_SORULARI[qi][1])).join("") +
      '<button id="sgb" type="button">Devam</button></div>'
  );
  byId("sg").addEventListener("click", (ev) => {
    const r = ev.target;
    if (!r || r.tagName != "INPUT" || r.type != "radio") return;
    if (r._was) {
      r.checked = false;
      r._was = false;
    } else {
      document.querySelectorAll("#sg input[name=" + r.name + "]").forEach((x) => (x._was = false));
      r._was = true;
    }
  });
  byId("sgb").onclick = () => {
    oturumDurumu.sqDone = [...(oturumDurumu.sqDone || []), ...qs];
    oturumDurumu.sqaA = oturumDurumu.sqaA || {};
    oturumDurumu.sqA = oturumDurumu.sqA || {};
    own.forEach((o, i) => {
      const c = document.querySelector("input[name=sqa" + i + "]:checked");
      if (c) oturumDurumu.sqaA[i] = +c.value;
    });
    qs.forEach((qi) => {
      const c = document.querySelector("input[name=sq" + qi + "]:checked");
      if (c) oturumDurumu.sqA[qi] = +c.value;
    });
    oturumDurumu.sqN = (oturumDurumu.sqN || 0) + own.length + qs.length;
    if (typeof olayGonder == "function" && document.querySelector("#sg input[type=radio]:checked")) olayGonder("sa");
    setMsg("");
    byId("sg").remove();
    byId("out").scrollIntoView({ behavior: "smooth" });
    finish();
  };
  byId("sg").scrollIntoView({ behavior: "smooth" });
  if (typeof olayGonder == "function") olayGonder("sg");
  return true;
}

function skNote(x) {
  if (!x.sk || !x.sk.low.length) return "";
  return (
    '<div style="color:var(--no);margin-top:8px"><b>Yetenek uyarısı:</b> Bu bölümün çok istediği yönlerde (' +
    x.sk.low.map((s) => htmlKacis(YETENEKLER[s].toLocaleLowerCase("tr"))).join(", ") +
    ") zorlanacağını söyledin.</div>"
  );
}

export { scenGate, SENARYO_SORULARI, skNote };
