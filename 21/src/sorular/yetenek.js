import { ZORUNLU_BOYUTLAR } from "./cekirdek.js";
import { liveEv, YETENEK_BOYUT_ESLESMESI } from "./soru-akisi.js";
import { oturumDurumu } from "../temel/durum.js";

// ===== 2. aşama: bölüme özel yetenekler ve ince ayrım soruları =====
// Genel 14 boyut aileyi bulur; bu yetenekler aynı ailedeki kardeş bölümleri (yazılım/donanım, tıp/diş, hukuk/kamu...) ayırır.
const YETENEKLER = [
  "Üç boyutlu / uzamsal düşünme",
  "Soyut matematik",
  "Mantık ve algoritma",
  "Çok bilgiyi ezberleme",
  "Kan, yara ve hastane ortamı",
  "İnsana sabır ve empati",
  "Tartışma ve savunma",
  "Çok metin okuma",
  "Yazılı anlatım",
  "Yabancı dil rahatlığı",
  "Devre ve donanım merakı",
  "Kod yazma sabrı",
  "Veri ve istatistik yorumlama",
  "Laboratuvar ve deney titizliği",
  "Hassas el becerisi",
  "Görsel estetik",
  "Hikâye ve medya üretimi",
  "Saha ve şantiye çalışması",
  "Yönetme ve organize etme",
  "Satış ve ikna",
  "Muhasebe ve finans titizliği",
  "Çocuklarla çalışma",
  "Stres altında hızlı karar",
  "Fiziksel dayanıklılık",
  "Müzik ve sanatsal performans",
  "Kamera ve sahne önü",
  "Mutfak ve yemek yapma",
  "Misafir ağırlama ve hizmet",
];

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

const SKREQ = Object.fromEntries(Object.entries(SKREQ_S).map(([n, s]) => [n, Object.fromEntries(s.split(",").map((x) => x.split(":").map(Number)))]));

// Soru: [metin, [[seçenek, {yetenek: ağırlık}], ...]]. L = 3 kademeli (rahatım/orta/zorlanırım), diğerleri seçmeli.
const ucSecenekliSoru = (q, s, a, b, c) => [
  q,
  [
    [a, { [s]: 3 }],
    [b, {}],
    [c, { [s]: -3 }],
  ],
];

const INCE_AYRIM_SORULARI = [
  [
    "Bir yazılım projesinde seni en çok ne heyecanlandırır?",
    [
      ["Ekranı ve kullanıcının gördüğü tasarımı kurmak", { 15: 2, 11: 1 }],
      ["Arka planda çalışan mantığı ve algoritmayı yazmak", { 2: 3, 11: 2 }],
      ["Veriden öğrenen, tahmin yapan sistemler kurmak", { 12: 3, 1: 2, 2: 1 }],
      ["Cihaz, devre ve sensör gibi donanımla uğraşmak", { 10: 3, 14: 1 }],
      ["Sistemleri korumak, açık aramak", { 2: 2, 11: 1 }],
    ],
  ],
  [
    "Mühendislikte hangisi sana daha yakın?",
    [
      ["Bina, köprü, yol gibi yapılar", { 0: 2, 17: 3 }],
      ["Makine ve mekanik sistemler", { 0: 2, 14: 2 }],
      ["Elektrik, elektronik ve haberleşme", { 10: 3, 1: 1 }],
      ["Üretimi ve süreçleri verimli hale getirmek", { 12: 2, 18: 3 }],
    ],
  ],
  [
    "Sağlıkta hangisi sana daha çok uyar?",
    [
      ["İnsanlarla konuşup onlara destek olmak", { 5: 3 }],
      ["Hareket ve egzersizle iyileştirmek", { 23: 3, 5: 1 }],
      ["Cihazlarla görüntüleme ve ölçüm yapmak", { 10: 2, 4: 1 }],
      ["İlaç ve laboratuvar çalışması", { 13: 3, 3: 1 }],
      ["Ameliyat ve acil müdahale", { 22: 3, 4: 2, 14: 1 }],
    ],
  ],
  ucSecenekliSoru("Kod hatasını saatlerce ayıklamaya sabrın?", 11, "Bulmaca gibi severim", "Gerekirse yaparım", "Çabuk sıkılırım"),
  ucSecenekliSoru("Soyut matematikle (ispat, denklem) uzun süre uğraşmak", 1, "Keyif alırım", "Gerekirse yaparım", "Zorlanırım"),
  ucSecenekliSoru("Elektrik devresi, motor, sensör gibi parçalarla uğraşmak", 10, "Rahatım", "Olur", "İstemem"),
  ucSecenekliSoru("Bir nesnenin üç boyutlu halini zihninde döndürmek", 0, "Kolay gelir", "Orta", "Zor gelir"),
  ucSecenekliSoru("Hastanede kan, yara ve acil durumlar görmek", 4, "Rahatım", "Alışabilirim", "Çok rahatsız eder"),
  ucSecenekliSoru("Çok bilgiyi yıllarca ezberleyip sınav vermek", 3, "Güçlüyüm", "Orta", "Zorlanırım"),
  ucSecenekliSoru("Acil durumda soğukkanlı karar vermek", 22, "Rahatım", "Orta", "Panik yaparım"),
  ucSecenekliSoru("Elle çok hassas ve küçük işler (diş, alet, saat tamiri)", 14, "Çok iyiyim", "Orta", "Beceriksizim"),
  ucSecenekliSoru("Hasta, yaşlı ya da zorlanan insanlarla sabırla ilgilenmek", 5, "Rahatım", "Orta", "Zorlanırım"),
  ucSecenekliSoru("Bir görüşü savunup karşı tarafı ikna etmek", 6, "Severim", "Orta", "Kaçınırım"),
  ucSecenekliSoru("Günde onlarca sayfa metin, kanun, makale okumak", 7, "Severim", "Olur", "Sıkılırım"),
  ucSecenekliSoru("Yabancı dilde (İngilizce) okumak ve konuşmak", 9, "Rahatım", "Orta", "Zorlanırım"),
  ucSecenekliSoru("Laboratuvarda deney, ölçüm ve titiz tekrar", 13, "Severim", "Olur", "Sıkılırım"),
  ucSecenekliSoru("Tablolardan ve grafiklerden sonuç çıkarmak", 12, "Severim", "Orta", "Zorlanırım"),
  ucSecenekliSoru("Para, hesap ve rakamları titizlikle kontrol etmek", 20, "Titizimdir", "Orta", "Sıkılırım"),
  ucSecenekliSoru("Bir ekibi yönetmek, iş dağıtmak", 18, "Severim", "Orta", "Kaçınırım"),
  ucSecenekliSoru("Bir ürün ya da fikri satmak, ikna etmek", 19, "Severim", "Orta", "İstemem"),
  ucSecenekliSoru("Küçük çocuklarla uzun süre ilgilenmek, ders anlatmak", 21, "Severim", "Orta", "Zorlanırım"),
  ucSecenekliSoru("Dış mekân, şantiye ve arazi çalışması", 17, "Severim", "Olur", "İstemem"),
  ucSecenekliSoru("Saatlerce ayakta çalışmak, fiziksel yorgunluk", 23, "Rahatım", "Orta", "Zorlanırım"),
  ucSecenekliSoru("Renk, düzen ve görsel estetik konusunda kendin", 15, "Güçlüyüm", "Orta", "Zayıfım"),
  ucSecenekliSoru("Hikâye, video ve içerik kurgulamak", 16, "Severim", "Orta", "İstemem"),
  ucSecenekliSoru("Kamera ya da sahne önünde konuşmak", 25, "Rahatım", "Orta", "Çekinirim"),
  ucSecenekliSoru("Mutfakta yoğun tempoda yemek yapmak", 26, "Severim", "Orta", "İstemem"),
  ucSecenekliSoru("Gelen kişiyi karşılayıp memnun etmek", 27, "Severim", "Orta", "Sıkılırım"),
  ucSecenekliSoru("Müzik, ritim ve sanatsal performans", 24, "Yeteneğim var", "Orta", "Yok"),
  ucSecenekliSoru("Uzun yazılı metin yazmak", 8, "Severim", "Orta", "Zorlanırım"),
];

const skVal = (s) => (oturumDurumu.sk && oturumDurumu.sk[s] != null ? Math.max(0, Math.min(10, 5 + oturumDurumu.sk[s])) : null);

function skState(p) {
  const q = SKREQ[p.n] || {},
    low = [];
  Object.entries(q).forEach(([s, r]) => {
    const x = skVal(+s);
    if (x != null && r >= 8 && x <= 3) low.push(+s);
  });
  return { low };
}

function skAdj(p) {
  const q = SKREQ[p.n] || {};
  const pens = [];
  let bon = 0;
  Object.entries(q).forEach(([s, r]) => {
    const x = skVal(+s);
    if (x == null) return;
    const d = x - r;
    if (d < 0) pens.push(Math.min(14, -d * 3));
    else bon += x >= 7 && r >= 7 ? 1.5 : 0.7;
  });
  // Çok beceri isteyen bölümler haksız cezalanmasın: en büyük eksik tam, diğerleri %35 sayılır
  pens.sort((a, b) => b - a);
  const pen = (pens[0] || 0) + 0.35 * pens.slice(1).reduce((t, v) => t + v, 0);
  // Ödül en fazla +2 (bölüm sadece az şey istediği için puan kazanmasın); ceza %40 yumuşatıldı
  return Math.max(-20, Math.min(2, bon) - pen * 0.6);
}

// Adaylar arasında en çok ayrım yapan soruları seçer (açgözlü). Çok az fark varsa hiç soru sormaz.
// Aile sorularının ana boyutu: bu boyuta "Hiç/Az" dediysen soru gizlenir (0 yazılım, 1 mühendislik, 2 sağlık)
const FQFAM = { 0: [5], 1: [0], 2: [2] };

function pickFine(cands, max = 3, focus = [], bank = INCE_AYRIM_SORULARI, usedKey = "fqDone", esik = 2.5, fam = FQFAM) {
  const FQ = bank,
    FQFAM = fam;
  const cs = cands.slice(0, 9).map((p) => SKREQ[p.n] || {});
  const used = new Set(oturumDurumu[usedKey] || []);
  const out = [];
  // 1) Öğrencinin hayalindeki bölümün bilinmeyen kritik yeteneklerini öncelikle sor
  const need = {};
  focus.forEach((p) =>
    Object.entries(SKREQ[p.n] || {}).forEach(([s, r]) => {
      if (r >= 7 && skVal(+s) == null) need[s] = Math.max(need[s] || 0, r);
    })
  );
  Object.entries(need)
    .sort((a, b) => b[1] - a[1])
    .forEach(([s]) => {
      if (out.length >= 2) return;
      let qi = -1,
        bw = 0;
      FQ.forEach((q, i) => {
        if (used.has(i) || out.includes(i)) return;
        const m = Math.max(0, ...q[1].map(([, w]) => Math.abs(w[s] || 0))) - 0.01 * q[1].length; // o yeteneği en çok ölçen, en kısa soru
        if (m > bw) ((bw = m), (qi = i));
      });
      if (qi >= 0) out.push(qi);
    });
  out.forEach((q) => used.add(q));
  const aff = (q, c) => q[1].map(([, w]) => Object.entries(w).reduce((a, [s, k]) => a + k * (c[s] || 0), 0));
  const cov = {};
  for (let n = out.length; n < max; n++) {
    let best = null,
      bs = 0;
    const lo = liveEv().lo2; // "Hiç" ve "Az" dediğin alanlar
    const top3 = cands.slice(0, 3).map((p) => SKREQ[p.n] || {});
    FQ.forEach((q, qi) => {
      if (used.has(qi)) return;
      // sevmediğini belirttiğin konuya başka sorudan dönme; ilk 3 aday o yeteneği güçlü istiyorsa yine sor
      const ks = [...new Set(q[1].flatMap(([, w]) => Object.keys(w).map(Number)))];
      const guclu = top3.some((c) => ks.some((k) => (c[k] || 0) >= 8));
      const gFam = cands.slice(0, 3).some((p) => (ZORUNLU_BOYUTLAR[p.n] || []).some((i) => (FQFAM[qi] || []).includes(i)));
      if (!gFam && FQFAM[qi] && FQFAM[qi].every((i) => lo.has(i))) return;
      if (!guclu && ks.length && ks.every((k) => (YETENEK_BOYUT_ESLESMESI[k] || []).length && YETENEK_BOYUT_ESLESMESI[k].every((i) => lo.has(i)))) return;
      if (q[1].every(([, w]) => Object.keys(w).every((s) => skVal(+s) != null))) return; // zaten bildiğimiz yeteneği tekrar sorma
      const A = cs.map((c) => aff(q, c));
      let sc = 0;
      for (let a = 0; a < cs.length; a++)
        for (let b = a + 1; b < cs.length; b++) {
          const sep = A[a].reduce((t, x, o) => t + Math.abs(x - A[b][o]), 0) / 10;
          sc += sep / (1 + (cov[a + "," + b] || 0));
        }
      cs.forEach((c) =>
        Object.keys(c).forEach((s) => {
          if (c[s] >= 8 && skVal(+s) == null && q[1].some(([, w]) => w[s])) sc += 0.6;
        })
      );
      if (sc > bs) ((bs = sc), (best = qi));
    });
    if (best == null || bs < esik) break;
    used.add(best);
    out.push(best);
    const A = cs.map((c) => aff(FQ[best], c));
    for (let a = 0; a < cs.length; a++)
      for (let b = a + 1; b < cs.length; b++) cov[a + "," + b] = (cov[a + "," + b] || 0) + A[a].reduce((t, x, o) => t + Math.abs(x - A[b][o]), 0) / 10;
  }
  return out;
}

export { INCE_AYRIM_SORULARI, pickFine, skAdj, SKREQ, skState, skVal, YETENEKLER };
