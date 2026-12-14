import { pickFine, YETENEKLER } from "./yetenek.js";
import { byId, htmlKacis } from "../temel/temel.js";
import { oturumDurumu, setMsg } from "../temel/durum.js";
import { olayGonder } from "../sonuc/sonuc-kartlari.js";
import { finish } from "../sonuc/sonuc.js";

// ===== Senaryo soruları (çoktan seçmeli) =====
// İnce sorularla aynı biçim: [senaryo, [[seçenek, {yetenek: ağırlık}], ...]]. Yetenek numaraları SK dizisindedir.
// Her senaryonun en az bir seçeneği boştur ({}): "hiçbirine yakın değil" demek puana girmez. Cevap seçmek zorunlu değildir.
const SENARYO_SORULARI = [
  [
    "Arkadaş grubunuzun okul pikniğini planlamak sana kaldı. Ne yaparsın?",
    [
      ["Kim ne getirecek, bütçe ne, listeyi çıkarıp herkese iş dağıtırım", { 18: 3, 20: 1 }],
      ["Eğlenceli oyunlar ve sürprizler düşünürüm", { 16: 2, 25: 1 }],
      ["Mekânı gezip uygun yeri bulurum, gerisini diğerleri yapsın", { 17: 2 }],
      ["Katılıp ne dersem yaparım, planı başkası yapsın", {}],
    ],
  ],
  [
    "Okulda bir arkadaşın kötü bir not aldı ve çok üzgün. Ne yaparsın?",
    [
      ["Yanında oturur, dinler, moral veririm", { 5: 3 }],
      ["Birlikte çalışma planı çıkarır, ona konu anlatırım", { 21: 2, 8: 1 }],
      ["Notu hocayla konuşmasını önerir, haksızlık varsa savunurum", { 6: 3 }],
      ["Bir süre yalnız kalmak isteyebilir, ona karışmam", {}],
    ],
  ],
  [
    "Evde bozuk bir cihaz buldun (radyo, fan, priz). Ne yaparsın?",
    [
      ["Açıp içine bakar, neyin bozuk olduğunu anlamaya çalışırım", { 10: 3, 14: 1 }],
      ["İnternetten nasıl tamir edildiğini bulur, adım adım izlerim", { 10: 1, 2: 1 }],
      ["Ailemden birine veririm, tamirciye götürsün", {}],
    ],
  ],
  [
    "Telefon uygulaman beklenmedik şekilde sürekli kapanıyor. Sen ne yaparsın?",
    [
      ["Ne zaman kapandığını not eder, hatayı bulana kadar denerim", { 11: 3, 2: 1 }],
      ["Güncelleme veya ayar arar, olmazsa vazgeçerim", { 11: -1 }],
      ["Başka uygulamaya geçerim, uğraşmam", { 11: -3 }],
    ],
  ],
  [
    "Sınıfta bir konuyu anlatman istendi ama arkadaşların dinlemiyor. Ne yaparsın?",
    [
      ["Örnekler ve espriyle dikkatlerini çekmeye çalışırım", { 25: 2, 21: 1, 19: 1 }],
      ["Sakince devam eder, ilgilenenlere anlatırım", { 21: 1 }],
      ["Gergin olurum, sunumdan kaçarım", { 25: -3 }],
    ],
  ],
  [
    "Bir yarışmada ekibin takıldı, süre azalıyor. Ne yaparsın?",
    [
      ["Toparlar, görev paylaştırır, kararları ben alırım", { 18: 2, 22: 2 }],
      ["Sakin kalıp çözüm bulmaya odaklanırım", { 22: 3 }],
      ["Heyecandan kararsız kalırım, başkasının karar vermesini beklerim", { 22: -3 }],
    ],
  ],
  [
    "Haftasonu iki saatini boş geçirebileceğin bir yer buldun. Hangisini seçersin?",
    [
      ["Çizim, fotoğraf veya tasarım denemesi", { 15: 3 }],
      ["Müzik çalmak ya da şarkı söylemek", { 24: 3 }],
      ["Kısa bir video çekip kurgulamak", { 16: 3, 25: 1 }],
      ["Hiçbiri, dinlenirim", {}],
    ],
  ],
  [
    "Yeni taşındığın evin odasını düzenleyeceksin. Önce neye bakarsın?",
    [
      ["Renkler, ışık, eşyaların uyumu", { 15: 3 }],
      ["Ölçüler, yerleşim planı, eşyanın sığıp sığmayacağı", { 0: 3 }],
      ["Rahat kullanım, hızlıca bitirmek", {}],
    ],
  ],
  [
    "Bir kitabın bin sayfalık hâlini okuman gerekiyor. Ne düşünürsün?",
    [
      ["Merak ederim, yavaş yavaş okurum", { 7: 3 }],
      ["Özet çıkarıp önemli yerleri okurum", { 7: 1, 8: 1 }],
      ["Mümkünse okumam, bir özetle yetinirim", { 7: -3 }],
    ],
  ],
  [
    "Bir konuda arkadaşınla fikir ayrılığın var. Ne yaparsın?",
    [
      ["Argümanlarımı sıralar, onu ikna etmeye çalışırım", { 6: 3, 19: 1 }],
      ["Dinler, ortak nokta bulmaya çalışırım", { 5: 1, 6: 1 }],
      ["Tartışmayı uzatmam, konuyu kapatırım", { 6: -3 }],
    ],
  ],
  [
    "Bir yazı ödevi aldın: konu serbest, 3 sayfa. Nasıl hissedersin?",
    [
      ["İyi bir fırsat, anlatmayı severim", { 8: 3 }],
      ["Yazarım ama zorlanırım", { 8: -1 }],
      ["Yazı yazmayı hiç sevmem, kaçınırım", { 8: -3 }],
    ],
  ],
  [
    "İngilizce bir videoyu altyazısız izlemen gerekiyor. Sen…",
    [
      ["Rahat anlar, takip ederim", { 9: 3 }],
      ["Anlarım ama yorulurum", {}],
      ["Altyazı olmadan zorlanırım", { 9: -3 }],
    ],
  ],
  [
    "Bir deneyde sonuçlar her seferinde biraz farklı çıkıyor. Ne yaparsın?",
    [
      ["Neden farklı çıktığını bulmak için tekrar tekrar denerim", { 13: 3, 12: 1 }],
      ["Ortalamasını alır, geçerim", { 12: 1 }],
      ["Sıkılırım, sonucu kabul ederim", { 13: -3 }],
    ],
  ],
  [
    "Elinde bir tablo var: bir mağazanın aylara göre satışları. Ne yaparsın?",
    [
      ["Eğilimi bulur, neden arttı veya azaldı diye araştırırım", { 12: 3 }],
      ["Bakar ama çok ilgimi çekmez", { 12: -2 }],
      ["Başka biri baksın, ben bakmam", { 12: -3 }],
    ],
  ],
  [
    "Okul kantininin kasasında 5 lira fark çıktı. Sen…",
    [
      ["Fişleri tek tek kontrol edip farkı bulana kadar bırakmam", { 20: 3 }],
      ["Bir kez bakarım, bulamazsam bırakırım", {}],
      ["Küçük fark, önemsemem", { 20: -3 }],
    ],
  ],
  [
    "Küçük kardeşin veya akrabanın çocuğu ağlıyor, anne baba yok. Ne yaparsın?",
    [
      ["Oyun veya hikâyeyle oyalar, sakinleştiririm", { 21: 3, 5: 1 }],
      ["Yanında olurum ama ne yapacağımı bilmem", {}],
      ["Başka birinin gelmesini beklerim, çocuklarla zorlanırım", { 21: -3 }],
    ],
  ],
  [
    "Yanında biri yere yığıldı, çevredekiler paniklemiş. Ne yaparsın?",
    [
      ["Sakin kalır, yardım çağırır, ilk yardımı denerim", { 22: 3, 4: 1 }],
      ["Yardım çağırırım ama uzak dururum", {}],
      ["Çok korkarım, olay yerinden uzaklaşmak isterim", { 22: -3, 4: -2 }],
    ],
  ],
  [
    "Hastane koridorunda kanlı bir yara gördün. Ne hissedersin?",
    [
      ["Rahatım, yardım etmek isterim", { 4: 3 }],
      ["Rahatsız olurum ama dayanırım", {}],
      ["Çok rahatsız olurum, bakamam", { 4: -3 }],
    ],
  ],
  [
    "Bir saatin içindeki küçük bir vidayı yerine takman gerekiyor. Sen…",
    [
      ["Sabırla, el titremeden yaparım", { 14: 3 }],
      ["Yaparım ama zaman alır", {}],
      ["Elim titrer, çabuk sıkılırım", { 14: -3 }],
    ],
  ],
  [
    "Hafta sonu şantiyede veya arazide gezi yapılacak. Sen…",
    [
      ["Heyecanlanırım, açık havada çalışmak hoşuma gider", { 17: 3, 23: 1 }],
      ["Giderim, ama çok uzun sürmesin", {}],
      ["Masa başında çalışmayı tercih ederim", { 17: -3 }],
    ],
  ],
  [
    "Gün boyu ayakta kalıp koşuşturman gereken bir etkinlik var. Sen…",
    [
      ["Enerjik olurum, yorgunluk beni durdurmaz", { 23: 3 }],
      ["Yapabilirim ama akşam yorulurum", {}],
      ["Uzun süre ayakta kalmak beni çok yorar", { 23: -3 }],
    ],
  ],
  [
    "Mutfakta misafirler için yoğun bir yemek hazırlığı var. Sen…",
    [
      ["Mutfağa girip yönetmeyi severim", { 26: 3, 18: 1 }],
      ["Yardım ederim ama sorumluluk almam", {}],
      ["Mutfaktan uzak dururum", { 26: -3 }],
    ],
  ],
  [
    "Kapıdan gelen misafirleri karşılayıp onları rahat ettirmen gerekiyor. Sen…",
    [
      ["Güler yüzle karşılar, sohbet ederim", { 27: 3, 5: 1 }],
      ["Yaparım ama yorulurum", {}],
      ["Bu iş bana göre değil", { 27: -3 }],
    ],
  ],
  [
    "Bir ürünü tanıtıp arkadaşlarına satman gerekiyor. Sen…",
    [
      ["İlginç anlatır, kendime güvenirim", { 19: 3, 25: 1 }],
      ["Yaparım ama pek rahat değilim", {}],
      ["Satış yapmaktan kaçınırım", { 19: -3 }],
    ],
  ],
  [
    "Sınıf temsilciliği için aday olmanı istiyorlar. Sen…",
    [
      ["Kabul ederim, sınıfı yönetmeyi severim", { 18: 3 }],
      ["Düşünürüm, gerekirse yaparım", {}],
      ["Kesinlikle istemem, sorumluluk almak istemem", { 18: -3 }],
    ],
  ],
  [
    "Üç boyutlu bir cismin dönmüş hâlini zihninde canlandırman isteniyor. Sen…",
    [
      ["Kolayca yaparım", { 0: 3 }],
      ["Biraz uğraşırım ama yaparım", {}],
      ["Çok zorlanırım", { 0: -3 }],
    ],
  ],
  [
    "Bir matematik sorusunda ispat yapman istendi, çözüm yolu yok. Sen…",
    [
      ["Yolu bulana kadar uğraşırım, bunu severim", { 1: 3, 2: 1 }],
      ["Çözüm yolu verilirse yaparım", {}],
      ["İspat işleri beni sıkar", { 1: -3 }],
    ],
  ],
  [
    "Bir sınavda 300 sayfa ezber bilgi çıkacak. Sen…",
    [
      ["Ezberlemeyi iyi yaparım, planlı çalışırım", { 3: 3 }],
      ["Yaparım ama zorlanırım", {}],
      ["Ezberlemeyi hiç sevmem", { 3: -3 }],
    ],
  ],
  [
    "Bir sahnede kısa bir konuşma yapacaksın, herkes seni izleyecek. Sen…",
    [
      ["Heyecanlanırım ama keyif alırım", { 25: 3 }],
      ["Yapabilirim, yeter ki kısa olsun", {}],
      ["Çok gerilirim, mümkünse kaçınırım", { 25: -3 }],
    ],
  ],
];

function scenGate(cands, focus = []) {
  if (oturumDurumu.scenDone) return false;
  oturumDurumu.scenDone = 1;
  const own = (oturumDurumu.pr && oturumDurumu.pr.sqx) || [],
    qs = pickFine(cands, 6, focus, SENARYO_SORULARI, "sqDone", 1.2, {});
  if (!qs.length && !own.length) return false;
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
      qs
        .map((qi) =>
          blok(
            "sq" + qi,
            SENARYO_SORULARI[qi][0],
            SENARYO_SORULARI[qi][1].map(([t]) => t)
          )
        )
        .join("") +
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
    oturumDurumu.sk = oturumDurumu.sk || {};
    oturumDurumu.skF = oturumDurumu.skF || {};
    oturumDurumu.sqDone = [...(oturumDurumu.sqDone || []), ...qs];
    const uygula = (w) =>
      Object.entries(w).forEach(([s, k]) => ((oturumDurumu.sk[s] = (oturumDurumu.sk[s] || 0) + k), (oturumDurumu.skF[s] = (oturumDurumu.skF[s] || 0) + k)));
    own.forEach((o, i) => {
      const c = document.querySelector("input[name=sqa" + i + "]:checked");
      if (c) uygula(o.o[+c.value].w);
    });
    qs.forEach((qi) => {
      const c = document.querySelector("input[name=sq" + qi + "]:checked");
      if (c) uygula(SENARYO_SORULARI[qi][1][+c.value][1]);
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
