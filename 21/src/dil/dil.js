// Dil desteği (TR / EN). Türkçe metinler kodda aynen kalır; dil EN iken ekrana basılan metinler sozluk-en.js sözlüğünden çevrilir.
// Sözlük yalnız dil EN iken ve ayrı bir dosya olarak (tembel) yüklenir; Türkçe kullanıcılar onu hiç indirmez.
// Çalışma biçimi: sayfa yüklenirken ve sonradan eklenen her metin düğümü (ve placeholder/title/aria-label) sözlükten aranır; bulunmazsa Türkçe kalır.
// Dil değiştirilince sayfa yenilenir (yazdıkların cihazda kayıtlı olduğu için kaybolmaz).
const LANG = (() => {
  try {
    const q = typeof location != "undefined" && /[?&]lang=(en|tr)\b/.exec(location.search);
    if (q) localStorage.setItem("dr_lang", q[1]);
    return localStorage.getItem("dr_lang") === "en" ? "en" : "tr";
  } catch {
    return "tr";
  }
})();

const ACC_FR = [
  ["Dil Eğitimi Değerlendirme ve Akreditasyon Kurulu", "Language Education Evaluation and Accreditation Board"],
  [
    "Sağlık Bilimleri Eğitim Programları Değerlendirme ve Akreditasyon Derneği",
    "Association for the Evaluation and Accreditation of Health Sciences Education Programs",
  ],
  ["Öğretmenlik Eğitim Programları Değerlendirme ve Akreditasyon Derneği", "Association for the Evaluation and Accreditation of Teacher Education Programs"],
  ["Türk Psikologlar Derneği", "Turkish Psychological Association"],
  [" Eğitimi Programları Değerlendirme ve Akreditasyon Derneği", " Education Programs Evaluation and Accreditation Association"],
  [" Eğitimi Akreditasyon Kurulu", " Education Accreditation Board"],
  ["(ön lisans)", "(associate)"],
];

const LVL_EN = { yüksek: "high", orta: "medium", düşük: "low" };

const BAND_EN = { "Çok uyumlu": "Strong fit", Uyumlu: "Good fit", "Kısmen uyumlu": "Partial fit" };

const SCORE_EN = {
  Sayısal: "Quantitative",
  Sözel: "Verbal",
  Dil: "Language",
  "Eşit Ağırlık": "Equally Weighted",
  TYT: "TYT",
  "Özel yetenek": "Special aptitude",
};

// Tembel yüklenen sözlük (sozluk-en.js modülü); yüklenene kadar metinler Türkçe kalır, yüklenince sayfa bir kez baştan çevrilir.
let SOZLUK = null;
const esc_re = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

let _nameRe = null,
  _nameMap = null;

function _build() {
  const m = {};
  const lowTr = (s) => s.toLocaleLowerCase("tr");
  Object.entries(SOZLUK.EN_D).forEach(([k, v]) => {
    m[k] = v;
    m[lowTr(k)] = v.toLowerCase();
  });
  Object.entries(SOZLUK.EN_SK).forEach(([k, v]) => {
    m[lowTr(k)] = v;
  });
  Object.entries(SOZLUK.EN_P).forEach(([k, v]) => (m[k] = v));
  _nameMap = m;
  const keys = Object.keys(m).sort((a, b) => b.length - a.length);
  _nameRe = new RegExp("(?<![\\p{L}\\d])(" + keys.map(esc_re).join("|") + ")(?![\\p{L}\\d])", "gu");
}

// Bölüm, boyut ve beceri adlarını metnin içinde çevirir (kalan Türkçe aynen kalır)
function nameSub(s) {
  if (!_nameRe) _build();
  ACC_FR.forEach(([a, b]) => (s = s.split(a).join(b)));
  return s.replace(_nameRe, (x) => _nameMap[x] || x);
}

const dimList = (s) =>
  s
    .split(/, | ve /)
    .map((x) => nameSub(x))
    .join(", ")
    .replace(/, ([^,]+)$/, " and $1");

const CEVIRI_KALIPLARI = [
  [/^(Çok uyumlu|Uyumlu|Kısmen uyumlu) · %(\d+)$/, (m) => `${BAND_EN[m[1]]} · ${m[2]}%`],
  [/^Soru (\d+) \/ (\d+)$/, (m) => `Question ${m[1]} / ${m[2]}`],
  [/^bölüm: (\d+)$/, (m) => `programs: ${m[1]}`],
  [/^Bölümde öne çıkanlar: (.+)$/, (m) => "Program highlights: " + nameSub(m[1])],
  [/^İlgilendiğin alan: (.+)$/, (m) => "Your field of interest: " + trCore(m[1])],
  [/^Örneğin: (.+)$/, (m) => "For example: " + nameSub(m[1])],
  [/^(.+) benzeri$/, (m) => "similar to " + nameSub(m[1])],
  [
    /^\((.+?): (yüksek|orta|düşük), (.+): (yüksek|orta|düşük)\)( ve|\. Hangisini daha çok istediğini düşünmek kararı kolaylaştırır\.)$/,
    (m) =>
      `(${nameSub(m[1])}: ${LVL_EN[m[2]]}, ${nameSub(m[3])}: ${LVL_EN[m[4]]})${m[5] == " ve" ? " and" : ". Thinking about which one you want more makes the decision easier."}`,
  ],
  [/^(\d+) yıllık · (.+) puan türü$/, (m) => `${m[1]}-year · ${SCORE_EN[m[2]] || m[2]} score type`],
  [/^Detaylı sonuç \((\d+) soru\)$/, (m) => `Detailed result (${m[1]} questions)`],
  [/^Hızlı sonuç \((\d+) soru\)$/, (m) => `Quick result (${m[1]} questions)`],
  [/^Tercih listem \((\d+)\)$/, (m) => `My preference list (${m[1]})`],
  [/^En fazla (\d+) tane seç\.$/, (m) => `Choose at most ${m[1]}.`],
  [
    /^En fazla (\d+) seç, seçmek zorunda değilsin\. Sana uymayan bölümleri elememize yardım eder\.$/,
    (m) => `Choose at most ${m[1]}; you don't have to. It helps us eliminate programs that don't suit you.`,
  ],
  [
    /^Bir bölüm seç; önerilerde neden çıkmadığını ya da hangi sırada olduğunu söyleyeyim\. En fazla (\d+) soru sorabilirsin\.$/,
    (m) => `Pick a program and I'll tell you why it was not recommended or where it ranks. You can ask at most ${m[1]} questions.`,
  ],
  [/^\((\d+)\/(\d+) boyutta yeterli bilgi var\)\.$/, (m) => `(There is enough information in ${m[1]}/${m[2]} dimensions).`],
  [
    /^Puan verileri: (\d+) yerleştirme tablosu \(taban puan ve başarı sırası\), güncelleme (.+)\.$/,
    (m) => `Score data: ${m[1]} placement tables (cutoff scores and ranks), updated ${m[2]}.`,
  ],
  [
    /^(\d+) taban puan \/ başarı sırası: burslu (.+) · ücretli (.+) \(iki dilde açılan programlarda düşük olan alındı\)$/,
    (m) => `${m[1]} cutoff score / rank: scholarship ${m[2]} · paid ${m[3]} (the lower one is used for programs offered in two languages)`,
  ],
  [
    /^senin profilinle neredeyse aynı uyumda \(%(\d+) ve %(\d+)\)\. Bu yüzden sıralamayı kesin sayma\.( İkisini ayıran en belirgin fark:)?$/,
    (m) =>
      `These two fit your profile almost equally (${m[1]}% and ${m[2]}%). So don't treat the order as definitive.${m[3] ? " The clearest difference between them:" : ""}`,
  ],
  [
    /^Cevaplarına göre (\d+) seçenek gizlendi, ilgini çeken gruplar öne alındı\.$/,
    (m) => `Based on your answers, ${m[1]} options were hidden and the groups that interest you were moved up.`,
  ],
  [
    /^Bu (\d+) senaryoda sana en yakın cevabı seç\. Doğru ya da yanlış yok\. İstediğini boş bırakabilirsin; seçtiğine tekrar dokunursan seçim kalkar\.$/,
    (m) =>
      `In these ${m[1]} scenarios, choose the answer closest to you. There is no right or wrong. You can leave any empty; tap a choice again to unselect it.`,
  ],
  [
    /^Sana yakın çıkan bölümleri birbirinden ayırmak için (\d+) kısa soru soruyoruz\. İstediğini boş bırakabilirsin; seçtiğine tekrar dokunursan seçim kalkar\.$/,
    (m) => `We ask ${m[1]} short questions to tell the programs close to you apart. You can leave any empty; tap a choice again to unselect it.`,
  ],
  [
    /^Ücretli kontenjan: ilk (\d+) tercihe %(\d+), (\d+)\. ve (\d+)\. tercihe %(\d+) indirim\. %(\d+) indirimli kontenjana ilk (\d+) tercihle yerleşirsen %(\d+) ek indirimle toplam %(\d+), sonraki tercihlerde %(\d+) olur\.$/,
    (m) =>
      `Paid quota: ${m[2]}% discount on the first ${m[1]} choices, ${m[5]}% on choices ${m[3]} and ${m[4]}. If you are placed in the ${m[6]}%-discount quota with one of your first ${m[7]} choices, you get an extra ${m[8]}% discount for a total of ${m[9]}%, and ${m[10]}% for later choices.`,
  ],
  [
    /^sevmediğini veya zorlandığını belirttiğin şu alanlar bu bölümde yoğun: (.+)\.$/,
    (m) => `the areas you said you dislike or struggle with are heavy in this program: ${dimList(m[1])}.`,
  ],
  [
    /^Yanıtların (.+) alanlarında bölümün istediği düzeye yakın olduğunu gösteriyor\.$/,
    (m) => `Your answers show you are close to the level the program requires in ${dimList(m[1])}.`,
  ],
  [
    /^"(.+)" cevabın ve diğer yanıtların (.+) alanlarında bölümün istediği düzeye yakın olduğunu gösteriyor\.$/,
    (m) => `Your answer "${trCore(m[1])}" and your other answers show you are close to the level the program requires in ${dimList(m[2])}.`,
  ],
];

// "… yeteneğinde zorlanacağını söyledin; … konusunda zorlandığını belirttin; kaçındığın şeylerle çatışıyor (…)." cümleleri
function zorSentence(s) {
  if (!/(zorlanacağını söyledin|zorlandığını belirttin|kaçındığın şeylerle çatışıyor)/.test(s) || !/\.$/.test(s)) return null;
  const parts = s.replace(/\.$/, "").split("; ");
  const out = [];
  for (const p of parts) {
    let m;
    if ((m = /^(.+) yeteneğinde zorlanacağını söyledin$/.exec(p))) out.push(`you said you would struggle with ${nameSub(m[1])}`);
    else if ((m = /^(.+) konusunda zorlandığını belirttin$/.exec(p))) out.push(`you said you struggle with ${nameSub(m[1])}`);
    else if ((m = /^kaçındığın şeylerle çatışıyor \((.+)\)$/.exec(p))) out.push(`this conflicts with what you avoid (${dimList(m[1])})`);
    else return null;
  }
  const r = out.join("; ");
  return r.charAt(0).toUpperCase() + r.slice(1) + ".";
}

function trCore(core) {
  if (!SOZLUK) return core;
  const { EN_S, EN_P, EN_D } = SOZLUK;
  if (Object.prototype.hasOwnProperty.call(EN_S, core)) return EN_S[core];
  if (Object.prototype.hasOwnProperty.call(EN_P, core)) return EN_P[core];
  if (Object.prototype.hasOwnProperty.call(EN_D, core)) return EN_D[core];
  for (const [re, fn] of CEVIRI_KALIPLARI) {
    const m = re.exec(core);
    if (m) return fn(m);
  }
  const z = zorSentence(core);
  if (z) return z;
  // son çare: bölüm / boyut / beceri adlarını ve kurum adlarını içeride çevir
  const r = nameSub(core);
  return r;
}

const _trCache = new Map();

// Dil EN ise metni çevirir (baştaki/sondaki boşluk korunur); TR ise aynen döner.
function trEn(raw) {
  if (LANG !== "en" || !SOZLUK || typeof raw != "string") return raw;
  const m = /^(\s*)([\s\S]*?)(\s*)$/.exec(raw),
    core = m[2].replace(/\s+/g, " ");
  if (!core) return raw;
  let r = _trCache.get(core);
  if (r === undefined) {
    r = trCore(core);
    if (_trCache.size > 4000) _trCache.clear();
    _trCache.set(core, r);
  }
  return r === core ? raw : m[1] + r + m[3];
}

const TR_ATTR = ["placeholder", "title", "aria-label", "alt"];

function trNode(n) {
  if (n.nodeType == 3) {
    const p = n.parentNode;
    if (p && /^(SCRIPT|STYLE|TEXTAREA)$/.test(p.nodeName)) return;
    const v = trEn(n.nodeValue);
    if (v !== n.nodeValue) n.nodeValue = v;
  } else if (n.nodeType == 1) {
    if (/^(SCRIPT|STYLE)$/.test(n.nodeName)) return;
    TR_ATTR.forEach((a) => {
      const x = n.getAttribute(a);
      if (x) {
        const v = trEn(x);
        if (v !== x) n.setAttribute(a, v);
      }
    });
    n.childNodes.forEach(trNode);
  }
}

// Başlık, açıklama ve sayfadaki tüm metni çevirir (sözlük yüklenince bir kez çalışır).
function sayfayiCevir() {
  document.title = trEn(document.title);
  const md = document.querySelector('meta[name="description"]');
  if (md) md.setAttribute("content", trEn(md.getAttribute("content")));
  trNode(document.body);
}
// Sözlük modülü yüklenince çağrılır: önbelleği sıfırlar ve sayfayı baştan çevirir.
function sozlukKur(modul) {
  SOZLUK = modul;
  _trCache.clear();
  _nameRe = null;
  _nameMap = null;
  if (typeof document != "undefined" && document.body) sayfayiCevir();
}
function dilKur() {
  if (LANG !== "en" || typeof document == "undefined" || !document.body) return;
  document.documentElement.lang = "en";
  new MutationObserver((ms) => {
    ms.forEach((m) => {
      if (m.type == "childList") m.addedNodes.forEach(trNode);
      else if (m.type == "characterData") trNode(m.target);
      else if (m.type == "attributes") trNode(m.target);
    });
  }).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: TR_ATTR });
  import("./sozluk-en.js").then(sozlukKur, () => {}); // sözlük inemezse sayfa Türkçe kalır
}
function dilDugme() {
  if (typeof document == "undefined") return;
  const b = document.getElementById("lang");
  if (!b) return;
  b.textContent = LANG === "en" ? "TR" : "EN";
  b.setAttribute("aria-label", LANG === "en" ? "Türkçe'ye geç" : "Switch to English");
  b.onclick = () => {
    try {
      localStorage.setItem("dr_lang", LANG === "en" ? "tr" : "en");
    } catch {
      // tercih kaydedilemese de dil bu oturumda değişir
    }
    location.reload();
  };
}

if (typeof document != "undefined") {
  dilDugme();
  dilKur();
}

export { LANG, sozlukKur, trEn };
