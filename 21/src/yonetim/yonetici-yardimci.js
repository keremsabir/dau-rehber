import { DATA_SURUM } from "../veri/veri.js";
import { htmlKacis } from "../temel/temel.js";

// ---------- Yönetici yardımcıları ----------
let sonYoneticiVerisi = null;

function admCsv() {
  if (!sonYoneticiVerisi) return;
  const q = (c) => '"' + String(c ?? "").replace(/"/g, '""') + '"',
    H = [
      "gun",
      "kisi",
      "degerlendirme",
      "sorulara_geldi",
      "sonucu_basti",
      "eleme",
      "sonuc_gordu",
      "bilgi_azdi",
      "uydu",
      "kismen",
      "uymadi",
      "yazi_yazdi",
      "senaryo_gosterildi",
      "senaryo_cevapladi",
      "ag_hatasi",
      "zaman_asimi",
      "diger_hata",
      "sunucu_hatasi",
    ],
    K = ["day", "people", "start", "qa", "fin", "el", "res", "low", "fy", "fp", "fn", "yz", "sg", "sa", "ern", "ert", "erx", "up"];
  const lines = [H.join(",")].concat(sonYoneticiVerisi.days.map((r) => K.map((k) => q(r[k] ?? 0)).join(",")));
  lines.push("", "bolum,onerilme,1_sirada");
  (sonYoneticiVerisi.top || []).forEach((t) => lines.push([q(t.n), t.c, t.f].join(",")));
  lines.push("", q("veri_surumu") + "," + q(DATA_SURUM.ad + " " + DATA_SURUM.tarih));
  const blob = new Blob(["﻿" + lines.join("\n")], { type: "text/csv;charset=utf-8" }),
    u = URL.createObjectURL(blob),
    a = document.createElement("a");
  a.href = u;
  a.download = "dau-rehber-istatistik-" + new Date().toISOString().slice(0, 10) + ".csv";
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(u), 2000);
}

// Yazı ve senaryo katılımı: bu özelliklerin gerçekten kullanılıp kullanılmadığını gösterir
function katilimHtml(days) {
  const S = (k) => days.reduce((s, x) => s + (x[k] || 0), 0),
    pc = (a, b) => (b ? " (%" + Math.round((100 * a) / b) + ")" : ""),
    st = S("start"),
    yz = S("yz"),
    sg = S("sg"),
    sa = S("sa");
  if (!st) return "";
  return (
    '<h3 style="margin:14px 0 4px;font-size:1rem">Yazı ve senaryo katılımı (son 7 gün)</h3><ul style="margin:4px 0;padding-left:20px;font-size:.9rem">' +
    "<li>Yazı yazan: <b>" +
    yz +
    "</b>" +
    pc(yz, st) +
    ' <span class="mu">(başlayanlara göre)</span></li>' +
    "<li>Senaryo adımını gören: <b>" +
    sg +
    "</b>" +
    pc(sg, st) +
    ' <span class="mu">(başlayanlara göre)</span></li>' +
    "<li>En az bir senaryo cevaplayan: <b>" +
    sa +
    "</b>" +
    pc(sa, sg) +
    ' <span class="mu">(senaryoyu görenlere göre)</span></li></ul>'
  );
}

function funnelHtml(days) {
  const S = (k) => days.reduce((s, x) => s + (x[k] || 0), 0),
    st = [
      ["Başladı (değerlendirme)", S("start")],
      ["Sorulara geldi", S("qa")],
      ["Sonucu istedi", S("fin")],
      ["Sonucu gördü", S("res")],
    ],
    mx = Math.max(1, ...st.map((x) => x[1])); // sonuç sayısı başlayandan fazla çıkabilir; çubuk taşmasın
  if (!st[0][1]) return "";
  return (
    '<h3 style="margin:14px 0 4px;font-size:1rem">Hangi aşamada bırakıyorlar? (son 7 gün)</h3>' +
    st
      .map(([n, v], i) => {
        const w = Math.min(100, Math.round((100 * v) / mx)),
          kayip = i && st[i - 1][1] ? Math.round(100 * (1 - v / st[i - 1][1])) : 0;
        return (
          '<div style="margin:6px 0"><div style="display:flex;justify-content:space-between;font-size:.85rem"><span>' +
          n +
          "</span><b>" +
          v +
          (i && kayip > 0 ? ' <span class="mu">(önceki aşamadan %' + kayip + " düştü)</span>" : "") +
          '</b></div><div style="background:var(--bd);border-radius:8px;height:14px;overflow:hidden"><div style="background:var(--ac);border-radius:8px;height:14px;width:' +
          w +
          '%"></div></div></div>'
        );
      })
      .join("") +
    '<small class="mu">Sorulara gelen sayısı yalnızca yazı sonrası ek sorulara geçenleri içerir; sonucu doğrudan görenler bu basamağı atlayabilir.</small>'
  );
}

function admHtml(d) {
  sonYoneticiVerisi = d;
  const t = d.days[0],
    pct = d.max ? t.start / d.max : 0,
    warn =
      pct >= 1
        ? '<p class="err"><b>Günlük sınıra ulaşıldı.</b> Yeni değerlendirme yapılamıyor.</p>'
        : pct >= 0.8
          ? '<p class="err"><b>Günlük sınıra yaklaşıldı</b> (%' + Math.round(pct * 100) + ").</p>"
          : "",
    cols = [
      ["Gün", "day"],
      ["Kişi", "people"],
      ["Değerlendirme", "start"],
      ["Sorulara geldi", "qa"],
      ["Sonucu bastı", "fin"],
      ["Eleme", "el"],
      ["Sonuç gördü", "res"],
      ["Bilgi azdı", "low"],
      ["Uydu", "fy"],
      ["Kısmen", "fp"],
      ["Uymadı", "fn"],
      ["Yazı yazdı", "yz"],
      ["Senaryo gösterildi", "sg"],
      ["Senaryo cevapladı", "sa"],
      ["Ağ hatası", "ern"],
      ["Zaman aşımı", "ert"],
      ["Diğer hata", "erx"],
      ["Sunucu hatası", "up"],
    ],
    top = d.top || [],
    totF = top.reduce((s, x) => s + x.f, 0),
    t1 = [...top].sort((a, b) => b.f - a.f)[0],
    infl =
      t1 && totF >= 20 && t1.f / totF > 0.25
        ? '<p class="err"><b>' +
          htmlKacis(t1.n) +
          "</b> sonuçların %" +
          Math.round((100 * t1.f) / totF) +
          "'inde 1. sırada. Vektörü şişkin olabilir, kontrol et.</p>"
        : "";
  return (
    warn +
    `<p><b>Bugün:</b> ${t.start} / ${d.max} değerlendirme · ${t.people} farklı kişi</p><p><b>Veri sürümü:</b> ${htmlKacis(DATA_SURUM.ad)}, güncelleme ${DATA_SURUM.tarih}</p><div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse;font-size:.8rem"><tr>${cols.map(([h]) => `<th style="text-align:left;padding:4px">${h}</th>`).join("")}</tr>` +
    d.days.map((r) => `<tr>${cols.map(([, k]) => `<td style="padding:4px;border-top:1px solid var(--bd)">${r[k] ?? 0}</td>`).join("")}</tr>`).join("") +
    `</table></div>` +
    funnelHtml(d.days) +
    katilimHtml(d.days) +
    infl +
    (top.length
      ? '<h3 style="margin:14px 0 4px;font-size:1rem">Son 7 günde en çok önerilen bölümler</h3><div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse;font-size:.85rem"><tr><th style="text-align:left;padding:4px">Bölüm</th><th style="text-align:left;padding:4px">Önerilme</th><th style="text-align:left;padding:4px">1. sırada</th></tr>' +
        top
          .slice(0, 10)
          .map(
            (x) =>
              `<tr><td style="padding:4px;border-top:1px solid var(--bd)">${htmlKacis(x.n)}</td><td style="padding:4px;border-top:1px solid var(--bd)">${x.c}</td><td style="padding:4px;border-top:1px solid var(--bd)">${x.f}</td></tr>`
          )
          .join("") +
        "</table></div>"
      : '<p class="mu">Henüz önerilen bölüm kaydı yok.</p>') +
    '<button id="admcsv" style="margin-top:12px">CSV olarak indir</button><small>Sayaçlar bu sürümden sonrasını gösterir. Kişi sayısı IP adresine göre yaklaşıktır.</small>'
  );
}

export { admCsv, admHtml, funnelHtml };
