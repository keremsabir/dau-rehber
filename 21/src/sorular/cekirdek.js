import { bolumAdi, BOYUT_TURLERI, BOYUTLAR, byId, htmlKacis } from "../temel/temel.js";
import { oturumDurumu, setMsg } from "../temel/durum.js";
import { finish } from "../sonuc/sonuc.js";

// ===== Çekirdek yetenek kapısı =====
// Bir bölümün çekirdeği: bölümün çok yüksek (8+) istediği yetenek/ilgi boyutları (örn. İç Mimarlık için yaratıcılık-tasarım).
// Ortalama puan, çekirdek eksikliğini diğer boyutlarla kapatabildiği için ayrıca kontrol edilir:
//  - Öğrenci çekirdek boyutta AÇIKÇA düşükse (≤3, bilinen): büyük ceza ve bölüm önerilerden çıkar (hayal bölüm hariç, o uyarıyla gösterilir).
//  - Çekirdek boyut hakkında hiç bilgi yoksa: önce öğrenciye sorulur; cevaplanmazsa küçük ceza ve uyarı.
const CORE_ESIK = 8,
  CORE_LOW = 3,
  CORE_PEN_UNK = 8;

// Bölüme özel "olmazsa olmaz" yetenekler (boyut no: 0 Sayısal,1 Yaratıcılık,2 İnsanlarla,3 Uygulama,4 Okuma-yazma,5 Teknoloji,6 Girişimcilik,7 Bilim,12 Detaycılık).
// Öğrenci bunların HEPSİNDE yeterli olmalı; biri güçlü diye öbürü eksikliği kapatmaz.
const ZORUNLU_BOYUTLAR = {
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

const coreDims = (p) =>
  ZORUNLU_BOYUTLAR[p.n] ||
  p.v
    .map((x, i) => [x, i])
    .filter(([x, i]) => x >= CORE_ESIK && BOYUT_TURLERI[i] != "T")
    .map(([, i]) => i);

const coreState = (p, v, kn) => {
  const c = coreDims(p);
  return {
    low: c.filter((i) => kn[i] && v[i] <= CORE_LOW),
    unk: c.filter((i) => !kn[i]),
    mid: c.filter((i) => kn[i] && v[i] > CORE_LOW && v[i] < 6).map((i) => [i, v[i]]),
  };
};

const corePen = (cs) =>
  (cs.low.length ? Math.min(45, 25 + 10 * (cs.low.length - 1)) : 0) +
  (cs.unk.length ? CORE_PEN_UNK : 0) +
  (cs.mid ? cs.mid.reduce((a, [, x]) => a + 7 * (6 - x), 0) : 0);

const CORE_SORU = [
  "Matematik ve sayılarla uğraşmada kendini nasıl görüyorsun?",
  "Çizim, tasarım ve yeni fikir üretmede kendini nasıl görüyorsun?",
  "İnsanlarla birebir ilgilenmeyi (dinlemek, yardım etmek, bakım vermek) kendine ne kadar yakın buluyorsun?",
  "Elle yapılan, uygulamalı işlerde kendini nasıl görüyorsun?",
  "Çok okuyup yazmada kendini nasıl görüyorsun?",
  "Bilgisayar ve teknolojiyle uğraşmada kendini nasıl görüyorsun?",
  "İş kurma, satış ve ikna etme konusunda kendini nasıl görüyorsun?",
  "Fen, deney ve araştırma konusunda kendini nasıl görüyorsun?",
  "",
  "",
  "",
  "",
  "Titiz, ayrıntıcı ve hatasız çalışmada kendini nasıl görüyorsun?",
  "",
];

function coreGate(show, v, kn) {
  if ((oturumDurumu.coreRound || 0) >= 3) return false;
  const say = new Map();
  show.forEach((x) => coreState(x.p, v, kn).unk.forEach((d) => say.set(d, (say.get(d) || 0) + 1)));
  const dims = [...say.keys()].filter((d) => CORE_SORU[d]).sort((a, b) => say.get(b) - say.get(a));
  oturumDurumu.coreRound = (oturumDurumu.coreRound || 0) + 1;
  if (!dims.length) return false;
  const ps = (d) =>
    show
      .filter((x) => coreState(x.p, v, kn).unk.includes(d))
      .map((x) => bolumAdi(x.p))
      .slice(0, 3)
      .join(", ");
  if (byId("cg")) byId("cg").remove();
  const rd = (n, i, t) => '<label class="rd"><input type="radio" name="' + n + '" value="' + i + '">' + htmlKacis(t) + "</label>";
  byId("qa").insertAdjacentHTML(
    "beforeend",
    '<div class="card" id="cg"><h2>Bir şeyi netleştirelim</h2><p class="mu">Önerdiğimiz bölümlerin asıl istediği bazı yetenekler cevaplarında görünmedi. Yanlış öneri vermemek için bu soruların hepsini cevaplaman gerekiyor.</p>' +
      dims
        .map(
          (d) =>
            '<div class="qb" style="margin-bottom:12px"><p style="font-weight:600;margin:0 0 4px">' +
            htmlKacis(CORE_SORU[d]) +
            '</p><p class="mu" style="margin:0 0 8px"><small>Örneğin: ' +
            htmlKacis(ps(d)) +
            '</small></p><div class="opts" style="grid-template-columns:repeat(3,1fr)">' +
            rd("cg" + d, 0, "İyiyim") +
            rd("cg" + d, 1, "Orta") +
            rd("cg" + d, 2, "Zorlanırım") +
            "</div></div>"
        )
        .join("") +
      '<button id="cgb" type="button">Devam</button></div>'
  );
  byId("cgb").onclick = () => {
    oturumDurumu.ve = oturumDurumu.ve || [];
    dims.forEach((d) => {
      const c = document.querySelector("input[name=cg" + d + "]:checked");
      if (c) ((oturumDurumu.ve[d] = [8, 5, 2][+c.value]), ((oturumDurumu.veCg = oturumDurumu.veCg || {})[d] = oturumDurumu.ve[d]));
    });
    if (dims.some((d) => oturumDurumu.ve[d] == null)) {
      setMsg("Devam etmek için bütün soruları cevapla. Bu bölümlerin olmazsa olmaz yetenekleri bunlar.");
      return;
    }
    setMsg("");
    byId("cg").remove();
    byId("out").scrollIntoView({ behavior: "smooth" });
    finish();
  };
  byId("cg").scrollIntoView({ behavior: "smooth" });
  return true;
}

function coreNote(x) {
  const ad = (i) => htmlKacis(BOYUTLAR[i].toLocaleLowerCase("tr"));
  if (!x.cs) return "";
  if (x.cs.low.length)
    return (
      '<div style="color:var(--no);margin-top:8px"><b>Yeterlilik karşılanmadı:</b> bu bölümün asıl istediği yönlerde (' +
      x.cs.low.map(ad).join(", ") +
      ") eksik olduğunu belirttin. Bu yönde kendini geliştirirsen bölüm sana uygun olabilir.</div>"
    );
  if (x.cs.unk.length)
    return (
      '<div class="mu" style="margin-top:8px"><small>Bu bölümün asıl istediği yönler (' +
      x.cs.unk.map(ad).join(", ") +
      ") hakkında cevaplarında bilgi yoktu; puanı biraz düşük tuttuk.</small></div>"
    );
  return "";
}

// Her alanda kendini "iyi/çok" (veya "hiç/az") gören öğrenciye sıralamanın ayırt edici olmadığını söyler.
function flatNote() {
  const ve = (oturumDurumu.ve || []).filter((x) => x != null);
  if (ve.length < 11) return "";
  const hi = ve.filter((x) => x >= 7).length,
    lo = ve.filter((x) => x <= 3).length;
  if (hi >= 11)
    return '<div class="card" style="border-left:4px solid var(--ac,#2a6)"><b>Çok alanda kendini güçlü gördün.</b> Bu yüzden birçok bölüm sana uyuyor ve sıralama ayırt edici değil. Önceliğini belirlemek için "Hangi alanlar ilgini çekiyor?" sorusuna dikkatle cevap ver, sonra sonucu yenile.</div>';
  if (lo >= 11)
    return '<div class="card" style="border-left:4px solid var(--no,#c33)"><b>Çoğu alanda zorlandığını söyledin.</b> Aşağıdaki bölümler seni en az zorlayacak olanlar; yine de bir rehber öğretmenle konuşmanı öneririz.</div>';
  return "";
}

export { CORE_PEN_UNK, CORE_SORU, coreDims, coreGate, coreNote, corePen, coreState, flatNote, ZORUNLU_BOYUTLAR };
