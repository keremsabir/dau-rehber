// DAÜ'nün resmi program sayfaları. Her satır: Program adı|L veya O|dil/varyant (tek sayfa varsa boş)|adresin "https://www.emu.edu.tr/tr/programlar/" sonrası.
// Adresler okulun fakülte/yüksekokul "Programlar" sayfalarından alındı (Aralık 2026). Yeni program eklenince buraya da satır ekle: tests/baglanti.test.js eksik programı yakalar.
// Dil/varyant sütunu veri/yerlestirme.csv'deki "Dil/varyant" ile aynı yazılır; böylece Türkçe ve İngilizce programın sayfaları ayrı gösterilir.
const TEMEL = "https://www.emu.edu.tr/tr/programlar/";

const SAYFALAR_RAW = `Bilgisayar Mühendisliği|L|Türkçe|bilgisayar-muhendisligi-lisans-programi-turkce/906
Bilgisayar Mühendisliği|L|İngilizce|bilgisayar-muhendisligi-lisans-programi/907
Yazılım Mühendisliği|L||yazilim-muhendisligi-lisans-programi/896
Yapay Zeka Mühendisliği|L||yapay-zeka-muhendisligi-lisans-programi/1760
Bilişim Sistemleri Mühendisliği|L||bilisim-sistemleri-muhendisligi-lisans-programi/905
Bilişim Sistemleri ve Teknolojileri|L|Türkçe|bilisim-sistemleri-ve-teknolojileri-turkce/1648
Bilişim Sistemleri ve Teknolojileri|L|İngilizce|bilisim-sistemleri-ve-teknolojileri-lisans-programi/925
Bilgi Güvenliği Teknolojisi|L||bilgi-guvenligi-teknolojisi-lisans-programi/1813
Elektrik ve Elektronik Mühendisliği|L||elektrik-ve-elektronik-muhendisligi-lisans-programi/904
Elektronik ve Haberleşme Mühendisliği|L||elektronik-ve-haberlesme-muhendisligi-lisans-programi/1532
Elektrik ve Yenilenebilir Enerji Mühendisliği|L||elektrik-ve-yenilenebilir-enerji-muhendisligi-lisans-programi/1794
Enerji Sistemleri Mühendisliği|L||enerji-sistemleri-muhendisligi-programi/1793
Makine Mühendisliği|L||makine-muhendisligi-lisans-programi/899
Mekatronik Mühendisliği|L||mekatronik-muhendisligi-lisans-programi/897
İnşaat Mühendisliği|L|Türkçe|insaat-muhendisligi-lisans-programi-turkce/901
İnşaat Mühendisliği|L|İngilizce|insaat-muhendisligi-lisans-programi/902
Endüstri Mühendisliği|L||endustri-muhendisligi-lisans-programi/903
İşletme Mühendisliği|L||isletme-muhendisligi-lisans-programi/900
Biyomedikal Mühendisliği|L||biyomedikal-muhendisligi-lisans-programi/1531
Mimarlık|L||mimarlik-lisans-programi/880
İç Mimarlık|L|Türkçe|ic-mimarlik-lisans-programi-turkce/881
İç Mimarlık|L|İngilizce|ic-mimarlik-lisans-programi/882
Hukuk|L||hukuk-lisans-programi-turkce/884
Psikoloji|L|Türkçe|psikoloji-turkce-lisans-programi/c/887
Psikoloji|L|İngilizce|psikoloji-lisans-programi/c/888
Rehberlik ve Psikolojik Danışmanlık|L||rehberlik-ve-psikolojik-danismanlik-lisans-programi-turkce/c/867
Fizik|L||fizik-lisans-programi/1629
Kimya|L||kimya-lisans-programi/1630
Matematik ve Bilgisayar Bilimleri|L||matematik-ve-bilgisayar-bilimleri-lisans-programi/c/892
İstatistik ve Bilgisayar Bilimleri|L||istatistik-ve-bilgisayar-bilimleri-lisans-programi/1720
Aktüerya Bilimleri|L||aktuerya-bilimleri-lisans-programi/1534
Moleküler Biyoloji ve Genetik|L||molekuler-biyoloji-ve-genetik-lisans-programi/c/891
Arkeoloji ve Sanat Tarihi|L||arkeoloji-ve-sanat-tarihi-lisans-programi/895
İngilizce Mütercim-Tercümanlık|L||ingilizce-mutercim-tercumanlik-lisans-programi/890
Türk Dili ve Edebiyatı|L||turk-dili-ve-edebiyati-lisans-programi-turkce/c/885
Tıp|L||tip-lisans-programi/873
Diş Hekimliği|L||dis-hekimligi-saglik-bilimleri-universitesi-ile-ortak-program/1587
Eczacılık|L||eczacilik-bpharm-lisans-programi/814
Hemşirelik|L|Türkçe|hemsirelik-lisans-programi-turkce/816
Hemşirelik|L|İngilizce|hemsirelik-lisans-programi-ingilizce/1515
Fizyoterapi ve Rehabilitasyon|L|Türkçe|fizyoterapi-ve-rehabilitasyon-lisans-programi-turkce/817
Fizyoterapi ve Rehabilitasyon|L|İngilizce|fizyoterapi-ve-rehabilitasyon-lisans-programi/1476
Beslenme ve Diyetetik|L|Türkçe|beslenme-ve-diyetetik-lisans-programi-turkce/818
Beslenme ve Diyetetik|L|İngilizce|beslenme-ve-diyetetik-lisans-programi/1475
Ebelik|L||ebelik-bolumu-lisans-programi/1764
Paramedik|L||paramedik-lisans-programi-turkce/1762
Egzersiz ve Spor Bilimleri|L||egzersiz-ve-spor-bilimleri-lisans-programi-turkce/815
Sağlık Yönetimi|L||saglik-yonetimi-lisans-programi-turkce/812
İşletme|L|Türkçe|isletme-lisans-programi-turkce/918
İşletme|L|İngilizce|isletme-lisans-programi/919
İktisat|L||ekonomi-lisans-programi/921
Finans, Bankacılık ve Sigortacılık|L|Bankacılık ve Sigortacılık İngilizce|bankacilik-ve-sigortacilik-lisans-programi/922
Finans, Bankacılık ve Sigortacılık|L|Finans ve Bankacılık İngilizce|finans-ve-bankacilik-lisans-programi/923
Muhasebe ve Finans Yönetimi|L||muhasebe-ve-finans-yonetimi-lisans-programi/1649
Pazarlama|L||pazarlama-lisans-programi/916
İnsan Kaynakları Yönetimi|L||insan-kaynaklari-yonetimi-lisans-programi/920
Uluslararası İlişkiler|L||uluslararasi-iliskiler-lisans-programi/912
Siyaset Bilimi|L||siyaset-bilimi-lisans-programi/915
Kamu Yönetimi|L||kamu-yonetimi-lisans-programi/917
Uluslararası Ticaret ve İşletmecilik|L|Türkçe|uluslararasi-ticaret-ve-isletmecilik-lisans-programi-turkce/910
Uluslararası Ticaret ve İşletmecilik|L|İngilizce|uluslararasi-ticaret-ve-isletmecilik-lisans-programi/1125
Yönetim Bilişim Sistemleri|L||yonetim-bilisim-sistemleri-lisans-programi/908
Halkla İlişkiler ve Reklamcılık|L|Türkçe|halkla-iliskiler-ve-reklamcilik-lisans-programi-turkce/c/876
Halkla İlişkiler ve Reklamcılık|L|İngilizce|halkla-iliskiler-ve-reklamcilik-lisans-programi/c/875
Radyo, Televizyon ve Sinema|L|Türkçe|radyo-televizyon-ve-sinema-programi-turkce/874
Radyo, Televizyon ve Sinema|L|İngilizce|radyo-televizyon-ve-sinema/872
Görsel İletişim Tasarımı|L||gorsel-iletisim-tasarimi-lisans-programi/878
Dijital Oyun Tasarımı|L||dijital-oyun-tasarimi-lisans-programi/1467
Yeni Medya ve İletişim|L|Türkçe|yeni-medya-ve-gazetecilik-lisans-programi-turkce/1508
Yeni Medya ve İletişim|L|İngilizce|yeni-medya-ve-gazetecilik-lisans-programi/1509
Gastronomi ve Mutfak Sanatları|L|Türkçe|gastronomi-ve-mutfak-sanatlari-turkce/1371
Gastronomi ve Mutfak Sanatları|L|İngilizce|gastronomi-ve-mutfak-sanatlari/1647
Turizm İşletmeciliği|L||turizm-isletmeciligi-lisans-programi/823
Rekreasyon|L||rekreasyon-lisans-programi/824
Okul Öncesi Öğretmenliği|L||okul-oncesi-ogretmenligi-lisans-programi-turkce/c/866
Sınıf Öğretmenliği|L||sinif-ogretmenligi-lisans-programi-turkce/c/826
Özel Eğitim Öğretmenliği|L||ozel-egitim-ogretmenligi-lisans-programi-turkce/1490
İngilizce Öğretmenliği|L||ingilizce-ogretmenligi-lisans-programi/c/868
Türkçe Öğretmenliği|L||turkce-ogretmenligi-lisans-programi/c/825
İlköğretim Matematik Öğretmenliği|L||ilkogretim-matematik-ogretmenligi-lisans-programi-turkce/c/869
Müzik Öğretmenliği|L||muzik-ogretmenligi-lisans-programi-turkce/c/865
Bilgisayar ve Öğretim Teknolojileri Öğretmenliği|L||bilgisayar-ve-ogretim-teknolojileri-ogretmenligi-lisans-programi/c/870
Bilgisayar Programcılığı|O||bilgisayar-programciligi-turkce/781
Bilgisayar Teknolojileri ve Programlama|O||bilgisayar-teknolojisi-ve-programlama/789
Bilişim Güvenliği Teknolojisi|O||bilisim-guvenligi-teknolojisi-onlisans-programi-turkce/1831
Kurumsal Bilişim Uzmanlığı|O||kurumsal-bilisim-uzmanligi-bolumu-on-lisans-turkce/1832
Yapay Zeka Operatörlüğü|O||yapay-zeka-operatorlugu-bolumu-on-lisans-turkce/1835
Biyomedikal Cihaz Teknolojisi|O||biyomedikal-cihaz-teknolojisi-on-lisans-programi-turkce/c/784
Elektrik ve Elektronik Teknolojisi|O||elektrik-ve-elektronik-teknolojisi-on-lisans-programi-turkce/788
Harita ve Kadastro|O||harita-ve-kadastro-on-lisans-programi-turkce/c/780
İnşaat Teknolojisi|O||insaat-teknolojisi-on-lisans-programi-turkce/c/787
Muhasebe ve Vergi Uygulamaları|O||muhasebe-ve-vergi-uygulamalari-on-lisans-programi-turkce/c/785
Tıbbi Dökümantasyon ve Sekreterlik|O||tibbi-dokumantasyon-ve-sekreterlik-on-lisans-programi-turkce/c/782
Aşçılık|O||ascilik-on-lisans-programi-turkce/c/778
Pastacılık ve Ekmekçilik|O||pastacilik-ve-ekmekcilik-on-lisans-programi-turkce/1576
Sivil Havacılık Kabin Hizmetleri|O||sivil-havacilik-kabin-hizmetleri-on-lisans-programi/1538
Turizm ve Otel İşletmeciliği|O||turizm-ve-otelcilik-agirlama-hizmetleri-on-lisans-programi/c/779
Ağız ve Diş Sağlığı|O||agiz-ve-dis-sagligi-on-lisans-programi-turkce/c/772
Ameliyathane Hizmetleri|O||ameliyathane-hizmetleri-turkce/c/1373
Anestezi|O||anestezi-on-lisans-programi-turkce/c/770
Diyaliz|O||diyaliz-on-lisans-programi-turkce/c/773
Fizyoterapi|O||fizyoterapi-teknikerligi-on-lisans-programi-turkce/c/774
İlk ve Acil Yardım|O||ilk-ve-acil-yardim-on-lisans-programi-turkce/c/771
Ortopedik Protez ve Ortez|O||ortopedik-protez-ve-ortez-on-lisans-programi-turkce/1575
Radyoterapi|O||radyoterapi-turkce/c/1374
Tıbbi Görüntüleme Teknikleri|O||tibbi-goruntuleme-teknikleri-on-lisans-programi-turkce/c/775`;

// Bilerek bağlantısız programlar (anahtar = program adı + L/O). Sosyal Bilgiler Öğretmenliği: Eğitim Fakültesi'nin güncel program listesinde ve yerleştirme tablosunda yok, sayfası doğrulanamadı.
const BAGLANTISIZ = ["Sosyal Bilgiler ÖğretmenliğiL"];

// Anahtar: program adı + L/O (INDIRIM_BILGISI ile aynı). Değer: [{ d: dil/varyant, yol }]
const DAU_SAYFALARI = {};
SAYFALAR_RAW.split("\n").forEach((satir) => {
  const [n, l, d, yol] = satir.split("|");
  (DAU_SAYFALARI[n + l] = DAU_SAYFALARI[n + l] || []).push({ d, yol });
});

// Bir programın DAÜ sayfaları: [{ d, adres }]. Adres her zaman okulun kendi alan adındadır.
const dauSayfalari = (q) => (DAU_SAYFALARI[q.n + q.l] || []).map((s) => ({ d: s.d, adres: TEMEL + s.yol }));

export { BAGLANTISIZ, DAU_SAYFALARI, dauSayfalari, TEMEL };
