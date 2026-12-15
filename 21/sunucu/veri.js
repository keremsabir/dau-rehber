// BU DOSYA GİZLİ PUANLAMA VERİSİDİR: yalnızca Worker (sunucu) tarafında kullanılır, tarayıcı paketine (src/) girmez.
// Bölüm profilleri, olmazsa olmaz yetenekler, yetenek şartları, soru cevaplarının ağırlıkları ve ortam soruları burada durur.

const PROGRAM_TABLOSU = `Bilgisayar Mühendisliği|L|94242935761381
Yazılım Mühendisliği|L|85332934761381
Yapay Zeka Mühendisliği|L|94232937761381
Bilişim Sistemleri Mühendisliği|L|84333844761381
Bilişim Sistemleri ve Teknolojileri|L|64333843761381
Bilgi Güvenliği Teknolojisi|L|73243834761381
Elektrik ve Elektronik Mühendisliği|L|93361726864383
Elektronik ve Haberleşme Mühendisliği|L|93361726864383
Elektrik ve Yenilenebilir Enerji Mühendisliği|L|83261536864383|k
Enerji Sistemleri Mühendisliği|L|83261436864383
Makine Mühendisliği|L|84281435864383
Mekatronik Mühendisliği|L|85281725864383
İnşaat Mühendisliği|L|84381344866375
Endüstri Mühendisliği|L|84432574773561
İşletme Mühendisliği|L|74532483773561
Biyomedikal Mühendisliği|L|84372527864383
Mimarlık|L|59464343964773
İç Mimarlık|L|39563242964773
Hukuk|L|23609143831881
Psikoloji|L|44927128651661
Rehberlik ve Psikolojik Danışmanlık|L|24916024651661
Fizik|L|93163319832282
Kimya|L|73193129841293
Matematik ve Bilgisayar Bilimleri|L|93112628832282
İstatistik ve Bilgisayar Bilimleri|L|92122637832282
Aktüerya Bilimleri|L|92212455832282
Moleküler Biyoloji ve Genetik|L|53293119841293
Arkeoloji ve Sanat Tarihi|L|26458118569476
İngilizce Mütercim-Tercümanlık|L|14609223631571
Türk Dili ve Edebiyatı|L|06509025631571
Tıp|L|72966228972687
Diş Hekimliği|L|64874246951595
Eczacılık|L|62665247951595
Hemşirelik|L|32964124882478
Fizyoterapi ve Rehabilitasyon|L|43963135882478
Beslenme ve Diyetetik|L|43853146651673
Ebelik|L|32964114882478|k
Paramedik|L|32873123882478|k
Egzersiz ve Spor Bilimleri|L|33873144689649
Sağlık Yönetimi|L|33726283561751
İşletme|L|54615392561751
İktisat|L|83316356541481
Finans, Bankacılık ve Sigortacılık|L|82414463541481
Muhasebe ve Finans Yönetimi|L|82314463541481
Pazarlama|L|46715482561751
İnsan Kaynakları Yönetimi|L|33916272561751
Uluslararası İlişkiler|L|23709156561751
Siyaset Bilimi|L|23709157561751
Kamu Yönetimi|L|32717264561751
Uluslararası Ticaret ve İşletmecilik|L|54616392561751
Yönetim Bilişim Sistemleri|L|64423863761381
Halkla İlişkiler ve Reklamcılık|L|28918462684852
Radyo, Televizyon ve Sinema|L|19666533684852
Görsel İletişim Tasarımı|L|29464632684852
Dijital Oyun Tasarımı|L|59343933761381
Yeni Medya ve İletişim|L|28637843684852
Gastronomi ve Mutfak Sanatları|L|27692152783479
Turizm İşletmeciliği|L|24944281694856
Rekreasyon|L|25973162689649|y
Okul Öncesi Öğretmenliği|L|17996623665945
Sınıf Öğretmenliği|L|26946623665945|s
Özel Eğitim Öğretmenliği|L|15995023665945
İngilizce Öğretmenliği|L|15819223665945
Türkçe Öğretmenliği|L|05809123665945
İlköğretim Matematik Öğretmenliği|L|84814324665945
Müzik Öğretmenliği|L|29783223665945|y
Bilgisayar ve Öğretim Teknolojileri Öğretmenliği|L|55724823665945
Sosyal Bilgiler Öğretmenliği|L|04809124665945|k
Bilgisayar Programcılığı|O|63232922541271
Bilişim Güvenliği Teknolojisi|O|63242823541271|k
Biyomedikal Cihaz Teknolojisi|O|63384224655274|k
Bilgisayar Teknolojileri ve Programlama|O|63232922541271|f
Aşçılık|O|16591031783479
Pastacılık ve Ekmekçilik|O|28591031783479
Sivil Havacılık Kabin Hizmetleri|O|13965031694856
Turizm ve Otel İşletmeciliği|O|23944271694856
Ağız ve Diş Sağlığı|O|23863123882478
Ameliyathane Hizmetleri|O|22773113882478
Anestezi|O|32773114882478
Diyaliz|O|22863113882478
Fizyoterapi|O|33963124882478
Elektrik ve Elektronik Teknolojisi|O|62281523655274|k
Harita ve Kadastro|O|72281433866375|k
İnşaat Teknolojisi|O|63291333866375
Kurumsal Bilişim Uzmanlığı|O|53334824541271|k
Muhasebe ve Vergi Uygulamaları|O|71313352543381|k
Tıbbi Dökümantasyon ve Sekreterlik|O|31625432543381|k
Yapay Zeka Operatörlüğü|O|63232923541271|k
Radyoterapi|O|32763214882478
İlk ve Acil Yardım|O|32873123882478
Ortopedik Protez ve Ortez|O|44692224882478
Tıbbi Görüntüleme Teknikleri|O|42663414882478`;

export const PROGRAMLAR = PROGRAM_TABLOSU.split("\n").map((l) => {
  const [a, b, c, f] = l.split("|");
  return { n: a, l: b, v: [...c].map(Number), f: f || "", id: a + b };
});

export const ZORUNLU_BOYUTLAR = {
  "Bilgisayar Mühendisliği": [0, 5, 12],
  "Yazılım Mühendisliği": [0, 5, 12],
  "Yapay Zeka Mühendisliği": [0, 5, 7, 12],
  "Bilişim Sistemleri Mühendisliği": [0, 5],
  "Bilişim Sistemleri ve Teknolojileri": [0, 5],
  "Bilgi Güvenliği Teknolojisi": [0, 5, 12],
  "Elektrik ve Elektronik Mühendisliği": [0, 12, 7],
  "Elektronik ve Haberleşme Mühendisliği": [0, 12, 7],
  "Elektrik ve Yenilenebilir Enerji Mühendisliği": [0, 12, 7],
  "Enerji Sistemleri Mühendisliği": [0, 12, 7],
  "Makine Mühendisliği": [0, 3, 12],
  "Mekatronik Mühendisliği": [0, 3, 5],
  "İnşaat Mühendisliği": [0, 3, 12],
  "Endüstri Mühendisliği": [0, 6],
  "İşletme Mühendisliği": [0, 6],
  "Biyomedikal Mühendisliği": [0, 7, 3],
  Mimarlık: [1, 0, 12, 3],
  "İç Mimarlık": [1, 12, 3],
  Hukuk: [4, 12, 2],
  Psikoloji: [2, 7, 4],
  "Rehberlik ve Psikolojik Danışmanlık": [2, 4],
  Fizik: [0, 7, 12],
  Kimya: [7, 3, 12],
  "Matematik ve Bilgisayar Bilimleri": [0, 7],
  "İstatistik ve Bilgisayar Bilimleri": [0, 7],
  "Aktüerya Bilimleri": [0, 12],
  "Moleküler Biyoloji ve Genetik": [7, 3, 12],
  "Arkeoloji ve Sanat Tarihi": [7, 4],
  "İngilizce Mütercim-Tercümanlık": [4],
  "Türk Dili ve Edebiyatı": [4, 1],
  Tıp: [7, 2, 12],
  "Diş Hekimliği": [2, 12, 7],
  Eczacılık: [7, 12],
  Hemşirelik: [2],
  "Fizyoterapi ve Rehabilitasyon": [2, 7],
  "Beslenme ve Diyetetik": [2, 7],
  Ebelik: [2, 7],
  Paramedik: [2],
  "Egzersiz ve Spor Bilimleri": [2, 3],
  "Sağlık Yönetimi": [6, 2],
  İşletme: [6],
  İktisat: [0, 4],
  "Finans, Bankacılık ve Sigortacılık": [0, 12],
  "Muhasebe ve Finans Yönetimi": [0, 12],
  Pazarlama: [6, 2, 1],
  "İnsan Kaynakları Yönetimi": [2, 6],
  "Uluslararası İlişkiler": [4, 2],
  "Siyaset Bilimi": [4, 2],
  "Kamu Yönetimi": [2, 4],
  "Uluslararası Ticaret ve İşletmecilik": [6],
  "Yönetim Bilişim Sistemleri": [5, 0],
  "Halkla İlişkiler ve Reklamcılık": [2, 4, 1],
  "Radyo, Televizyon ve Sinema": [1],
  "Görsel İletişim Tasarımı": [1, 3],
  "Dijital Oyun Tasarımı": [1, 5],
  "Yeni Medya ve İletişim": [1, 5, 4],
  "Gastronomi ve Mutfak Sanatları": [3, 1],
  "Turizm İşletmeciliği": [2, 6],
  Rekreasyon: [2, 3],
  "Okul Öncesi Öğretmenliği": [2, 1, 3],
  "Sınıf Öğretmenliği": [2, 4],
  "Özel Eğitim Öğretmenliği": [2, 3],
  "İngilizce Öğretmenliği": [4, 2],
  "Türkçe Öğretmenliği": [4, 2],
  "İlköğretim Matematik Öğretmenliği": [0, 2],
  "Müzik Öğretmenliği": [1, 2],
  "Bilgisayar ve Öğretim Teknolojileri Öğretmenliği": [5, 2],
  "Sosyal Bilgiler Öğretmenliği": [4, 2],
  "Bilgisayar Programcılığı": [5, 0],
  "Bilişim Güvenliği Teknolojisi": [5],
  "Biyomedikal Cihaz Teknolojisi": [3, 0],
  "Bilgisayar Teknolojileri ve Programlama": [5],
  Aşçılık: [3],
  "Pastacılık ve Ekmekçilik": [3, 1],
  "Sivil Havacılık Kabin Hizmetleri": [2],
  "Turizm ve Otel İşletmeciliği": [2],
  "Ağız ve Diş Sağlığı": [2],
  "Ameliyathane Hizmetleri": [12, 2],
  Anestezi: [12, 7],
  Diyaliz: [2],
  Fizyoterapi: [2],
  "Elektrik ve Elektronik Teknolojisi": [3, 0],
  "Harita ve Kadastro": [0, 3],
  "İnşaat Teknolojisi": [3, 0],
  "Kurumsal Bilişim Uzmanlığı": [5],
  "Muhasebe ve Vergi Uygulamaları": [0, 12],
  "Tıbbi Dökümantasyon ve Sekreterlik": [12, 4],
  "Yapay Zeka Operatörlüğü": [5],
  Radyoterapi: [12, 2],
  "İlk ve Acil Yardım": [2],
  "Ortopedik Protez ve Ortez": [3, 2],
  "Tıbbi Görüntüleme Teknikleri": [12, 2],
};

const SKREQ_S = {
  "Bilgisayar Mühendisliği": "2:8,11:8,1:7,12:5",
  "Yazılım Mühendisliği": "2:8,11:9,1:6",
  "Yapay Zeka Mühendisliği": "1:8,12:8,2:8,11:7",
  "Bilişim Sistemleri Mühendisliği": "2:7,11:7,12:6,18:5",
  "Bilişim Sistemleri ve Teknolojileri": "2:6,11:6,12:6",
  "Bilgi Güvenliği Teknolojisi": "2:7,11:6,10:5",
  "Elektrik ve Elektronik Mühendisliği": "10:8,1:8,2:6",
  "Elektronik ve Haberleşme Mühendisliği": "10:8,1:8",
  "Elektrik ve Yenilenebilir Enerji Mühendisliği": "10:7,1:7,17:5",
  "Enerji Sistemleri Mühendisliği": "1:7,10:6,17:5",
  "Makine Mühendisliği": "0:8,1:7,14:6",
  "Mekatronik Mühendisliği": "10:7,0:7,2:6,14:6",
  "İnşaat Mühendisliği": "0:8,17:8,1:7",
  "Endüstri Mühendisliği": "12:8,18:7,1:6",
  "İşletme Mühendisliği": "18:7,12:7,19:5",
  "Biyomedikal Mühendisliği": "10:6,13:6,4:5,1:7",
  Mimarlık: "0:9,15:8,14:6,1:6",
  "İç Mimarlık": "0:8,15:9,14:6",
  Hukuk: "6:8,7:8,8:8,3:6",
  Psikoloji: "5:8,7:6,12:6,8:6",
  "Rehberlik ve Psikolojik Danışmanlık": "5:9,6:5,8:6",
  Fizik: "1:9,13:6,12:6",
  Kimya: "13:9,1:6,3:6",
  "Matematik ve Bilgisayar Bilimleri": "1:9,2:7",
  "İstatistik ve Bilgisayar Bilimleri": "1:8,12:9,2:6",
  "Aktüerya Bilimleri": "1:8,12:8,20:7",
  "Moleküler Biyoloji ve Genetik": "13:9,3:7,12:6",
  "Arkeoloji ve Sanat Tarihi": "7:7,17:7,3:6,8:6",
  "İngilizce Mütercim-Tercümanlık": "9:9,8:8,7:6",
  "Türk Dili ve Edebiyatı": "7:8,8:9,16:6",
  Tıp: "3:9,4:8,5:7,22:6",
  "Diş Hekimliği": "14:9,4:7,3:8,5:6",
  Eczacılık: "13:8,3:8,20:5",
  Hemşirelik: "4:8,5:8,22:7,23:7",
  "Fizyoterapi ve Rehabilitasyon": "5:7,23:7,3:6,14:6",
  "Beslenme ve Diyetetik": "3:6,13:5,5:7",
  Ebelik: "4:8,5:8,22:7",
  Paramedik: "22:9,4:8,23:8",
  "Egzersiz ve Spor Bilimleri": "23:8,5:6",
  "Sağlık Yönetimi": "18:8,7:5,20:5",
  İşletme: "18:7,19:6",
  İktisat: "1:7,12:7,7:6",
  "Finans, Bankacılık ve Sigortacılık": "12:8,20:8,1:6",
  "Muhasebe ve Finans Yönetimi": "20:9,12:6",
  Pazarlama: "19:8,15:5,16:6",
  "İnsan Kaynakları Yönetimi": "5:6,18:7,6:5",
  "Uluslararası İlişkiler": "9:8,7:8,6:7",
  "Siyaset Bilimi": "7:8,6:7,8:7",
  "Kamu Yönetimi": "7:6,18:6",
  "Uluslararası Ticaret ve İşletmecilik": "19:7,9:7,20:6",
  "Yönetim Bilişim Sistemleri": "11:5,12:7,18:6",
  "Halkla İlişkiler ve Reklamcılık": "6:7,8:7,16:6,25:6",
  "Radyo, Televizyon ve Sinema": "16:9,25:6,15:7",
  "Görsel İletişim Tasarımı": "15:9,16:6,0:6",
  "Dijital Oyun Tasarımı": "15:7,11:7,16:7,2:6",
  "Yeni Medya ve İletişim": "16:8,15:6,8:6",
  "Gastronomi ve Mutfak Sanatları": "26:9,14:6,23:7",
  "Turizm İşletmeciliği": "27:8,9:7,19:5",
  Rekreasyon: "5:6,23:7,18:6",
  "Okul Öncesi Öğretmenliği": "21:9,5:8,16:5",
  "Sınıf Öğretmenliği": "21:8,5:7,6:6,8:6",
  "Özel Eğitim Öğretmenliği": "21:8,5:9",
  "İngilizce Öğretmenliği": "9:9,6:6,5:6",
  "Türkçe Öğretmenliği": "8:8,6:6,5:6",
  "İlköğretim Matematik Öğretmenliği": "1:7,6:6,5:6",
  "Müzik Öğretmenliği": "24:9,21:5,5:6",
  "Bilgisayar ve Öğretim Teknolojileri Öğretmenliği": "11:6,5:6,6:5",
  "Sosyal Bilgiler Öğretmenliği": "7:7,6:6,5:6",
  "Bilgisayar Programcılığı": "11:7,2:6",
  "Bilişim Güvenliği Teknolojisi": "2:6,10:5",
  "Biyomedikal Cihaz Teknolojisi": "10:6,14:6,4:4",
  "Bilgisayar Teknolojileri ve Programlama": "11:6,2:5",
  Aşçılık: "26:8,14:6,23:7",
  "Pastacılık ve Ekmekçilik": "26:8,14:7,15:6,23:6",
  "Sivil Havacılık Kabin Hizmetleri": "27:8,9:7,22:6,23:5",
  "Turizm ve Otel İşletmeciliği": "27:8,9:6",
  "Ağız ve Diş Sağlığı": "14:7,4:6,5:6",
  "Ameliyathane Hizmetleri": "4:8,14:7,22:7",
  Anestezi: "4:8,22:8,3:6",
  Diyaliz: "4:7,5:7",
  Fizyoterapi: "5:6,23:6,14:5",
  "Elektrik ve Elektronik Teknolojisi": "10:7,14:6",
  "Harita ve Kadastro": "17:7,0:6,1:5",
  "İnşaat Teknolojisi": "17:7,0:6,14:5",
  "Kurumsal Bilişim Uzmanlığı": "11:5,12:5,2:5",
  "Muhasebe ve Vergi Uygulamaları": "20:8,12:5",
  "Tıbbi Dökümantasyon ve Sekreterlik": "8:5,20:5,7:5",
  "Yapay Zeka Operatörlüğü": "2:6,11:5,12:5",
  Radyoterapi: "4:7,22:6,3:5",
  "İlk ve Acil Yardım": "22:9,4:8,23:7",
  "Ortopedik Protez ve Ortez": "14:8,0:6,5:5",
  "Tıbbi Görüntüleme Teknikleri": "4:6,10:5,3:5",
};

export const SKREQ = Object.fromEntries(Object.entries(SKREQ_S).map(([n, s]) => [n, Object.fromEntries(s.split(",").map((x) => x.split(":").map(Number)))]));

// İlgi alanı (sihirbazdaki "Hangi alanlar ilgini çekiyor?") kuralları: bölüm adına göre alan kimlikleri
export const ALAN_KURAL = [
  [
    "sag",
    /Tıp|Tıbbi|Diş|Eczac|Hemşire|Fizyoterapi|Beslenme|Ebelik|Paramedik|Sağlık|Ameliyathane|Anestezi|Diyaliz|Radyoterapi|İlk ve Acil|Ortopedik|Görüntüleme|Biyomedikal|Psikoloji$/,
  ],
  ["muh", /Mühendisliği|Elektrik ve Elektronik Teknolojisi|Harita|İnşaat Teknolojisi|Biyomedikal Cihaz|Mimarlık$/],
  ["bil", /Bilgisayar|Yazılım|Yapay Zeka|Bilişim|Bilgi Güvenliği|Yönetim Bilişim|Dijital Oyun/],
  ["huk", /^Hukuk|Uluslararası İlişkiler|Siyaset|Kamu Yönetimi/],
  [
    "isl",
    /^İşletme$|İşletme Mühendisliği|İktisat|Finans|Muhasebe|Pazarlama|İnsan Kaynakları|Uluslararası Ticaret|Aktüerya|Sağlık Yönetimi|Yönetim Bilişim|Endüstri/,
  ],
  ["egt", /Öğretmenliği|Rehberlik/],
  ["san", /Mimarlık|Görsel İletişim|Dijital Oyun|Radyo, Televizyon|Arkeoloji ve Sanat|Müzik/],
  ["tur", /Gastronomi|Turizm|Rekreasyon|Aşçılık|Pastacılık|Sivil Havacılık/],
  ["ilt", /Halkla İlişkiler|Radyo, Televizyon|Görsel İletişim|Yeni Medya|Mütercim|Türk Dili/],
  ["spo", /Egzersiz ve Spor|Rekreasyon|Fizyoterapi/],
  ["bilm", /^Fizik|^Kimya|Matematik ve Bilgisayar|İstatistik ve Bilgisayar|Moleküler Biyoloji|Aktüerya|^Psikoloji$/],
];
export const ALAN_BONUS = 12;

// Evet/Hayır eleme soru grupları: yalnızca bölümün hangi gruba girdiği (sorular tarayıcıdadır). Sıra önemli: ilk eşleşen grup alınır.
export const ELEME_GRUP = [
  ["ogr", (p) => /Öğretmenliği$/.test(p.n)],
  [
    "sag",
    (p) =>
      /^(Hemşirelik|Ebelik|Paramedik)/.test(p.n) ||
      (p.l == "O" && /Ağız|Ameliyathane|Anestezi|Diyaliz|Fizyoterapi|Radyoterapi|İlk ve Acil|Ortopedik|Tıbbi Görüntüleme/.test(p.n)),
  ],
  ["mut", (p) => /Aşçılık|Pastacılık|Gastronomi/.test(p.n)],
  ["tur", (p) => /Turizm|Sivil Havacılık|Rekreasyon/.test(p.n)],
  ["otek", (p) => p.l == "O"],
  ["bil", (p) => /^(Bilgisayar|Yazılım|Yapay Zeka|Bilişim Sistemleri|Bilgi Güvenliği|Yönetim Bilişim)/.test(p.n)],
  ["elk", (p) => /^(Elektrik|Elektronik|Enerji|Mekatronik|Biyomedikal)/.test(p.n)],
  ["mak", (p) => /^(Makine|İnşaat)/.test(p.n)],
  ["end", (p) => /^(Endüstri|İşletme Mü)/.test(p.n)],
  ["mim", (p) => /Mimarlık$/.test(p.n)],
  ["huk", (p) => /^Hukuk/.test(p.n)],
  ["psi", (p) => /^(Psikoloji|Rehberlik)/.test(p.n)],
  ["bas", (p) => /^(Fizik|Kimya|Matematik ve|İstatistik ve|Aktüerya|Moleküler)/.test(p.n)],
  ["hum", (p) => /^(Arkeoloji|Türk Dili)/.test(p.n)],
  ["mut2", (p) => /Mütercim/.test(p.n)],
  ["tip", (p) => /^(Tıp|Diş Hekimliği|Eczacılık)$/.test(p.n)],
  ["fiz", (p) => /^(Fizyoterapi ve|Beslenme|Egzersiz)/.test(p.n)],
  ["fin", (p) => /^(Finans|Muhasebe ve Finans|İktisat)/.test(p.n)],
  ["isl", (p) => /^(İşletme$|Pazarlama|İnsan Kaynakları|Uluslararası Ticaret|Sağlık Yönetimi)/.test(p.n)],
  ["sos", (p) => /^(Uluslararası İlişkiler|Siyaset|Kamu Yönetimi)/.test(p.n)],
  ["med", (p) => /^(Halkla İlişkiler|Radyo, Televizyon|Görsel İletişim|Yeni Medya)/.test(p.n)],
  ["oyn", (p) => /^Dijital Oyun/.test(p.n)],
];

// 8 ikili soru: [A seçeneği [[boyut, ağırlık]...], B seçeneği [[boyut, ağırlık]...]]
export const IKILI_AGIRLIK = [
  [
    [
      [5, 3],
      [3, 1],
      [0, 1],
    ],
    [
      [2, 2],
      [6, 2],
      [9, 1],
    ],
  ],
  [
    [
      [0, 2],
      [7, 2],
      [12, 1],
    ],
    [
      [2, 2],
      [11, 2],
      [9, 1],
    ],
  ],
  [
    [
      [12, 3],
      [6, 1],
    ],
    [
      [1, 3],
      [4, 1],
    ],
  ],
  [
    [
      [5, 3],
      [12, 1],
    ],
    [
      [10, 3],
      [13, 2],
    ],
  ],
  [
    [
      [4, 3],
      [11, 1],
    ],
    [
      [7, 3],
      [0, 1],
      [3, 1],
    ],
  ],
  [
    [
      [8, 3],
      [6, 1],
    ],
    [[12, 2]],
  ],
  [
    [
      [7, 2],
      [4, 1],
      [12, 1],
    ],
    [
      [9, 3],
      [2, 1],
      [6, 1],
    ],
  ],
  [
    [
      [6, 3],
      [1, 1],
    ],
    [
      [5, 2],
      [12, 1],
      [0, 1],
    ],
  ],
];
// Zamanın nasıl geçtiğini anlamadığın işler (düz sıra): [ilgi boyutları, {yetenek: ağırlık}]
export const SECIM_AGIRLIK = [
  [[5, 0], { 2: 2, 11: 2 }],
  [[5, 3], { 10: 2, 14: 1 }],
  [[3, 0], { 0: 1, 2: 1, 10: 1 }],
  [[0, 12], { 1: 1, 12: 2 }],
  [[0], { 1: 2, 2: 1 }],
  [[7], { 13: 2 }],
  [[7], { 3: 1, 13: 1 }],
  [[12, 0], { 20: 2 }],
  [[2, 13], { 4: 1, 5: 2 }],
  [[2, 13], { 4: 1, 22: 2 }],
  [[7], { 3: 2, 4: 1 }],
  [[2], { 5: 2 }],
  [[1], { 15: 2 }],
  [[1, 3], { 0: 2, 15: 2 }],
  [[1, 5], { 16: 2, 25: 1 }],
  [[1], { 24: 2, 25: 1 }],
  [[6], { 19: 2 }],
  [[6, 9], { 18: 2 }],
  [[2], { 27: 2 }],
  [[3, 1], { 14: 1, 26: 2 }],
  [[11, 4], { 6: 2 }],
  [[4], { 7: 2, 8: 2 }],
  [[4, 2], { 9: 2 }],
  [[2, 11], { 5: 1, 21: 2 }],
  [[13, 10], { 17: 1, 23: 2 }],
  [[3], { 10: 1, 14: 3 }],
  [[12], {}],
  [[8, 7], {}],
];
// Seçim grupları: [grup adı, düz sıradaki seçenek numaraları]
export const SECIM_GRUPLARI = [
  ["Bilgisayar ve teknik", [0, 1, 2, 3]],
  ["Sayı ve bilim", [4, 5, 6, 7]],
  ["Sağlık ve insan", [8, 9, 10, 11]],
  ["Yaratıcılık ve medya", [12, 13, 14, 15]],
  ["İş ve hizmet", [16, 17, 18, 19]],
  ["Dil, hukuk ve toplum", [20, 21, 22, 23]],
  ["Çalışma tarzı", [24, 25, 26, 27]],
];
// Kaçındıkların: [kaçınılan boyutlar, {yetenek: ağırlık}]
export const KACIN_AGIRLIK = [
  [[], { 4: -3, 22: -1 }],
  [[0], { 1: -3, 12: -1, 20: -1 }],
  [[11], { 6: -2, 25: -3 }],
  [[4], { 7: -3, 8: -2 }],
  [[10], { 17: -3 }],
  [[5], { 2: -1, 11: -2 }],
  [[8], { 3: -3 }],
  [[13], { 23: -3 }],
  [[6], { 19: -3 }],
  [[2], { 5: -2, 21: -2 }],
  [[9], { 18: -2 }],
];
// Detay soruları: m = çoklu seçim (seçenek başına [[boyut, ağırlık]...]), r = satırlı (satır boyutları ve seçenek ağırlıkları W), e = yalnızca bilgi
export const DETAY_AGIRLIK = [
  {
    m: 1,
    o: [
      [[0, 2]],
      [
        [0, 2],
        [7, 1],
      ],
      [[7, 2]],
      [[4, 2]],
      [[4, 2]],
      [
        [4, 1],
        [11, 1],
      ],
      [[5, 2]],
      [[1, 2]],
      [[13, 2]],
    ],
  },
  { r: [0, 4, 1, 3], W: [3, 0, -2] },
  { r: [11, 8, 13, 2, 12], W: [3, 0, -2] },
  {
    m: 1,
    o: [
      [
        [12, 1],
        [5, 1],
      ],
      [
        [2, 2],
        [12, 1],
      ],
      [
        [2, 2],
        [11, 1],
      ],
      [
        [7, 2],
        [3, 1],
      ],
      [
        [10, 2],
        [13, 1],
      ],
      [
        [2, 2],
        [9, 1],
      ],
      [
        [1, 2],
        [11, 1],
      ],
    ],
  },
  { e: 1 },
];

// İnce ayrım soruları: soru başına seçeneklerin {yetenek: ağırlık} tabloları
export const INCE_AGIRLIK = [
  [
    { 11: 1, 15: 2 },
    { 2: 3, 11: 2 },
    { 1: 2, 2: 1, 12: 3 },
    { 10: 3, 14: 1 },
    { 2: 2, 11: 1 },
  ],
  [
    { 0: 2, 17: 3 },
    { 0: 2, 14: 2 },
    { 1: 1, 10: 3 },
    { 12: 2, 18: 3 },
  ],
  [{ 5: 3 }, { 5: 1, 23: 3 }, { 4: 1, 10: 2 }, { 3: 1, 13: 3 }, { 4: 2, 14: 1, 22: 3 }],
  [{ 11: 3 }, {}, { 11: -3 }],
  [{ 1: 3 }, {}, { 1: -3 }],
  [{ 10: 3 }, {}, { 10: -3 }],
  [{ 0: 3 }, {}, { 0: -3 }],
  [{ 4: 3 }, {}, { 4: -3 }],
  [{ 3: 3 }, {}, { 3: -3 }],
  [{ 22: 3 }, {}, { 22: -3 }],
  [{ 14: 3 }, {}, { 14: -3 }],
  [{ 5: 3 }, {}, { 5: -3 }],
  [{ 6: 3 }, {}, { 6: -3 }],
  [{ 7: 3 }, {}, { 7: -3 }],
  [{ 9: 3 }, {}, { 9: -3 }],
  [{ 13: 3 }, {}, { 13: -3 }],
  [{ 12: 3 }, {}, { 12: -3 }],
  [{ 20: 3 }, {}, { 20: -3 }],
  [{ 18: 3 }, {}, { 18: -3 }],
  [{ 19: 3 }, {}, { 19: -3 }],
  [{ 21: 3 }, {}, { 21: -3 }],
  [{ 17: 3 }, {}, { 17: -3 }],
  [{ 23: 3 }, {}, { 23: -3 }],
  [{ 15: 3 }, {}, { 15: -3 }],
  [{ 16: 3 }, {}, { 16: -3 }],
  [{ 25: 3 }, {}, { 25: -3 }],
  [{ 26: 3 }, {}, { 26: -3 }],
  [{ 27: 3 }, {}, { 27: -3 }],
  [{ 24: 3 }, {}, { 24: -3 }],
  [{ 8: 3 }, {}, { 8: -3 }],
];
// Senaryo soruları (aynı biçim)
export const SENARYO_AGIRLIK = [
  [{ 18: 3, 20: 1 }, { 16: 2, 25: 1 }, { 17: 2 }, {}],
  [{ 5: 3 }, { 8: 1, 21: 2 }, { 6: 3 }, {}],
  [{ 10: 3, 14: 1 }, { 2: 1, 10: 1 }, {}],
  [{ 2: 1, 11: 3 }, { 11: -1 }, { 11: -3 }],
  [{ 19: 1, 21: 1, 25: 2 }, { 21: 1 }, { 25: -3 }],
  [{ 18: 2, 22: 2 }, { 22: 3 }, { 22: -3 }],
  [{ 15: 3 }, { 24: 3 }, { 16: 3, 25: 1 }, {}],
  [{ 15: 3 }, { 0: 3 }, {}],
  [{ 7: 3 }, { 7: 1, 8: 1 }, { 7: -3 }],
  [{ 6: 3, 19: 1 }, { 5: 1, 6: 1 }, { 6: -3 }],
  [{ 8: 3 }, { 8: -1 }, { 8: -3 }],
  [{ 9: 3 }, {}, { 9: -3 }],
  [{ 12: 1, 13: 3 }, { 12: 1 }, { 13: -3 }],
  [{ 12: 3 }, { 12: -2 }, { 12: -3 }],
  [{ 20: 3 }, {}, { 20: -3 }],
  [{ 5: 1, 21: 3 }, {}, { 21: -3 }],
  [{ 4: 1, 22: 3 }, {}, { 4: -2, 22: -3 }],
  [{ 4: 3 }, {}, { 4: -3 }],
  [{ 14: 3 }, {}, { 14: -3 }],
  [{ 17: 3, 23: 1 }, {}, { 17: -3 }],
  [{ 23: 3 }, {}, { 23: -3 }],
  [{ 18: 1, 26: 3 }, {}, { 26: -3 }],
  [{ 5: 1, 27: 3 }, {}, { 27: -3 }],
  [{ 19: 3, 25: 1 }, {}, { 19: -3 }],
  [{ 18: 3 }, {}, { 18: -3 }],
  [{ 0: 3 }, {}, { 0: -3 }],
  [{ 1: 3, 2: 1 }, {}, { 1: -3 }],
  [{ 3: 3 }, {}, { 3: -3 }],
  [{ 25: 3 }, {}, { 25: -3 }],
];

// Ortam (bağlam) soruları: [kimlik, aile bölümleri, seçenek başına öne çıkan bölümler, en az aile üyesi]
export const BAGLAM = [
  [
    "saglik",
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
      ["Ebelik"],
      ["Hemşirelik"],
      ["Diyaliz"],
      ["Paramedik", "İlk ve Acil Yardım"],
      ["Ameliyathane Hizmetleri", "Anestezi"],
      ["Fizyoterapi ve Rehabilitasyon", "Fizyoterapi", "Egzersiz ve Spor Bilimleri", "Ortopedik Protez ve Ortez"],
      ["Tıbbi Görüntüleme Teknikleri", "Radyoterapi"],
      ["Ağız ve Diş Sağlığı", "Diş Hekimliği"],
      ["Tıp"],
      ["Tıbbi Dökümantasyon ve Sekreterlik", "Sağlık Yönetimi"],
    ],
    3,
  ],
  [
    "bilisim",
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
      ["Yazılım Mühendisliği", "Bilgisayar Mühendisliği", "Bilgisayar Programcılığı", "Bilgisayar Teknolojileri ve Programlama"],
      ["Yapay Zeka Mühendisliği", "İstatistik ve Bilgisayar Bilimleri", "Matematik ve Bilgisayar Bilimleri"],
      ["Yapay Zeka Operatörlüğü"],
      ["Bilgi Güvenliği Teknolojisi", "Bilişim Güvenliği Teknolojisi"],
      ["Kurumsal Bilişim Uzmanlığı", "Bilişim Sistemleri ve Teknolojileri"],
      ["Yönetim Bilişim Sistemleri", "Bilişim Sistemleri Mühendisliği"],
      ["Dijital Oyun Tasarımı"],
      ["Bilgisayar ve Öğretim Teknolojileri Öğretmenliği"],
    ],
    3,
  ],
  [
    "dil",
    ["Türk Dili ve Edebiyatı", "İngilizce Mütercim-Tercümanlık", "İngilizce Öğretmenliği", "Türkçe Öğretmenliği", "Sosyal Bilgiler Öğretmenliği"],
    [["Türk Dili ve Edebiyatı"], ["İngilizce Mütercim-Tercümanlık"], ["İngilizce Öğretmenliği"], ["Türkçe Öğretmenliği"], ["Sosyal Bilgiler Öğretmenliği"]],
    3,
  ],
  [
    "hukuk",
    ["Hukuk", "Siyaset Bilimi", "Uluslararası İlişkiler", "Kamu Yönetimi"],
    [["Hukuk"], ["Siyaset Bilimi"], ["Uluslararası İlişkiler"], ["Kamu Yönetimi"]],
    3,
  ],
  [
    "isletme",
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
      ["Pazarlama"],
      ["İnsan Kaynakları Yönetimi"],
      ["Uluslararası Ticaret ve İşletmecilik"],
      ["Finans, Bankacılık ve Sigortacılık"],
      ["Muhasebe ve Finans Yönetimi", "Muhasebe ve Vergi Uygulamaları"],
      ["İktisat"],
      ["Aktüerya Bilimleri"],
      ["Endüstri Mühendisliği", "İşletme Mühendisliği"],
      ["İşletme"],
    ],
    3,
  ],
  [
    "tasarim",
    ["Mimarlık", "İç Mimarlık", "Görsel İletişim Tasarımı", "Dijital Oyun Tasarımı"],
    [["Mimarlık"], ["İç Mimarlık"], ["Görsel İletişim Tasarımı"], ["Dijital Oyun Tasarımı"]],
    2,
  ],
  [
    "muhendislik",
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
      ["İnşaat Mühendisliği", "İnşaat Teknolojisi"],
      ["Harita ve Kadastro"],
      ["Makine Mühendisliği"],
      ["Mekatronik Mühendisliği"],
      ["Elektrik ve Elektronik Mühendisliği", "Elektrik ve Elektronik Teknolojisi"],
      ["Elektronik ve Haberleşme Mühendisliği"],
      ["Elektrik ve Yenilenebilir Enerji Mühendisliği"],
      ["Enerji Sistemleri Mühendisliği"],
      ["Endüstri Mühendisliği", "İşletme Mühendisliği"],
      ["Biyomedikal Mühendisliği", "Biyomedikal Cihaz Teknolojisi"],
    ],
    3,
  ],
  [
    "egitim",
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
      ["Okul Öncesi Öğretmenliği"],
      ["Sınıf Öğretmenliği"],
      ["Özel Eğitim Öğretmenliği"],
      ["Türkçe Öğretmenliği"],
      ["İlköğretim Matematik Öğretmenliği"],
      ["İngilizce Öğretmenliği"],
      ["Müzik Öğretmenliği"],
      ["Bilgisayar ve Öğretim Teknolojileri Öğretmenliği"],
      ["Sosyal Bilgiler Öğretmenliği"],
    ],
    3,
  ],
  [
    "turizm",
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
      ["Aşçılık"],
      ["Gastronomi ve Mutfak Sanatları"],
      ["Pastacılık ve Ekmekçilik"],
      ["Sivil Havacılık Kabin Hizmetleri"],
      ["Turizm ve Otel İşletmeciliği"],
      ["Turizm İşletmeciliği"],
      ["Rekreasyon"],
    ],
    3,
  ],
  [
    "fen",
    ["Fizik", "Kimya", "Moleküler Biyoloji ve Genetik", "Matematik ve Bilgisayar Bilimleri", "İstatistik ve Bilgisayar Bilimleri", "Aktüerya Bilimleri"],
    [
      ["Fizik"],
      ["Kimya"],
      ["Moleküler Biyoloji ve Genetik"],
      ["Matematik ve Bilgisayar Bilimleri"],
      ["İstatistik ve Bilgisayar Bilimleri"],
      ["Aktüerya Bilimleri"],
    ],
    3,
  ],
  [
    "psiko",
    ["Psikoloji", "Rehberlik ve Psikolojik Danışmanlık", "Özel Eğitim Öğretmenliği", "Okul Öncesi Öğretmenliği"],
    [["Psikoloji"], ["Rehberlik ve Psikolojik Danışmanlık"], ["Özel Eğitim Öğretmenliği"], ["Okul Öncesi Öğretmenliği"]],
    2,
  ],
];
export const CQCORE = { saglik: 2, bilisim: 5, dil: 4, hukuk: 4, isletme: 6, tasarim: 1, muhendislik: 0, egitim: 2, turizm: 3, fen: 7, psiko: 2 };

// Yetenek -> ilişkili ilgi boyutları (boyut gizlenmişse o yetenek sorulmaz)
export const YETENEK_BOYUT_ESLESMESI = {
  0: [3],
  1: [0],
  2: [0, 5],
  3: [7],
  4: [2],
  5: [2],
  6: [11],
  7: [4],
  8: [4],
  9: [4],
  10: [5, 3],
  11: [5],
  12: [0, 12],
  13: [7],
  14: [3],
  15: [1],
  16: [1],
  17: [10],
  18: [6],
  19: [6],
  20: [12, 0],
  21: [2],
  22: [2],
  23: [13],
  24: [1],
  25: [11],
  26: [3],
  27: [2],
};
export const FQFAM = { 0: [5], 1: [0], 2: [2] };
// Çekirdek yetenek kapısında sorusu olan boyutlar
export const CEKIRDEK_SORULU = [0, 1, 2, 3, 4, 5, 6, 7, 12];
// Alan seçimi -> sihirbaz seçim grupları (adım uyarlaması)
export const FIELD_GRP = {
  sag: ["Sağlık ve insan"],
  muh: ["Bilgisayar ve teknik", "Sayı ve bilim"],
  bil: ["Bilgisayar ve teknik"],
  huk: ["Dil, hukuk ve toplum"],
  isl: ["İş ve hizmet"],
  egt: ["Dil, hukuk ve toplum"],
  san: ["Yaratıcılık ve medya"],
  tur: ["İş ve hizmet"],
  ilt: ["Yaratıcılık ve medya", "Dil, hukuk ve toplum"],
  spo: ["Çalışma tarzı", "Sağlık ve insan"],
  bilm: ["Sayı ve bilim"],
};
export const ALAN_KIMLIKLERI = ["sag", "muh", "bil", "huk", "isl", "egt", "san", "tur", "ilt", "spo", "bilm"];
