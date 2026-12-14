import { htmlKacis } from "../temel/temel.js";
import { oturumDurumu } from "../temel/durum.js";

// ===== Alan ilgisi: öğrencinin seçtiği alanlardaki bölümlere hafif öne çıkarma (14 özellikten bağımsız ayrı katman) =====
const ALAN = [
  ["sag", "Sağlık"],
  ["muh", "Mühendislik ve teknoloji"],
  ["bil", "Bilişim ve yazılım"],
  ["huk", "Hukuk ve siyaset"],
  ["isl", "İşletme ve ekonomi"],
  ["egt", "Eğitim"],
  ["san", "Sanat ve tasarım"],
  ["tur", "Turizm ve yemek"],
  ["ilt", "İletişim ve medya"],
  ["spo", "Spor"],
  ["bilm", "Bilim"],
];

const ALAN_BONUS = 12;

const ALAN_KURAL = [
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

const alanOf = (p) => ALAN_KURAL.filter(([, r]) => r.test(p.n)).map(([id]) => id);

const alanTag = (p) => {
  const e = alanOf(p).filter((id) => (oturumDurumu.al || []).includes(id));
  return e.length ? '<span class="tag">İlgilendiğin alan: ' + htmlKacis(ALAN.find((a) => a[0] == e[0])[1]) + "</span>" : "";
};

export { ALAN, ALAN_BONUS, alanOf, alanTag };
