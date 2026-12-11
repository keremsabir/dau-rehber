import { ZORUNLU_BOYUTLAR } from "../sorular/cekirdek.js";
import { BOYUT_TURLERI, BOYUTLAR, htmlKacis } from "../temel/temel.js";

function score(p, s, avoid, kn) {
  let w = 0,
    d = 0;
  s.forEach((x, i) => {
    const g = BOYUT_TURLERI[i];
    if (g == "T") return;
    const pv = p.v[i] ?? 4,
      df = pv - x;
    if (kn && !kn[i]) {
      d += 0.25 * 0.5 * Math.abs(df);
      w += 0.25;
      return;
    }
    const k = 0.6 + x / 3 + (avoid.includes(i) ? 1.5 : 0) + (typeof ZORUNLU_BOYUTLAR != "undefined" && (ZORUNLU_BOYUTLAR[p.n] || []).includes(i) ? 1 : 0);
    d += k * (g == "Y" ? (df > 0 ? df : pv >= 5 ? 0.2 * Math.max(0, -df - 2) : 0) : df > 0 ? df : 0.7 * -df);
    w += k;
  });
  let r = 100 * Math.max(0, 1 - d / w / 5.5);
  avoid.forEach((i) => {
    const pv = p.v[i] ?? 0;
    if (pv >= 6) r -= Math.min(30, (pv - 5) * (s[i] <= 2 ? 6 : 4));
  });
  // Öğrenci bir boyutu açıkça istemiyorsa (<=2) ve bölüm o boyutu çok istiyorsa (>=8) kaçınma kadar sert olmayan sabit bir düşüş uygulanır.
  // Çalışma koşulu (T) boyutlarında aynı kural geçerlidir ama üç cevap üst üste binmesin diye toplam en fazla 12 puan düşer.
  let kosulCezasi = 0;
  s.forEach((x, i) => {
    if (avoid.includes(i) || x > 2 || (p.v[i] ?? 0) < 8 || (kn && !kn[i])) return;
    if (BOYUT_TURLERI[i] == "T") kosulCezasi = Math.min(12, kosulCezasi + 8);
    else r -= 8;
  });
  r -= kosulCezasi;
  return Math.max(1, Math.min(99, Math.round(r)));
}

// Öğrencinin yazdığı olumsuz ifadeleri (yapamıyorum, sevmiyorum...) boyutlara eşler; yapay zekâ kaçırsa bile uygulanır
const BOYUT_KELIMELERI = [
  /matemati|sayısal|sayılar|formül|hesap|geometri|analitik|problem çöz/,
  /yaratıcı|tasarım|çizim|resim|sanat/,
  /insanlarla|iletişim|sosyal(?! medya| bilim| bilgi)/,
  /el becerisi|tamir|atölye|elle /,
  /okum|(?<!kod |kodu |kodları |program |programı |yazılım |uygulama )yazma|kitap|edebiyat|makale/,
  /bilgisayar(?![a-zçğıöşü]* (?:oyun|oyna))|yazılım|kodlama|kod yaz|kodları yaz|program yaz|uygulama yaz|programlama|ekran|masa başı/,
  /yönetim|girişim|liderlik|ticaret/,
  /araştırma|deney|laboratuvar|bilimsel/,
  /stres|yoğun tempo|baskı/,
  /ekip|grup çalışma/,
  /dışarıda|saha|açık hava/,
  /konuşma|sunum|sahne/,
  /detay|titiz/,
  /fiziksel|ayakta|yorucu|nöbet/,
];

const CUMLE_BOLME = /[.!?;\n]+|(?<!\p{L})(?:ama|fakat|ancak|lakin)(?!\p{L})/u;

// İSTEK (sevmiyorum, istemiyorum) kaçınma sayılır; YETENEK (yapamıyorum, zayıfım) yalnızca düşük puan verir, kaçınma değildir
const OLUMSUZ_KALIP =
    /sevm|sevem|hoşlanm|nefret|sıkıl|sıkıcı|sıkıy|sıkar|çekin|korku|(?<!\p{L})istem|tercih etm|ilgimi çekm|ilgilenm|berbat|bıktım/u,
  ZAYIFLIK_KALIBI = /yapam|anlam(ıy|ay)|anlayam|iyi değil|kötüyüm|zayıf|zorlan|beceremi|başaram|yetersiz/u,
  OLUMLU_KALIP =
    /korkmuyor|korkmam|sıkılmıyor|sıkılmam|zorlanmıyor|zorlanmam|nefret etmiyor|nefret etmem|çekinmiyor|çekinmem|sorun değil|problemim yok|severim|seviyorum|hoşlanırım|bayılırım|merak ederim|ilgimi çeker/;

const dimsOf = (txt, test) => {
  const o = new Set();
  String(txt)
    .toLocaleLowerCase("tr")
    .split(CUMLE_BOLME)
    .forEach((c) => {
      if (!test(c) || OLUMLU_KALIP.test(c)) return;
      BOYUT_KELIMELERI.forEach((r, i) => r.test(c) && o.add(i));
    });
  return o;
};

const negDims = (txt) => dimsOf(txt, (c) => OLUMSUZ_KALIP.test(c)),
  weakDims = (txt) => dimsOf(txt, (c) => ZAYIFLIK_KALIBI.test(c) && !OLUMSUZ_KALIP.test(c));

let kacinilanBoyutlar = [];

const warn = (p) => {
  const a = kacinilanBoyutlar.filter((i) => (p.v[i] ?? 0) >= 6);
  return a.length
    ? `<div style="color:var(--no);margin-top:8px"><b>Dikkat:</b> sevmediğini veya zorlandığını belirttiğin şu alanlar bu bölümde yoğun: ${htmlKacis(a.map((i) => BOYUTLAR[i]).join(", "))}.</div>`
    : "";
};

export function setKacinilanBoyutlar(v) {
  return (kacinilanBoyutlar = v);
}

export { kacinilanBoyutlar, negDims, score, warn, weakDims };
