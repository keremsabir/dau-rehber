import { DATA_SURUM } from "../veri/veri.js";
import { bindAsk } from "./neden-yok.js";
import { bindPick } from "./liste.js";
import { bolumAdi, BOYUTLAR, byId, htmlKacis, PROGRAMLAR } from "../temel/temel.js";
import { API, istekJetonu } from "../ag/api.js";
import { girisIhtimali } from "../bilgi/taban-puan.js";
import { oturumDurumu } from "../temel/durum.js";
import { duzeyEtiketi, tierOf } from "./sonuc-kartlari.js";
import { puanIstegi } from "../ag/puan.js";

// ---------- Karşılaştırma, kaydet/paylaş, öneri sayacı ----------
let sonSonuc = null;

// Karşılaştırma listesi: önce önerilenler (5 + 6), sonra kalan tüm programlar alfabetik. Böylece her bölüm seçilebilir.
const CMP_ILK = 11;

const cmpList = (show, oth) => {
  const ilk = [...show, ...oth.slice(0, 6)],
    var_ = new Set(ilk.map((x) => x.p.id)),
    kalan = PROGRAMLAR.filter((p) => !var_.has(p.id))
      .map((p) => ({ p }))
      .sort((a, b) => bolumAdi(a.p).localeCompare(bolumAdi(b.p), "tr"));
  return [...ilk, ...kalan];
};

const cmpOpts = (list, sel) => {
  const o = (x, i) => `<option value="${i}"${i == sel ? " selected" : ""}>${htmlKacis(bolumAdi(x.p))}</option>`,
    ilk = list.slice(0, CMP_ILK),
    son = list.slice(CMP_ILK);
  return (
    '<optgroup label="Önerilerin">' +
    ilk.map((x, i) => o(x, i)).join("") +
    "</optgroup>" +
    (son.length ? '<optgroup label="Diğer tüm bölümler">' + son.map((x, i) => o(x, i + CMP_ILK)).join("") + "</optgroup>" : "")
  );
};

const cmpCard = (list) =>
  list.length < 2
    ? ""
    : '<div class="card noprint" id="cmc"><h2>İki bölümü yan yana karşılaştır</h2><p class="mu">Önerilerinden ya da tüm bölümlerden istediğin ikisini seç.</p><div class="row"><div><label for="cm1">Birinci bölüm</label><select id="cm1">' +
      cmpOpts(list, 0) +
      '</select></div><div><label for="cm2">İkinci bölüm</label><select id="cm2">' +
      cmpOpts(list, 1) +
      '</select></div></div><button id="cmb" style="margin-top:10px">Karşılaştır</button><div id="cmx" aria-live="polite"></div></div>';

const shareCard = () =>
  '<div class="card noprint" id="shc"><h2>Sonucu kaydet veya paylaş</h2><p class="mu">Rehber öğretmenine ya da ailene göstermek için. Yazdıkların değil, yalnızca bölüm listesi paylaşılır.</p><div style="display:flex;gap:8px;flex-wrap:wrap"><button class="shb" data-a="print" style="flex:1;min-width:120px;margin-top:8px">PDF / Yazdır</button><button class="shb" data-a="copy" style="flex:1;min-width:120px;margin-top:8px">Özeti kopyala</button><button class="shb" data-a="share" id="shs" style="flex:1;min-width:120px;margin-top:8px;display:none">Paylaş</button></div><div id="shm" class="mu" style="margin-top:8px"></div></div>';

function summaryText() {
  if (!sonSonuc) return "";
  const l = sonSonuc.show.map((x, i) => {
    const t = tierOf(x.p);
    return i + 1 + ". " + bolumAdi(x.p) + " — " + x.band + " (%" + x.s + ")" + (t ? " · " + t : "");
  });
  return (
    "Bölüm Rehberi özeti (" +
    new Date().toLocaleDateString("tr-TR") +
    ")\n" +
    l.join("\n") +
    "\n\nBu liste ilgi ve yetenek uyumunu gösterir; kabul veya başarı ihtimali değildir. Puan verileri: " +
    DATA_SURUM.ad +
    "."
  );
}

// İki bölümün puanları ve en çok ayrışan boyutların ham değerleri sunucudan gelir (bölüm profilleri tarayıcıda yoktur).
async function cmpRender() {
  const L = sonSonuc.list,
    a = L[+byId("cm1").value],
    b = L[+byId("cm2").value],
    v = sonSonuc.v;
  if (!a || !b) return;
  if (a == b) {
    byId("cmx").innerHTML = '<p class="mu">İki farklı bölüm seç.</p>';
    return;
  }
  const cmx = byId("cmx");
  cmx.setAttribute("aria-busy", "true");
  let d;
  try {
    d = await puanIstegi("karsilastir", { g: oturumDurumu.sonGirdi, a: a.p.id, b: b.p.id });
  } catch {
    cmx.innerHTML = '<p class="err">Hesaplama sunucusuna ulaşılamadı. Biraz sonra tekrar dene.</p>';
    cmx.removeAttribute("aria-busy");
    return;
  }
  if (byId("cm1").value != L.indexOf(a) || byId("cm2").value != L.indexOf(b)) return cmx.removeAttribute("aria-busy"); // bu arada seçim değişti: eski cevap gösterilmez
  const rows = d.rows.map((r) => ({ ...r, n: BOYUTLAR[r.i] })),
    bar = (x) =>
      `<div style="height:6px;border-radius:3px;background:var(--bd)"><div style="height:6px;border-radius:3px;background:var(--btn);width:${Math.max(4, Math.min(100, x * 11))}%"></div></div>`,
    ch = (x) => {
      const o = girisIhtimali(x.p, oturumDurumu.pn, oturumDurumu.pt, oturumDurumu.sr);
      return o ? htmlKacis(o.x) : "Puan/sıra girilmedi";
    };
  cmx.innerHTML =
    '<div style="overflow-x:auto;margin-top:12px"><table style="width:100%;border-collapse:collapse;font-size:.88rem"><tr><th style="text-align:left;padding:4px">&nbsp;</th><th style="text-align:left;padding:4px">' +
    htmlKacis(bolumAdi(a.p)) +
    '</th><th style="text-align:left;padding:4px">' +
    htmlKacis(bolumAdi(b.p)) +
    "</th></tr>" +
    `<tr><td style="padding:4px;border-top:1px solid var(--bd)">Uyum</td><td style="padding:4px;border-top:1px solid var(--bd)">${d.a.band} (%${d.a.s})</td><td style="padding:4px;border-top:1px solid var(--bd)">${d.b.band0} (%${d.b.s})</td></tr>` +
    `<tr><td style="padding:4px;border-top:1px solid var(--bd)">Yeterlilik</td><td style="padding:4px;border-top:1px solid var(--bd)">${ch(a)}</td><td style="padding:4px;border-top:1px solid var(--bd)">${ch(b)}</td></tr>` +
    rows
      .map(
        (r) =>
          `<tr><td style="padding:4px;border-top:1px solid var(--bd)"><b>${htmlKacis(r.n)}</b>${v ? `<br><small>sen: ${duzeyEtiketi(v[r.i] ?? 4)}</small>` : ""}</td><td style="padding:4px;border-top:1px solid var(--bd)">${bar(r.a)}<small>${duzeyEtiketi(r.a)}</small></td><td style="padding:4px;border-top:1px solid var(--bd)">${bar(r.b)}<small>${duzeyEtiketi(r.b)}</small></td></tr>`
      )
      .join("") +
    '</table></div><p class="mu"><small>En çok ayrışan boyutlar gösterilir. "Yüksek" bölümün o özelliği çok istediği anlamına gelir.</small></p>';
  cmx.removeAttribute("aria-busy");
}

function bindExtras(show, oth, v, kn) {
  bindPick();
  const list = cmpList(show, oth);
  sonSonuc = { show, oth, list, v, kn };
  bindAsk();
  if (byId("cmb")) byId("cmb").onclick = cmpRender;
  if (byId("shs") && navigator.share) byId("shs").style.display = "";
  document.querySelectorAll("#shc .shb").forEach((b) => {
    b.onclick = async () => {
      const m = byId("shm"),
        a = b.dataset.a;
      if (a == "print") return window.print();
      const tx = summaryText();
      if (a == "share") {
        try {
          await navigator.share({ title: "Bölüm Rehberi özeti", text: tx });
        } catch {
          // paylaşım penceresi kapatıldı ya da desteklenmiyor: sessizce geç
        }
        return;
      }
      try {
        await navigator.clipboard.writeText(tx);
        m.textContent = "Özet kopyalandı. İstediğin yere yapıştırabilirsin.";
      } catch {
        m.innerHTML = '<small>Kopyalanamadı. Metni elle seçip kopyala:</small><pre style="white-space:pre-wrap">' + htmlKacis(tx) + "</pre>";
      }
    };
  });
}

function recEv(show) {
  if (!istekJetonu) return;
  try {
    fetch(API, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ rec: show.map((x) => bolumAdi(x.p)), token: istekJetonu }),
    }).catch(() => {});
  } catch {
    // sayaç isteği başarısız olursa kullanıcıya yansımaz
  }
}

export { bindExtras, cmpCard, cmpList, recEv, shareCard };
