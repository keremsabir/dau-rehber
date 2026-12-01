// Ek özellikler: aydınlatma/onay, kaldığı yerden devam, sonucu kaydet/paylaş, iki bölüm karşılaştırma, yönetici yardımcıları.
// app.js'ten ÖNCE yüklenir; yalnızca fonksiyon tanımlar, app.js'in değişkenlerini (S, TOK, STEP, P, D...) çağrı anında kullanır.
const DATA_SURUM = { ad: "2026 yerleştirme tablosu (taban puan ve başarı sırası)", tarih: "01.12.2026" };
const dq = (id) => document.getElementById(id);
const LS = {
  get(k) {
    try {
      return localStorage.getItem(k);
    } catch {
      return null;
    }
  },
  set(k, v) {
    try {
      localStorage.setItem(k, v);
    } catch {}
  },
  del(k) {
    try {
      localStorage.removeItem(k);
    } catch {}
  },
};
const esc2 = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

// ---------- Aydınlatma ve onay ----------
const KV_SURUM = "1";
function consentOk() {
  return LS.get("dr_kvkk") == KV_SURUM;
}
function showKvkk() {
  const m = dq("kv");
  if (!m) return;
  m.classList.add("on");
  dq("kvk").style.display = consentOk() ? "" : "none";
  dq("kvx").checked = consentOk();
  dq("kvb").disabled = !dq("kvx").checked;
  dq("kvb").style.display = consentOk() ? "none" : "";
}
function wipeLocal() {
  ["dr_f", "dr_s"].forEach((k) => LS.del(k));
}
function initKvkk() {
  const m = dq("kv");
  if (!m) return;
  dq("kvx").onchange = () => (dq("kvb").disabled = !dq("kvx").checked);
  dq("kvb").onclick = () => {
    if (!dq("kvx").checked) return;
    LS.set("dr_kvkk", KV_SURUM);
    m.classList.remove("on");
  };
  dq("kvk").onclick = () => m.classList.remove("on");
  dq("kvd").onclick = () => {
    wipeLocal();
    dq("kvd").textContent = "Silindi ✓";
  };
  const a = dq("kva");
  if (a)
    a.onclick = (e) => {
      e.preventDefault();
      showKvkk();
    };
  if (!consentOk()) showKvkk();
  const dv = dq("dsv");
  if (dv) dv.textContent = " Puan verileri: " + DATA_SURUM.ad + ", güncelleme " + DATA_SURUM.tarih + ".";
}

// ---------- Kaldığı yerden devam ----------
const DR_FIELDS = ["u", "s", "d", "d2", "pt", "pn", "sr", "t"];
function draftSave() {
  const v = {};
  DR_FIELDS.forEach((k) => {
    if (dq(k)) v[k] = dq(k).value;
  });
  if (!v.t && !v.pn && !v.sr && !v.d) return LS.del("dr_f");
  LS.set("dr_f", JSON.stringify({ ts: Date.now(), v }));
}
function draftRestore() {
  let d;
  try {
    d = JSON.parse(LS.get("dr_f") || "null");
  } catch {}
  if (!d || !d.v || Date.now() - d.ts > 7 * 864e5) return false;
  DR_FIELDS.forEach((k) => {
    if (dq(k) && d.v[k] != null) {
      dq(k).value = d.v[k];
      if (dq(k).tagName == "SELECT") dq(k).dispatchEvent(new Event("change", { bubbles: true }));
    }
  });
  return !!d.v.t;
}
function readAns() {
  const a = { r: {}, c: [], t: {} };
  document.querySelectorAll("#qaw input[type=radio]:checked").forEach((x) => (a.r[x.name] = x.value));
  document.querySelectorAll("#qaw input[name=ch]:checked").forEach((x) => a.c.push(x.value));
  document.querySelectorAll("#qaw textarea").forEach((x) => {
    if (x.value) a.t[x.id] = x.value;
  });
  return a;
}
function snapSave(first) {
  let o = {};
  try {
    o = JSON.parse(LS.get("dr_s") || "{}");
  } catch {}
  if (first || !o.t0) {
    o = {
      t0: Date.now(),
      S: {
        t: S.t,
        u: S.u,
        lv: S.lv,
        pn: S.pn,
        pt: S.pt,
        sr: S.sr,
        wants: (S.wants || []).map((p) => p.id),
        pr: S.pr,
        v1: S.v1,
        sc: S.sc,
      },
    };
  }
  o.tok = TOK;
  o.step = STEP;
  o.ans = readAns();
  LS.set("dr_s", JSON.stringify(o));
}
function snapClear() {
  LS.del("dr_s");
}
function snapResume(o) {
  const n = (x) => (x == null ? NaN : x);
  S = {
    ...o.S,
    pn: n(o.S.pn),
    sr: n(o.S.sr),
    wants: (o.S.wants || []).map((id) => P.find((p) => p.id == id)).filter(Boolean),
  };
  TOK = o.tok;
  STEP = o.step || 1;
  dq("qa").innerHTML = qaHtml();
  WZ = wiz(dq("qaw"), { prog: dq("qp"), fin: 1 });
  dq("fin").onclick = finish;
  const a = o.ans || {};
  Object.entries(a.r || {}).forEach(([nm, v]) => {
    const e = document.querySelector(`#qaw input[name="${nm}"][value="${v}"]`);
    if (e) e.checked = true;
  });
  (a.c || []).forEach((v) => {
    const e = document.querySelector(`#qaw input[name=ch][value="${v}"]`);
    if (e) e.checked = true;
  });
  Object.entries(a.t || {}).forEach(([id, v]) => {
    if (dq(id)) dq(id).value = v;
  });
  const steps = [...dq("qaw").querySelectorAll(".st")];
  let i = steps.findIndex((s) => s.querySelector("input[type=radio]") && !s.querySelector("input:checked"));
  if (i < 0) i = steps.length - 1;
  WZ.show(i);
  ev("qa");
}
function initResume() {
  const base = draftRestore();
  let o = null;
  try {
    o = JSON.parse(LS.get("dr_s") || "null");
  } catch {}
  const fresh = o && o.S && o.tok && Date.now() - o.t0 < 100 * 60 * 1000;
  if (!fresh && o) snapClear();
  if (!fresh && !base) return;
  const mins = fresh ? Math.max(1, Math.round((Date.now() - o.t0) / 60000)) : 0;
  dq("qa").innerHTML =
    '<div class="card" id="rsm"><h2>' +
    (fresh ? "Yarım kalan değerlendirmen var" : "Önceki yazdıkların geri yüklendi") +
    "</h2><p class=\"mu\">" +
    (fresh
      ? "Yaklaşık " + mins + " dakika önce başladığın değerlendirmeye, sorulara kaldığın yerden devam edebilirsin. Yeni hak harcanmaz."
      : "Sayfayı yenilesen de yazdıkların bu cihazda duruyor. İstersen silebilirsin.") +
    "</p>" +
    (fresh ? '<button id="rsb">Kaldığım yerden devam et</button>' : "") +
    '<button id="rsc" style="background:#fff;color:var(--ac);border:1.5px solid var(--ac);box-shadow:none;margin-top:8px">Kayıtlı bilgileri sil</button></div>';
  if (fresh)
    dq("rsb").onclick = () => {
      try {
        snapResume(o);
      } catch {
        snapClear();
        dq("qa").innerHTML = "";
        setMsg('<span class="err">Kayıt geri yüklenemedi, baştan başlaman gerekiyor.</span>');
      }
    };
  dq("rsc").onclick = () => {
    wipeLocal();
    dq("qa").innerHTML = "";
    DR_FIELDS.forEach((k) => {
      if (dq(k) && k != "u" && k != "s") dq(k).value = "";
    });
  };
}
function initPersist() {
  document.addEventListener("input", (e) => {
    if (e.target.closest && e.target.closest("#qaw")) {
      if (S && S.pr) snapSave();
    } else if (DR_FIELDS.includes(e.target.id)) draftSave();
  });
  document.addEventListener("change", (e) => {
    if (e.target.closest && e.target.closest("#qaw")) {
      if (S && S.pr) snapSave();
    } else if (DR_FIELDS.includes(e.target.id)) draftSave();
  });
}

// ---------- Karşılaştırma, kaydet/paylaş, öneri sayacı ----------
let LASTRES = null;
const cmpCard = (list) =>
  list.length < 2
    ? ""
    : '<div class="card noprint" id="cmc"><h2>İki bölümü yan yana karşılaştır</h2><div class="row"><div><select id="cm1">' +
      list.map((x, i) => `<option value="${i}">${esc2(nm(x.p))}</option>`).join("") +
      '</select></div><div><select id="cm2">' +
      list.map((x, i) => `<option value="${i}"${i == 1 ? " selected" : ""}>${esc2(nm(x.p))}</option>`).join("") +
      '</select></div></div><button id="cmb" style="margin-top:10px">Karşılaştır</button><div id="cmx"></div></div>';
const shareCard = () =>
  '<div class="card noprint" id="shc"><h2>Sonucu kaydet veya paylaş</h2><p class="mu">Rehber öğretmenine ya da ailene göstermek için. Yazdıkların değil, yalnızca bölüm listesi paylaşılır.</p><div style="display:flex;gap:8px;flex-wrap:wrap"><button class="shb" data-a="print" style="flex:1;min-width:120px;margin-top:8px">🖨️ PDF / Yazdır</button><button class="shb" data-a="copy" style="flex:1;min-width:120px;margin-top:8px">📋 Özeti kopyala</button><button class="shb" data-a="share" id="shs" style="flex:1;min-width:120px;margin-top:8px;display:none">📤 Paylaş</button></div><div id="shm" class="mu" style="margin-top:8px"></div></div>';
function summaryText() {
  if (!LASTRES) return "";
  const l = LASTRES.show.map((x, i) => {
    const t = tierOf(x.p);
    return i + 1 + ". " + nm(x.p) + " — " + band(x.s) + " (%" + x.s + ")" + (t ? " · " + t : "");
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
const dlv2 = (x) => (x >= 7 ? "yüksek" : x <= 3 ? "düşük" : "orta");
function cmpRender() {
  const L = LASTRES.list,
    a = L[+dq("cm1").value],
    b = L[+dq("cm2").value],
    v = LASTRES.v,
    kn = LASTRES.kn;
  if (!a || !b) return;
  if (a == b) {
    dq("cmx").innerHTML = '<p class="mu">İki farklı bölüm seç.</p>';
    return;
  }
  const rows = D.map((n, i) => ({ n, i, a: a.p.v[i] ?? 4, b: b.p.v[i] ?? 4, d: Math.abs((a.p.v[i] ?? 4) - (b.p.v[i] ?? 4)) }))
    .filter((r) => GR[r.i] != "T" && (!kn || kn[r.i]))
    .sort((x, y) => y.d - x.d)
    .slice(0, 8);
  const bar = (x) => `<div style="height:6px;border-radius:3px;background:var(--bd)"><div style="height:6px;border-radius:3px;background:var(--btn);width:${Math.max(4, Math.min(100, x * 11))}%"></div></div>`;
  const ch = (x) => {
    const o = cc(x.p, S.pn, S.pt, S.sr);
    return o ? esc2(o.x) : "Puan/sıra girilmedi";
  };
  dq("cmx").innerHTML =
    '<div style="overflow-x:auto;margin-top:12px"><table style="width:100%;border-collapse:collapse;font-size:.88rem"><tr><th style="text-align:left;padding:4px">&nbsp;</th><th style="text-align:left;padding:4px">' +
    esc2(nm(a.p)) +
    '</th><th style="text-align:left;padding:4px">' +
    esc2(nm(b.p)) +
    "</th></tr>" +
    `<tr><td style="padding:4px;border-top:1px solid var(--bd)">Uyum</td><td style="padding:4px;border-top:1px solid var(--bd)">${band(a.s)} (%${a.s})</td><td style="padding:4px;border-top:1px solid var(--bd)">${band(b.s)} (%${b.s})</td></tr>` +
    `<tr><td style="padding:4px;border-top:1px solid var(--bd)">Yeterlilik</td><td style="padding:4px;border-top:1px solid var(--bd)">${ch(a)}</td><td style="padding:4px;border-top:1px solid var(--bd)">${ch(b)}</td></tr>` +
    rows
      .map(
        (r) =>
          `<tr><td style="padding:4px;border-top:1px solid var(--bd)"><b>${esc2(r.n)}</b>${v ? `<br><small>sen: ${dlv2(v[r.i] ?? 4)}</small>` : ""}</td><td style="padding:4px;border-top:1px solid var(--bd)">${bar(r.a)}<small>${dlv2(r.a)}</small></td><td style="padding:4px;border-top:1px solid var(--bd)">${bar(r.b)}<small>${dlv2(r.b)}</small></td></tr>`,
      )
      .join("") +
    '</table></div><p class="mu"><small>En çok ayrışan boyutlar gösterilir. "Yüksek" bölümün o özelliği çok istediği anlamına gelir.</small></p>';
}
function bindExtras(show, oth, v, kn) {
  const list = [...show, ...oth.slice(0, 6)];
  LASTRES = { show, oth, list, v, kn };
  if (dq("cmb")) dq("cmb").onclick = cmpRender;
  if (dq("shs") && navigator.share) dq("shs").style.display = "";
  document.querySelectorAll("#shc .shb").forEach((b) => {
    b.onclick = async () => {
      const m = dq("shm"),
        a = b.dataset.a;
      if (a == "print") return window.print();
      const tx = summaryText();
      if (a == "share") {
        try {
          await navigator.share({ title: "Bölüm Rehberi özeti", text: tx });
        } catch {}
        return;
      }
      try {
        await navigator.clipboard.writeText(tx);
        m.textContent = "Özet kopyalandı. İstediğin yere yapıştırabilirsin.";
      } catch {
        m.innerHTML = "<small>Kopyalanamadı. Metni elle seçip kopyala:</small><pre style=\"white-space:pre-wrap\">" + esc2(tx) + "</pre>";
      }
    };
  });
}
function recEv(show) {
  if (!TOK) return;
  try {
    fetch(API, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ rec: show.map((x) => nm(x.p)), token: TOK }),
    }).catch(() => {});
  } catch {}
}

// ---------- Yönetici yardımcıları ----------
let ADM_LAST = null;
function admCsv() {
  if (!ADM_LAST) return;
  const q = (c) => '"' + String(c ?? "").replace(/"/g, '""') + '"',
    H = ["gun", "kisi", "degerlendirme", "sorulara_geldi", "sonucu_basti", "eleme", "sonuc_gordu", "bilgi_azdi", "uydu", "kismen", "uymadi", "ag_hatasi", "zaman_asimi", "diger_hata", "sunucu_hatasi"],
    K = ["day", "people", "start", "qa", "fin", "el", "res", "low", "fy", "fp", "fn", "ern", "ert", "erx", "up"];
  const lines = [H.join(",")].concat(ADM_LAST.days.map((r) => K.map((k) => q(r[k] ?? 0)).join(",")));
  lines.push("", "bolum,onerilme,1_sirada");
  (ADM_LAST.top || []).forEach((t) => lines.push([q(t.n), t.c, t.f].join(",")));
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
function admHtml(d) {
  ADM_LAST = d;
  const t = d.days[0],
    pct = d.max ? t.start / d.max : 0,
    warn =
      pct >= 1
        ? '<p class="err"><b>⚠️ Günlük sınıra ulaşıldı.</b> Yeni değerlendirme yapılamıyor.</p>'
        : pct >= 0.8
          ? '<p class="err"><b>⚠️ Günlük sınıra yaklaşıldı</b> (%' + Math.round(pct * 100) + ").</p>"
          : "",
    cols = [["Gün", "day"], ["Kişi", "people"], ["Değerlendirme", "start"], ["Sorulara geldi", "qa"], ["Sonucu bastı", "fin"], ["Eleme", "el"], ["Sonuç gördü", "res"], ["Bilgi azdı", "low"], ["👍", "fy"], ["🤔", "fp"], ["👎", "fn"], ["Ağ hatası", "ern"], ["Zaman aşımı", "ert"], ["Diğer hata", "erx"], ["Sunucu hatası", "up"]],
    top = d.top || [],
    totF = top.reduce((s, x) => s + x.f, 0),
    t1 = [...top].sort((a, b) => b.f - a.f)[0],
    infl = t1 && totF >= 20 && t1.f / totF > 0.25 ? '<p class="err"><b>⚠️ ' + esc2(t1.n) + "</b> sonuçların %" + Math.round((100 * t1.f) / totF) + "'inde 1. sırada. Vektörü şişkin olabilir, kontrol et.</p>" : "";
  return (
    warn +
    `<p><b>Bugün:</b> ${t.start} / ${d.max} değerlendirme · ${t.people} farklı kişi</p><p><b>Veri sürümü:</b> ${esc2(DATA_SURUM.ad)}, güncelleme ${DATA_SURUM.tarih}</p><div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse;font-size:.8rem"><tr>${cols.map(([h]) => `<th style="text-align:left;padding:4px">${h}</th>`).join("")}</tr>` +
    d.days.map((r) => `<tr>${cols.map(([, k]) => `<td style="padding:4px;border-top:1px solid var(--bd)">${r[k] ?? 0}</td>`).join("")}</tr>`).join("") +
    `</table></div>` +
    infl +
    (top.length
      ? '<h3 style="margin:14px 0 4px;font-size:1rem">Son 7 günde en çok önerilen bölümler</h3><div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse;font-size:.85rem"><tr><th style="text-align:left;padding:4px">Bölüm</th><th style="text-align:left;padding:4px">Önerilme</th><th style="text-align:left;padding:4px">1. sırada</th></tr>' +
        top.slice(0, 10).map((x) => `<tr><td style="padding:4px;border-top:1px solid var(--bd)">${esc2(x.n)}</td><td style="padding:4px;border-top:1px solid var(--bd)">${x.c}</td><td style="padding:4px;border-top:1px solid var(--bd)">${x.f}</td></tr>`).join("") +
        "</table></div>"
      : '<p class="mu">Henüz önerilen bölüm kaydı yok.</p>') +
    '<button id="admcsv" style="margin-top:12px">CSV olarak indir</button><small>Sayaçlar bu sürümden sonrasını gösterir. Kişi sayısı IP adresine göre yaklaşıktır.</small>'
  );
}
window.addEventListener("load", () => {
  initKvkk();
  initPersist();
  initResume();
});
