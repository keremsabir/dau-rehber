import { bolumAdi, byId, htmlKacis, PROGRAMLAR } from "../temel/temel.js";
import { oturumDurumu } from "../temel/durum.js";
import { tierOf, uyumBandi } from "./sonuc-kartlari.js";

// ===== Tercih sepeti: "Listeme ekle", sıralama, yazdırma. Liste yalnızca bu sayfa açıkken bellekte tutulur (cihaza kaydedilmez). =====
const kucukDugmeStili =
  "margin:0 2px;width:auto;min-width:36px;min-height:36px;padding:4px 9px;font-size:.9rem;background:var(--sf);color:var(--tx);border:1px solid var(--bd);box-shadow:none";

const pickBtn = (p) =>
  `<button type="button" class="pkb noprint" data-pid="${htmlKacis(p.id)}" aria-pressed="false" style="${kucukDugmeStili};margin-top:10px;padding:8px 14px;font-size:.9rem">☆ Listeme ekle</button>`;

function listCard() {
  return `<div class="card pk lst" id="lstc"><h2>Tercih listem</h2><p class="mu noprint" id="lste">Henüz bölüm eklemedin. Kartlardaki "☆ Listeme ekle" düğmesine basarak beğendiklerini buraya biriktir, sırasını değiştir ve yazdır.</p><ol id="lstl" style="padding-left:1.3em"></ol><p class="mu" id="lstn" style="display:none"><small>Bu liste yönlendirme amaçlıdır; kontenjan, ücret ve başvuru şartlarını okuldan doğrula.</small></p><div class="noprint" id="lsta" style="display:none;gap:8px;margin-top:8px"><button type="button" data-a="print" style="margin:0">Listemi yazdır</button><button type="button" data-a="copy" style="margin:0;background:var(--sf);color:var(--tx);border:1px solid var(--bd);box-shadow:none">Kopyala</button></div><div id="lstm" class="mu noprint" role="status" aria-live="polite"></div></div>`;
}

function pickText() {
  const l = (oturumDurumu.pick || []).map((id, i) => {
    const p = PROGRAMLAR.find((q) => q.id == id),
      x = oturumDurumu.all.find((y) => y.p == p),
      t = tierOf(p);
    return i + 1 + ". " + bolumAdi(p) + " — " + uyumBandi(x.s, x.p) + " (%" + x.s + ")" + (t ? " · " + t : "");
  });
  return (
    "Tercih listem (" +
    new Date().toLocaleDateString("tr-TR") +
    ")\n" +
    l.join("\n") +
    "\n\nBu liste ilgi ve yetenek uyumunu gösterir; kabul ihtimali değildir. Kontenjan ve şartları okuldan doğrula."
  );
}

function renderPick() {
  const L = (oturumDurumu.pick = (oturumDurumu.pick || []).filter((id) => PROGRAMLAR.some((q) => q.id == id) && oturumDurumu.all.some((y) => y.p.id == id))),
    ol = byId("lstl");
  if (!ol) return;
  ol.innerHTML = L.map((id, i) => {
    const p = PROGRAMLAR.find((q) => q.id == id),
      x = oturumDurumu.all.find((y) => y.p == p),
      t = tierOf(p);
    return `<li style="margin:8px 0"><b>${htmlKacis(bolumAdi(p))}</b> <span class="mu">${htmlKacis(uyumBandi(x.s, x.p))} · %${x.s}${t ? " · " + htmlKacis(t) : ""}</span><span class="noprint" style="white-space:nowrap;margin-left:6px"><button type="button" class="lsb" data-a="up" data-i="${i}" aria-label="Yukarı taşı" style="${kucukDugmeStili}"${i ? "" : " disabled"}>▲</button><button type="button" class="lsb" data-a="dn" data-i="${i}" aria-label="Aşağı taşı" style="${kucukDugmeStili}"${i < L.length - 1 ? "" : " disabled"}>▼</button><button type="button" class="lsb" data-a="rm" data-i="${i}" aria-label="Listeden çıkar" style="${kucukDugmeStili}">✕</button></span></li>`;
  }).join("");
  byId("lste").style.display = L.length ? "none" : "";
  byId("lstn").style.display = L.length ? "" : "none";
  byId("lsta").style.display = L.length ? "flex" : "none";
  document.querySelectorAll(".pkb").forEach((b) => {
    const on = L.includes(b.dataset.pid);
    b.setAttribute("aria-pressed", on ? "true" : "false");
    b.textContent = on ? "✓ Listende · çıkar" : "☆ Listeme ekle";
  });
  let bar = byId("lstbar");
  if (!bar) {
    bar = document.createElement("button");
    bar.type = "button";
    bar.id = "lstbar";
    bar.style.cssText =
      "position:fixed;right:12px;bottom:calc(12px + env(safe-area-inset-bottom,0px));width:auto;margin:0;padding:10px 16px;border-radius:999px;z-index:20;display:none";
    bar.onclick = () => byId("lstc") && byId("lstc").scrollIntoView({ behavior: "smooth", block: "center" });
    document.body.appendChild(bar);
  }
  bar.textContent = "Tercih listem (" + L.length + ")";
  bar.style.display = L.length ? "" : "none";
}

function bindPick() {
  oturumDurumu.pick = oturumDurumu.pick || [];
  const out = byId("out");
  if (!out._pk) {
    out._pk = 1;
    out.addEventListener("click", async (e) => {
      const b = e.target.closest(".pkb,.lsb,#lsta button");
      if (!b) return;
      const L = oturumDurumu.pick || (oturumDurumu.pick = []);
      if (b.classList.contains("pkb")) {
        const i = L.indexOf(b.dataset.pid);
        if (i >= 0) L.splice(i, 1);
        else L.push(b.dataset.pid);
        renderPick();
        return;
      }
      const a = b.dataset.a,
        i = +b.dataset.i;
      if (a == "up" && i > 0) [L[i - 1], L[i]] = [L[i], L[i - 1]];
      else if (a == "dn" && i < L.length - 1) [L[i + 1], L[i]] = [L[i], L[i + 1]];
      else if (a == "rm") L.splice(i, 1);
      else if (a == "print") return printPick();
      else if (a == "copy") {
        const m = byId("lstm"),
          tx = pickText();
        try {
          await navigator.clipboard.writeText(tx);
          m.textContent = "Liste kopyalandı.";
        } catch {
          m.innerHTML = '<small>Kopyalanamadı. Metni elle seçip kopyala:</small><pre style="white-space:pre-wrap">' + htmlKacis(tx) + "</pre>";
        }
        return;
      }
      renderPick();
    });
  }
  renderPick();
}

function printPick() {
  document.body.classList.add("pl");
  const off = () => {
    document.body.classList.remove("pl");
    window.removeEventListener("afterprint", off);
  };
  window.addEventListener("afterprint", off);
  window.print();
}

export { bindPick, listCard, pickBtn };
