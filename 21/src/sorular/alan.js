import { htmlKacis } from "../temel/temel.js";

// ===== Alan ilgisi: öğrencinin seçebildiği alanların adları (puan etkisi sunucuda) =====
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

// Alan kuralları (hangi bölüm hangi alana girer) ve alan bonusu sunucuda tutulur; sunucu her kart için eşleşen alanı (kart.alan) bildirir.
const alanTag = (x) => (x.alan ? '<span class="tag">İlgilendiğin alan: ' + htmlKacis(ALAN.find((a) => a[0] == x.alan)[1]) + "</span>" : "");

export { ALAN, alanTag };
