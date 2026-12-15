// Dokunmalı soru seti: yalnızca soru ve seçenek METİNLERİ burada durur. Seçeneklerin hangi boyut ve yeteneği ne kadar etkilediği
// (ağırlıklar) sunucudadır (sunucu/veri.js); tarayıcıya gönderilen site paketinde yoktur.
// 8 ikili seçim: [soru, A şıkkı, B şıkkı].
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
    "Telefonun, robotun ya da bir uygulamanın nasıl çalıştığını çözmek",
    "Arkadaşlarım için bir gezi ya da etkinlik düzenlemek",
  ],
  [
    "Hangisi sana daha çok keyif verir?",
    "2 saat tek bir zor matematik ya da fen sorusuyla uğraşmak",
    "2 saat insanlarla konuşup onları dinlemek, fikir alışverişi yapmak",
  ],
  ["Bir ekip projesinde sen daha çok…", "planı, ayrıntıları ve hataları kontrol ederim", "yeni fikri bulup görselini ya da tasarımını yaparım"],
  [
    "Hangi çalışma ortamı sana daha uygun?",
    "Ekran başında (kod, hesap, tasarım) sessizce üretmek",
    "Dışarıda, sahada, hareket halinde çalışmak (şantiye, hasta başı, gezi)",
  ],
  ["Bir konuyu öğrenmek için hangisini seçersin?", "Okuyup yazarak anlamak", "Deney yapıp sonucu ölçmek (laboratuvar, ölçüm)"],
  ["Hangi tempo sana daha uygun?", "Yoğun tempo ve teslimler bana enerji verir", "Sakin ve öngörülebilir bir tempo isterim"],
  ["Nasıl çalışmayı tercih edersin?", "Tek başıma, derinlemesine", "Ekiple birlikte üreterek"],
  ["Seni daha çok ne heyecanlandırır?", "Yeni bir fikri ürüne çevirip satmak", "Bir sorunu çözüp sistemi sağlamlaştırmak (yazılım, makine, süreç)"],
];

// Zamanın nasıl geçtiğini anlamadığın işler: 7 grup, her biri 4 somut seçenek. [grup adı, [seçenek metinleri]]. Seçeneklerin boyut ve yetenek ağırlıkları sunucudadır.
const SECIM_GRUPLARI = [
  [
    "Bilgisayar ve teknik",
    [
      "Telefon uygulaması veya oyun yapmak (kod yazmak)",
      "Küçük cihazların içini açıp nasıl çalıştığına bakmak",
      "Motor, makine veya robotun nasıl çalıştığını anlamak",
      "Rakam ve tablolara bakıp ne anlama geldiğini bulmak",
    ],
  ],
  [
    "Sayı ve bilim",
    [
      "Zor matematik problemleri çözmek",
      "Laboratuvarda kimya, biyoloji gibi deneyler yapmak",
      "Doğa, canlılar veya uzay hakkında araştırma yapmak",
      "Gelir, gider ve faturaları düzenli tutmak",
    ],
  ],
  [
    "Sağlık ve insan",
    [
      "Hasta, yaşlı veya yeni doğum yapmış birine bakmak",
      "Acil durumda sakin kalıp ilk yardım yapmak",
      "Vücudun ve hastalıkların nasıl işlediğini öğrenmek",
      "Sorunu olan birini dinleyip ona yol göstermek",
    ],
  ],
  [
    "Yaratıcılık ve medya",
    [
      "Çizim yapmak, afiş veya görsel tasarlamak",
      "Bir bina veya odanın görünüşünü tasarlamak",
      "Video çekip bir hikâye anlatmak",
      "Müzik yapmak veya sahne almak",
    ],
  ],
  [
    "İş ve hizmet",
    [
      "Bir ürünü satmak veya birini bir fikre ikna etmek",
      "Etkinlik planlayıp ekibe iş paylaştırmak",
      "Gelen kişiyi karşılayıp memnun etmek",
      "Yemek veya tatlı yapmak",
    ],
  ],
  [
    "Dil, hukuk ve toplum",
    [
      "Bir konuda haklı olduğumu kanıtlarla savunmak",
      "Uzun yazılar okuyup kendi yazımı yazmak",
      "Yabancı dilde konuşup başka kültürleri tanımak",
      "Çocuklarla ilgilenip onlara bir şey öğretmek",
    ],
  ],
  [
    "Çalışma tarzı",
    [
      "Spor yapmak veya açık havada çalışmak",
      "Elimle dikkatli, küçük işler yapmak (tamir, maket)",
      "Küçük hataları bulup düzeltmek",
      "Zor bir konuyla uzun süre tek başıma uğraşmak",
    ],
  ],
];

const SECIMLER = SECIM_GRUPLARI.flatMap(([, o]) => o);

const CH_MAX = 7;

// Kaçındıkların: en güçlü eleme işareti. Seçenek metinleri; ağırlıkları sunucudadır.
const KACINILANLAR = [
  "Kan, yara ve hastane ortamı",
  "Çok matematik ve hesap",
  "Kalabalık önünde konuşmak",
  "Çok okumak ve yazmak",
  "Açık havada, şantiyede çalışmak",
  "Saatlerce bilgisayar başında oturmak",
  "Çok ezber ve yoğun ders çalışmak",
  "Fiziksel olarak yorucu işler",
  "Satış yapmak, ikna etmeye uğraşmak",
  "Başkalarına bakım vermek, onların sorunlarıyla ilgilenmek",
  "Ekip toplantıları ve sürekli ekip çalışması",
];

const AV_MAX = 5;

const MEZUNIYET_ONCELIKLERI = ["İyi maaş", "Akademik kariyer", "Kendi işimi kurmak", "Güvenli bir iş", "Yurt dışında çalışmak"];

// Tek tek soru gösterimi (sihirbaz): .st adımlarını sırayla gösterir, data-auto olan adımda seçim yapılınca ilerler
const HAYALET_DUGME_STILI = "width:auto;padding:8px 16px;background:transparent;color:inherit;border:1px solid var(--bd);box-shadow:none;font-weight:400";

export { AV_MAX, CH_MAX, HAYALET_DUGME_STILI, IKILI_SORULAR, KACINILANLAR, KENDINI_DEGERLENDIRME, MEZUNIYET_ONCELIKLERI, NOTEXT, SECIM_GRUPLARI, SECIMLER };
