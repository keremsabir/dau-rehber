import { ALAN } from "../sorular/alan.js";
import { bolumAdi, BOYUTLAR, htmlKacis } from "../temel/temel.js";
import { barajDurumu, girisIhtimali } from "../bilgi/taban-puan.js";
import { oturumDurumu } from "../temel/durum.js";
import { elOut } from "../sorular/eleme.js";

// ===== Hayalindeki bölüm kartı: yüzdeyi bir "hayır" değil, yol haritası olarak göster =====
const DREAM_ONERI = [
  "Sayısal derslere erken başla; ek kaynak ve etütle desteklen.",
  "Portfolyo ve proje çalışmaları gerekebilir; küçük işlerle şimdiden dene.",
  "Gönüllülük veya staj ile insanlarla çalışmayı dene.",
  "Atölye ve laboratuvar uygulamaları yoğun; bir uygulama ortamını önceden görmeye çalış.",
  "Çok okuma ve yazma var; düzenli okuma alışkanlığı kazan.",
  "Teknoloji araçlarını kullanmayı şimdiden öğrenmeye başla.",
  "İş kurma ve satış tarafı öne çıkar; küçük bir deneme yapmak yardımcı olur.",
  "Fen derslerini (biyoloji, kimya, fizik) güçlendir.",
  "Tempo yüksek; düzenli çalışma planı ve zaman yönetimi şart.",
  "Ekip çalışması gerekir; grup projelerinde rol almayı dene.",
  "Saha ve açık hava işi var; mümkünse bir ziyaret veya staj yap.",
  "Sunum ve konuşma gerekir; küçük gruplarla pratik yap.",
  "Titiz ve hatasız çalışmak gerekir; kontrol listesiyle çalışmayı alışkanlık yap.",
  "Ayakta ve fiziksel yük olabilir; ilk stajda dene.",
];

// x: sunucunun hazırladığı bölüm kartı verisi; güçlü / zorlayıcı / bilgisi eksik yönler (oturumDurumu.dream[i]) da sunucudan gelir.
function dreamCard(x, i) {
  const p = x.p,
    { guc, zor, bil } = oturumDurumu.dream[i],
    ad = (i) => htmlKacis(BOYUTLAR[i].toLocaleLowerCase("tr")),
    b = barajDurumu(p, oturumDurumu.sr, oturumDurumu.pt),
    o = typeof girisIhtimali == "function" ? girisIhtimali(p, oturumDurumu.pn, oturumDurumu.pt, oturumDurumu.sr) : null,
    notlar = [];
  if (b)
    notlar.push(
      b.k == "tur"
        ? htmlKacis(b.a) + " için " + htmlKacis(b.t) + " puan türü gerekiyor."
        : htmlKacis(b.a) +
            " için başarı sırası " +
            b.m.toLocaleString("tr-TR") +
            " ve daha iyi olmalı; senin sıran " +
            oturumDurumu.sr.toLocaleString("tr-TR") +
            "."
    );
  else if (o) notlar.push(htmlKacis(o.x));
  if (elOut(p)) notlar.push('Evet / Hayır sorularında bu bölümün temel şartlarına "Hayır" dedin; yine de bölümü merak ediyorsan şartları okuldan öğren.');
  if (x.cs && x.cs.low.length)
    notlar.unshift(
      '<b style="color:var(--no)">Yeterlilik karşılanmadı:</b> bu bölümün asıl istediği yönlerde (' +
        x.cs.low.map(ad).join(", ") +
        ") eksik olduğunu belirttin. Bu yönde kendini geliştirirsen bölüm sana uygun olabilir; bir danışmanla da konuşabilirsin."
    );
  const alan = x.alan ? [x.alan] : [];
  return `<div class="card noprint" style="border-left:4px solid var(--btn)"><h2>Hayalin: ${htmlKacis(bolumAdi(p))}</h2><p>Uyum: <b>${htmlKacis(x.band)} · %${x.s}</b>. Bu oran seni bu bölümden vazgeçirmek için değil, nelerin seni desteklediğini ve nelere hazırlanman gerektiğini göstermek için.</p>${alan.length ? "<p class='mu'><small>İlgilendiğin alanlardan biri: " + htmlKacis(ALAN.find((a) => a[0] == alan[0])[1]) + ".</small></p>" : ""}<p><b style="color:var(--ok)">Güçlü yanların:</b> ${guc.length ? guc.map(ad).join(", ") + " alanlarında bölümün istediği düzeye yakınsın." : "Henüz bölümle belirgin örtüşen bir yön yakalayamadık; kaydırıcılarla ve detaylı sorularla netleşir."}</p>${zor.length ? '<p><b style="color:var(--no)">Seni zorlayabilecekler:</b> ' + zor.map(ad).join(", ") + ".</p><ul>" + zor.map((i) => "<li>" + htmlKacis(DREAM_ONERI[i]) + "</li>").join("") + "</ul>" : ""}${bil.length ? '<p class="mu"><small>Henüz öğrenemediğimiz ama bölümün istediği yönler: ' + bil.map(ad).join(", ") + ". Detaylı sonuç sorularıyla netleşir.</small></p>" : ""}${notlar.length ? "<p><b>Puan ve şartlar:</b> " + notlar.join(" ") + "</p>" : ""}<div id="yl${i}"></div></div>`;
}

export { dreamCard };
