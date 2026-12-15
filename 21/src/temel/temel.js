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

// ad|seviye(L/O)|bayrak: y=yetenek, k=T.C. kabul edilmez, s=KKTC kabul edilmez, f=yalnızca yabancı
// Bölümlerin 14 boyutlu profilleri tarayıcıda YOKTUR; puanlama sunucuda yapılır (sunucu/veri.js).
const PROGRAMLAR = `Bilgisayar Mühendisliği|L
Yazılım Mühendisliği|L
Yapay Zeka Mühendisliği|L
Bilişim Sistemleri Mühendisliği|L
Bilişim Sistemleri ve Teknolojileri|L
Bilgi Güvenliği Teknolojisi|L
Elektrik ve Elektronik Mühendisliği|L
Elektronik ve Haberleşme Mühendisliği|L
Elektrik ve Yenilenebilir Enerji Mühendisliği|L|k
Enerji Sistemleri Mühendisliği|L
Makine Mühendisliği|L
Mekatronik Mühendisliği|L
İnşaat Mühendisliği|L
Endüstri Mühendisliği|L
İşletme Mühendisliği|L
Biyomedikal Mühendisliği|L
Mimarlık|L
İç Mimarlık|L
Hukuk|L
Psikoloji|L
Rehberlik ve Psikolojik Danışmanlık|L
Fizik|L
Kimya|L
Matematik ve Bilgisayar Bilimleri|L
İstatistik ve Bilgisayar Bilimleri|L
Aktüerya Bilimleri|L
Moleküler Biyoloji ve Genetik|L
Arkeoloji ve Sanat Tarihi|L
İngilizce Mütercim-Tercümanlık|L
Türk Dili ve Edebiyatı|L
Tıp|L
Diş Hekimliği|L
Eczacılık|L
Hemşirelik|L
Fizyoterapi ve Rehabilitasyon|L
Beslenme ve Diyetetik|L
Ebelik|L|k
Paramedik|L|k
Egzersiz ve Spor Bilimleri|L
Sağlık Yönetimi|L
İşletme|L
İktisat|L
Finans, Bankacılık ve Sigortacılık|L
Muhasebe ve Finans Yönetimi|L
Pazarlama|L
İnsan Kaynakları Yönetimi|L
Uluslararası İlişkiler|L
Siyaset Bilimi|L
Kamu Yönetimi|L
Uluslararası Ticaret ve İşletmecilik|L
Yönetim Bilişim Sistemleri|L
Halkla İlişkiler ve Reklamcılık|L
Radyo, Televizyon ve Sinema|L
Görsel İletişim Tasarımı|L
Dijital Oyun Tasarımı|L
Yeni Medya ve İletişim|L
Gastronomi ve Mutfak Sanatları|L
Turizm İşletmeciliği|L
Rekreasyon|L|y
Okul Öncesi Öğretmenliği|L
Sınıf Öğretmenliği|L|s
Özel Eğitim Öğretmenliği|L
İngilizce Öğretmenliği|L
Türkçe Öğretmenliği|L
İlköğretim Matematik Öğretmenliği|L
Müzik Öğretmenliği|L|y
Bilgisayar ve Öğretim Teknolojileri Öğretmenliği|L
Sosyal Bilgiler Öğretmenliği|L|k
Bilgisayar Programcılığı|O
Bilişim Güvenliği Teknolojisi|O|k
Biyomedikal Cihaz Teknolojisi|O|k
Bilgisayar Teknolojileri ve Programlama|O|f
Aşçılık|O
Pastacılık ve Ekmekçilik|O
Sivil Havacılık Kabin Hizmetleri|O
Turizm ve Otel İşletmeciliği|O
Ağız ve Diş Sağlığı|O
Ameliyathane Hizmetleri|O
Anestezi|O
Diyaliz|O
Fizyoterapi|O
Elektrik ve Elektronik Teknolojisi|O|k
Harita ve Kadastro|O|k
İnşaat Teknolojisi|O
Kurumsal Bilişim Uzmanlığı|O|k
Muhasebe ve Vergi Uygulamaları|O|k
Tıbbi Dökümantasyon ve Sekreterlik|O|k
Yapay Zeka Operatörlüğü|O|k
Radyoterapi|O
İlk ve Acil Yardım|O
Ortopedik Protez ve Ortez|O
Tıbbi Görüntüleme Teknikleri|O`
  .split("\n")
  .map((l) => {
    const [a, b, f] = l.split("|");
    return { n: a, l: b, f: f || "", id: a + b };
  });

const byId = (i) => document.getElementById(i),
  htmlKacis = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

// Sunucunun bilerek verdiği kesin ret kodları: bunlarda yeniden denemek ya da yapay zekâsız devam etmek anlamsızdır, hata olduğu gibi gösterilir.
const SUNUCU_RED_KODLARI = ["limit", "daily", "token", "captcha", "puan_limit"];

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
