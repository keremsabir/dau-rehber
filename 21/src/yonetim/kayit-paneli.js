import { BOYUTLAR, byId, htmlKacis, PROGRAMLAR } from "../temel/temel.js";
import { API, yoneticiOturumu } from "../ag/api.js";

// ---------- Yönetici: izinli kayıtlar (öğrencinin ayrıca izin verdiği cevaplar ve öneriler) ----------
// Sunucu kayıt biçimi (sunucu/kayit.js): { id, d: gün, g: doğrulanmış cevaplar, tk: 1 = profil düzeltilip yeniden hesaplandı,
// p: { v: 14 profil değeri, k: "1010..." bilinen boyutlar, a: kaçınılan boyutlar }, o: [[bölüm kimliği, puan, etiket]], w: hayal bölümler, f: "y" | "p" | "n" }
const SAYFA = 200, // sunucudan bir seferde istenen kayıt
  EN_COK_SAYFA = 10; // yönetici ekranına en çok 2000 kayıt yüklenir (daha fazlası için JSON indir ya da tekrar yükle)
const DUZEY = { LO: "lisans + ön lisans", L: "lisans", O: "ön lisans" };
const GERI = { y: "Uydu", p: "Kısmen", n: "Uymadı" };
const GERI_KODU = Object.keys(GERI);

const bolumAdiBul = (id) => {
  const p = PROGRAMLAR.find((x) => x.id == id);
  return p ? p.n + (p.l == "O" ? " (ön lisans)" : "") : String(id);
};

// Kayıt listesinden doğruluk özeti: genel geri bildirim ve bölüm bazında "1. sıradayken öğrenci ne dedi".
function kayitOzeti(items) {
  const gb = { y: 0, p: 0, n: 0 },
    b = {};
  items.forEach((r) => {
    if (GERI_KODU.includes(r.f)) gb[r.f]++;
    (r.o || []).forEach(([id], i) => {
      const x = b[id] || (b[id] = { id, ad: bolumAdiBul(id), goruldu: 0, ilk: 0, y: 0, p: 0, n: 0 });
      x.goruldu++;
      if (i == 0) {
        x.ilk++;
        if (GERI_KODU.includes(r.f)) x[r.f]++;
      }
    });
  });
  const bolumler = Object.values(b).sort((p, q) => q.ilk - p.ilk || q.goruldu - p.goruldu);
  return { toplam: items.length, gb, geriVeren: gb.y + gb.p + gb.n, bolumler };
}

const td = (h, st = "") => `<td style="padding:4px;border-top:1px solid var(--bd);${st}">${h}</td>`;
const th = (h) => `<th style="text-align:left;padding:4px">${h}</th>`;

function kisiMetni(g) {
  const k = (g && g.kimlik) || {};
  return htmlKacis([k.u, DUZEY[k.lv] || k.lv, k.pt, k.sr ? "sıra " + k.sr : ""].filter(Boolean).join(" · "));
}

// Profilde bilinen ve en yüksek üç boyut
function profilMetni(p) {
  if (!p || !p.v) return "";
  return htmlKacis(
    p.v
      .map((v, i) => ({ v, i }))
      .filter((x) => p.k[x.i] == "1")
      .sort((a, c) => c.v - a.v)
      .slice(0, 3)
      .map((x) => BOYUTLAR[x.i] + " " + x.v)
      .join(", ")
  );
}

function kayitHtml(items, kesildi) {
  if (!items.length) return '<p class="mu">Henüz kayıt yok. Kayıtlar yalnızca aydınlatma penceresindeki isteğe bağlı kutuyu işaretleyenlerden gelir.</p>';
  const o = kayitOzeti(items),
    ilkGun = items[items.length - 1].d,
    sonGun = items[0].d,
    yuzde = (a, c) => (c ? "%" + Math.round((100 * a) / c) : "-");
  const tablo = o.bolumler
    .slice(0, 15)
    .map((x) => {
      const gb = x.y + x.p + x.n;
      return `<tr>${td(htmlKacis(x.ad))}${td(x.goruldu)}${td(x.ilk)}${td(x.y)}${td(x.p)}${td(x.n)}${td(gb >= 3 ? yuzde(x.n, gb) : "-")}</tr>`;
    })
    .join("");
  const son = items
    .slice(0, 20)
    .map((r) => {
      const oneri = (r.o || [])
        .slice(0, 3)
        .map(([id, s]) => htmlKacis(bolumAdiBul(id)) + " (%" + htmlKacis(s) + ")")
        .join("<br>");
      return `<tr>${td(htmlKacis(r.d || ""))}${td(kisiMetni(r.g))}${td(profilMetni(r.p))}${td(oneri)}${td(GERI[r.f] || "-")}${td(r.tk ? "evet" : "")}</tr>`;
    })
    .join("");
  return (
    `<p><b>${o.toplam}</b> kayıt yüklendi (${htmlKacis(ilkGun || "?")} – ${htmlKacis(sonGun || "?")})${kesildi ? ", daha eski kayıtlar da var" : ""}. ` +
    `Geri bildirim veren: <b>${o.geriVeren}</b> (uydu ${o.gb.y}, kısmen ${o.gb.p}, uymadı ${o.gb.n}).</p>` +
    '<h4 style="margin:10px 0 4px">Bölüm bazında doğruluk</h4><p class="mu"><small>"1. sırada" bir bölümün ilk öneri olarak çıkma sayısıdır; Uydu / Kısmen / Uymadı, o durumdaki geri bildirimlerdir. Uymadı oranı yalnızca en az 3 geri bildirim olunca gösterilir.</small></p>' +
    '<div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse;font-size:.85rem"><tr>' +
    ["Bölüm", "Önerildi", "1. sırada", "Uydu", "Kısmen", "Uymadı", "Uymadı %"].map(th).join("") +
    `</tr>${tablo}</table></div>` +
    '<h4 style="margin:10px 0 4px">Son kayıtlar</h4><div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse;font-size:.85rem"><tr>' +
    ["Gün", "Kişi", "Profil (en yüksek 3)", "İlk 3 öneri", "Geri bildirim", "Düzeltilmiş"].map(th).join("") +
    `</tr>${son}</table></div>` +
    '<button id="kytjson" style="margin-top:12px">JSON olarak indir</button> <button id="kytsil" style="margin-top:12px;background:#fff;color:var(--no);border:1.5px solid var(--no);box-shadow:none">Tüm kayıtları sil</button><div id="kytm" class="mu" role="status"></div>'
  );
}

// Sunucudan sayfa sayfa yükler (yeniden eskiye). Dönen: { items, kesildi } ya da oturum bittiyse { oturum: false }.
async function kayitlariYukle() {
  let items = [],
    once = "",
    kesildi = false;
  for (let i = 0; i < EN_COK_SAYFA; i++) {
    const r = await fetch(API, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ kayitlar: 1, n: SAYFA, once, ses: yoneticiOturumu }),
    });
    if (r.status == 403) return { oturum: false };
    const d = await r.json();
    if (!r.ok || !Array.isArray(d.items)) throw 0;
    items = items.concat(d.items);
    once = d.next;
    if (!once) return { items, kesildi: false };
    kesildi = true;
  }
  return { items, kesildi };
}

function jsonIndir(items) {
  const blob = new Blob([JSON.stringify(items, null, 1)], { type: "application/json" }),
    u = URL.createObjectURL(blob),
    a = document.createElement("a");
  a.href = u;
  a.download = "dau-rehber-kayitlar-" + new Date().toISOString().slice(0, 10) + ".json";
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(u), 2000);
}

async function hepsiniSil() {
  const r = await fetch(API, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ kayitSil: 1, onay: "SIL", ses: yoneticiOturumu }),
  });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw 0;
  return d.silinen || 0;
}

// Yönetici panelindeki "Kayıtlı değerlendirmeler" bölümünü bağlar (düğme, indirme, iki adımlı silme)
function kayitPaneliBagla() {
  const yukle = byId("kytyukle"),
    ic = byId("kytic");
  if (!yukle || !ic) return;
  yukle.onclick = async () => {
    ic.textContent = "Yükleniyor...";
    try {
      const d = await kayitlariYukle();
      if (d.oturum === false) {
        ic.textContent = "Oturum süresi doldu. Yönetici bağlantısıyla yeniden giriş yap.";
        return;
      }
      ic.innerHTML = kayitHtml(d.items, d.kesildi);
      const j = byId("kytjson"),
        s = byId("kytsil");
      if (!j) return;
      j.onclick = () => jsonIndir(d.items);
      let hazir = false,
        zaman = 0;
      s.onclick = async () => {
        if (!hazir) {
          hazir = true;
          s.textContent = "Emin misin? Hepsini sil (geri alınamaz)";
          zaman = setTimeout(() => ((hazir = false), (s.textContent = "Tüm kayıtları sil")), 6000);
          return;
        }
        clearTimeout(zaman);
        s.disabled = true;
        try {
          const n = await hepsiniSil();
          ic.innerHTML = '<p class="mu">' + n + " kayıt silindi.</p>";
        } catch {
          byId("kytm").textContent = "Silinemedi, tekrar dene.";
          s.disabled = false;
        }
      };
    } catch {
      ic.textContent = "Kayıtlar alınamadı.";
    }
  };
}

const KAYIT_PANELI_HTML =
  '<h3 style="margin:18px 0 4px;font-size:1rem">Kayıtlı değerlendirmeler (izin verenler)</h3><p class="mu"><small>Yalnızca aydınlatma penceresinde ayrı kutuyu işaretleyen öğrencilerin seçtiği cevaplar, profili ve önerileri; 365 gün saklanır. Yazı, ad ve IP yoktur.</small></p><button id="kytyukle">Kayıtları yükle</button><div id="kytic"></div>';

export { jsonIndir, kayitHtml, KAYIT_PANELI_HTML, kayitOzeti, kayitPaneliBagla };
