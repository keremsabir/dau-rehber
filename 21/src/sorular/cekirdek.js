import { bolumAdi, BOYUTLAR, byId, htmlKacis, PROGRAMLAR } from "../temel/temel.js";
import { oturumDurumu, setMsg } from "../temel/durum.js";
import { finish } from "../sonuc/sonuc.js";

// ===== Çekirdek yetenek kapısı =====
// Bölümlerin "olmazsa olmaz" yetenekleri, bunların eksikliğinin puana etkisi ve hangi sorunun ne zaman sorulacağı SUNUCUDA hesaplanır.
// Burada yalnızca sunucunun istediği soruyu ekrana çizen ve cevabı toplayan kod ile soru metinleri durur.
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

// Sunucunun belirlediği çekirdek sorularını çizer: spec = { boyutlar: [{ d: boyut no, ornek: [bölüm kimlikleri] }] }
function coreGate(spec) {
  const dims = spec.boyutlar.map((b) => b.d),
    ps = (d) =>
      spec.boyutlar
        .find((b) => b.d == d)
        .ornek.map((id) => bolumAdi(PROGRAMLAR.find((p) => p.id == id)))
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

export { CORE_SORU, coreGate, coreNote, flatNote };
