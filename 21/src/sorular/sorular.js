// Dokunmalı soru seti. Her seçenekteki sayılar, seçilirse yüksek sayılan boyutlardır (D dizisinin indeksleri)
// 8 ikili seçim: her şık [boyut, ağırlık] listesidir. Seçilen şık boyutları yükseltir, seçilmeyen şık hafifçe düşürür.
const NOTEXT = {
  v: Array(14).fill(4),
  g: Array(14).fill(0),
  avoid: [],
  ozet: "Kendin hakkında yazı yazmadığın için profilin yalnızca soru cevaplarından ve kendini değerlendirmenden çıkarıldı.",
  s1: "",
  s2: "",
};

const KENDINI_DEGERLENDIRME = [
  "Sayılarla, matematikle ve mantık problemleriyle uğraşmak",
  "Yeni fikirler üretmek, tasarlamak, çizmek",
  "İnsanlara yardım etmek, onları dinlemek ve desteklemek",
  "Elle hassas ve dikkatli işler yapmak (alet kullanmak, tamir, maket, diş ve cerrahi gibi)",
  "Okumak, yazmak ve dillerle ilgilenmek",
  "Bilgisayar, yazılım ve teknolojiyle uğraşmak",
  "Bir iş kurmak, insanları yönetmek, karar vermek",
  "Merak ettiğin bir konuyu okuyarak ve deneyerek araştırmak (kimya, biyoloji, fizik gibi)",
  "Yoğun ders yükü ve baskı altında çalışabilmek",
  "Bir ekiple birlikte çalışmak",
  "Masa başında değil, dışarıda ve sahada çalışmak",
  "Kalabalık önünde konuşmak, sunum yapmak",
  "Küçük ayrıntılara dikkat etmek, titiz çalışmak",
  "Uzun süre ayakta kalmak, fiziksel olarak yorucu işler yapmak",
];

const IKILI_SORULAR = [
  [
    "Hafta sonu hangisi daha çok hoşuna gider?",
    [
      "Telefonun, robotun ya da bir uygulamanın nasıl çalıştığını çözmek",
      [
        [5, 3],
        [3, 1],
        [0, 1],
      ],
    ],
    [
      "Arkadaşlarım için bir gezi ya da etkinlik düzenlemek",
      [
        [2, 2],
        [6, 2],
        [9, 1],
      ],
    ],
  ],
  [
    "Hangisi sana daha çok keyif verir?",
    [
      "2 saat tek bir zor matematik ya da fen sorusuyla uğraşmak",
      [
        [0, 2],
        [7, 2],
        [12, 1],
      ],
    ],
    [
      "2 saat insanlarla konuşup onları dinlemek, fikir alışverişi yapmak",
      [
        [2, 2],
        [11, 2],
        [9, 1],
      ],
    ],
  ],
  [
    "Bir ekip projesinde sen daha çok…",
    [
      "planı, ayrıntıları ve hataları kontrol ederim",
      [
        [12, 3],
        [6, 1],
      ],
    ],
    [
      "yeni fikri bulup görselini ya da tasarımını yaparım",
      [
        [1, 3],
        [4, 1],
      ],
    ],
  ],
  [
    "Hangi çalışma ortamı sana daha uygun?",
    [
      "Ekran başında (kod, hesap, tasarım) sessizce üretmek",
      [
        [5, 3],
        [12, 1],
      ],
    ],
    [
      "Dışarıda, sahada, hareket halinde çalışmak (şantiye, hasta başı, gezi)",
      [
        [10, 3],
        [13, 2],
      ],
    ],
  ],
  [
    "Bir konuyu öğrenmek için hangisini seçersin?",
    [
      "Okuyup yazarak anlamak",
      [
        [4, 3],
        [11, 1],
      ],
    ],
    [
      "Deney yapıp sonucu ölçmek (laboratuvar, ölçüm)",
      [
        [7, 3],
        [0, 1],
        [3, 1],
      ],
    ],
  ],
  [
    "Hangi tempo sana daha uygun?",
    [
      "Yoğun tempo ve teslimler bana enerji verir",
      [
        [8, 3],
        [6, 1],
      ],
    ],
    ["Sakin ve öngörülebilir bir tempo isterim", [[12, 2]]],
  ],
  [
    "Nasıl çalışmayı tercih edersin?",
    [
      "Tek başıma, derinlemesine",
      [
        [7, 2],
        [4, 1],
        [12, 1],
      ],
    ],
    [
      "Ekiple birlikte üreterek",
      [
        [9, 3],
        [2, 1],
        [6, 1],
      ],
    ],
  ],
  [
    "Seni daha çok ne heyecanlandırır?",
    [
      "Yeni bir fikri ürüne çevirip satmak",
      [
        [6, 3],
        [1, 1],
      ],
    ],
    [
      "Bir sorunu çözüp sistemi sağlamlaştırmak (yazılım, makine, süreç)",
      [
        [5, 2],
        [12, 1],
        [0, 1],
      ],
    ],
  ],
];

// Zamanın nasıl geçtiğini anlamadığın işler: 7 grup, her biri 4 somut seçenek. [metin, ilgi boyutları, {yetenek: ağırlık}]
const SECIM_GRUPLARI = [
  [
    "Bilgisayar ve teknik",
    [
      ["Telefon uygulaması veya oyun yapmak (kod yazmak)", [5, 0], { 11: 2, 2: 2 }],
      ["Küçük cihazların içini açıp nasıl çalıştığına bakmak", [5, 3], { 10: 2, 14: 1 }],
      ["Motor, makine veya robotun nasıl çalıştığını anlamak", [3, 0], { 0: 1, 10: 1, 2: 1 }],
      ["Rakam ve tablolara bakıp ne anlama geldiğini bulmak", [0, 12], { 12: 2, 1: 1 }],
    ],
  ],
  [
    "Sayı ve bilim",
    [
      ["Zor matematik problemleri çözmek", [0], { 1: 2, 2: 1 }],
      ["Laboratuvarda kimya, biyoloji gibi deneyler yapmak", [7], { 13: 2 }],
      ["Doğa, canlılar veya uzay hakkında araştırma yapmak", [7], { 13: 1, 3: 1 }],
      ["Gelir, gider ve faturaları düzenli tutmak", [12, 0], { 20: 2 }],
    ],
  ],
  [
    "Sağlık ve insan",
    [
      ["Hasta, yaşlı veya yeni doğum yapmış birine bakmak", [2, 13], { 5: 2, 4: 1 }],
      ["Acil durumda sakin kalıp ilk yardım yapmak", [2, 13], { 22: 2, 4: 1 }],
      ["Vücudun ve hastalıkların nasıl işlediğini öğrenmek", [7], { 3: 2, 4: 1 }],
      ["Sorunu olan birini dinleyip ona yol göstermek", [2], { 5: 2 }],
    ],
  ],
  [
    "Yaratıcılık ve medya",
    [
      ["Çizim yapmak, afiş veya görsel tasarlamak", [1], { 15: 2 }],
      ["Bir bina veya odanın görünüşünü tasarlamak", [1, 3], { 0: 2, 15: 2 }],
      ["Video çekip bir hikâye anlatmak", [1, 5], { 16: 2, 25: 1 }],
      ["Müzik yapmak veya sahne almak", [1], { 24: 2, 25: 1 }],
    ],
  ],
  [
    "İş ve hizmet",
    [
      ["Bir ürünü satmak veya birini bir fikre ikna etmek", [6], { 19: 2 }],
      ["Etkinlik planlayıp ekibe iş paylaştırmak", [6, 9], { 18: 2 }],
      ["Gelen kişiyi karşılayıp memnun etmek", [2], { 27: 2 }],
      ["Yemek veya tatlı yapmak", [3, 1], { 26: 2, 14: 1 }],
    ],
  ],
  [
    "Dil, hukuk ve toplum",
    [
      ["Bir konuda haklı olduğumu kanıtlarla savunmak", [11, 4], { 6: 2 }],
      ["Uzun yazılar okuyup kendi yazımı yazmak", [4], { 7: 2, 8: 2 }],
      ["Yabancı dilde konuşup başka kültürleri tanımak", [4, 2], { 9: 2 }],
      ["Çocuklarla ilgilenip onlara bir şey öğretmek", [2, 11], { 21: 2, 5: 1 }],
    ],
  ],
  [
    "Çalışma tarzı",
    [
      ["Spor yapmak veya açık havada çalışmak", [13, 10], { 23: 2, 17: 1 }],
      ["Elimle dikkatli, küçük işler yapmak (tamir, maket)", [3], { 14: 3, 10: 1 }],
      ["Küçük hataları bulup düzeltmek", [12], {}],
      ["Zor bir konuyla uzun süre tek başıma uğraşmak", [8, 7], {}],
    ],
  ],
];

const SECIMLER = SECIM_GRUPLARI.flatMap(([, o]) => o);

const CH_MAX = 7;

// Kaçındıkların: en güçlü eleme işareti. [metin, kaçınılan ilgi boyutları, {yetenek: ağırlık}]
const KACINILANLAR = [
  ["Kan, yara ve hastane ortamı", [], { 4: -3, 22: -1 }],
  ["Çok matematik ve hesap", [0], { 1: -3, 12: -1, 20: -1 }],
  ["Kalabalık önünde konuşmak", [11], { 25: -3, 6: -2 }],
  ["Çok okumak ve yazmak", [4], { 7: -3, 8: -2 }],
  ["Açık havada, şantiyede çalışmak", [10], { 17: -3 }],
  ["Saatlerce bilgisayar başında oturmak", [5], { 11: -2, 2: -1 }],
  ["Çok ezber ve yoğun ders çalışmak", [8], { 3: -3 }],
  ["Fiziksel olarak yorucu işler", [13], { 23: -3 }],
  ["Satış yapmak, ikna etmeye uğraşmak", [6], { 19: -3 }],
  ["Başkalarına bakım vermek, onların sorunlarıyla ilgilenmek", [2], { 5: -2, 21: -2 }],
  ["Ekip toplantıları ve sürekli ekip çalışması", [9], { 18: -2 }],
];

const AV_MAX = 5;

const MEZUNIYET_ONCELIKLERI = ["İyi maaş", "Akademik kariyer", "Kendi işimi kurmak", "Güvenli bir iş", "Yurt dışında çalışmak"];

// Tek tek soru gösterimi (sihirbaz): .st adımlarını sırayla gösterir, data-auto olan adımda seçim yapılınca ilerler
const HAYALET_DUGME_STILI = "width:auto;padding:8px 16px;background:transparent;color:inherit;border:1px solid var(--bd);box-shadow:none;font-weight:400";

export { AV_MAX, CH_MAX, HAYALET_DUGME_STILI, IKILI_SORULAR, KACINILANLAR, KENDINI_DEGERLENDIRME, MEZUNIYET_ONCELIKLERI, NOTEXT, SECIM_GRUPLARI, SECIMLER };
