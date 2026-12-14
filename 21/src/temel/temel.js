const BOYUTLAR = [
  "Sayısal-analitik düşünme",
  "Yaratıcılık-tasarım",
  "İnsanlarla çalışma-yardım",
  "Uygulama-elle çalışma",
  "Okuma-yazma-dil",
  "Teknoloji-yazılım",
  "Girişimcilik-yönetim",
  "Bilim-araştırma",
  "Ders yoğunluğuna-strese dayanıklılık",
  "Ekip çalışması",
  "Saha-dışarıda çalışma",
  "Topluluk önünde konuşma-sunum",
  "Detaycılık-hassasiyet",
  "Fiziksel dayanıklılık",
];

// ad|seviye(L/O)|14 boyut (sıra D ile aynı)|bayrak: y=yetenek, k=T.C. kabul edilmez, s=KKTC kabul edilmez, f=yalnızca yabancı
const PROGRAMLAR = `Bilgisayar Mühendisliği|L|94242935761381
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
Tıbbi Görüntüleme Teknikleri|O|42663414882478`
  .split("\n")
  .map((l) => {
    const [a, b, c, f] = l.split("|");
    return { n: a, l: b, v: [...c].map(Number), f: f || "", id: a + b };
  });

const byId = (i) => document.getElementById(i),
  htmlKacis = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

// Sunucunun bilerek verdiği kesin ret kodları: bunlarda yeniden denemek ya da yapay zekâsız devam etmek anlamsızdır, hata olduğu gibi gösterilir.
const SUNUCU_RED_KODLARI = ["limit", "daily", "token", "captcha"];

const bolumAdi = (p) => p.n + (p.l == "O" ? " (ön lisans)" : "");

[...PROGRAMLAR]
  .sort((a, b) => a.n.localeCompare(b.n, "tr"))
  .forEach((p) => {
    const o = document.createElement("option");
    o.value = p.id;
    o.textContent = bolumAdi(p);
    ["d", "d2"].forEach((k) => byId(k).appendChild(o.cloneNode(true)));
  });

const uyrukaUygun = (p, u) => (u == "TC" ? !/[kf]/.test(p.f) : u.startsWith("KKTC") ? !/[sf]/.test(p.f) : true);

const BOYUT_TURLERI = "YIIIYIIITTTTYT"; // Y yetenek (eksik cezalanır, fazlası sorun değil), I ilgi (iki yönlü yakınlık), T çalışma koşulu toleransı (puana girmez, uyarı olarak gösterilir)

const tirnakTemizle = (x) => String(x).replace(/"{3,}/g, '"');

export { bolumAdi, BOYUT_TURLERI, BOYUTLAR, byId, htmlKacis, PROGRAMLAR, SUNUCU_RED_KODLARI, tirnakTemizle, uyrukaUygun };
