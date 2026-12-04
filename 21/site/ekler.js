// Ek özellikler: aydınlatma/onay, kaldığı yerden devam, sonucu kaydet/paylaş, iki bölüm karşılaştırma, yönetici yardımcıları.
// app.js'ten ÖNCE yüklenir; yalnızca fonksiyon tanımlar, app.js'in değişkenlerini (S, TOK, STEP, P, D...) çağrı anında kullanır.
const DATA_SURUM = { ad: "2026 yerleştirme tablosu (taban puan ve başarı sırası)", tarih: "01.12.2026" };
const dq = (id) => document.getElementById(id);

// ---- Yapay zekâ çıktısı denetimi ----
// DeepSeek'in yazdığı serbest metin ekrana basılmadan önce süzülür. Süzmeye takılan madde ekranda gösterilmez (sessizce atılır);
// atılan sayısı AIG.red'de tutulur. Denetlenenler: bağlantı/kod, başka alfabe (Çince, Kiril), İngilizce talimat sızıntısı,
// "garanti" türü vaatler, kaynakta olmayan sayısal iddia (kontenjan, ücret, maaş, yüzde...), aşırı uzunluk.
const AIG = { red: 0, son: [] };
const AI_YASAK = /https?:\/\/|www\.|[<>{}]|```|[Ѐ-ӿ一-鿿぀-ヿ가-힯؀-ۿ]|\b(ignore|previous instructions|system prompt|as an ai|language model|assistant)\b/i;
const AI_VAAT = /garanti|kesin(likle)? (iş|işe|bul|kazan|yerleş|başar)|mutlaka (iş|işe|bul|kazan|başar)|yüzde yüz|%\s*100\b|iş bulursun|işsiz kalmazsın|en iyi (okul|üniversite)|dünyanın en|türkiye'nin en/i;
const AI_VAAT_OLUMSUZ = /(yok|değil|vermez|verilmez|vermiyor|olmaz|sunmaz|sunulmaz|söz(ü)? verilemez|verme)\b/i;
const AI_IDDIA = /kontenjan|ücret|harç|burs|maaş|\bTL\b|₺|dolar|euro|€|%|yüzde|istihdam|mezun(lar)?ının|ünlü mezun|sıralama|taban|puan/i;
// İngilizce arayüzde AI cevapları İngilizce gelir; aynı denetimin İngilizce karşılıkları
const AI_VAAT_EN = /guarantee|(definitely|certainly|surely) (get|find|win|succeed|be placed)|100\s?%|you will (definitely|certainly|surely)|never (be )?unemployed|best (school|university)|world'?s (best|top)|turkey'?s (best|top)/i;
const AI_VAAT_OLUMSUZ_EN = /\b(no|not|never|cannot|without)\b|n't/i;
const AI_IDDIA_EN = /quota|tuition|\bfees?\b|scholarship|salary|\bTL\b|₺|dollar|euro|€|%|percent|employment rate|alumni|ranking|cut-?off|\bscores?\b/i;
const aiSayi = (s) => (String(s).match(/\d+(?:[.,]\d+)?/g) || []).map((x) => x.replace(",", "."));
// s: denetlenecek metin; izin: bu metinde geçmesine izin verilen kaynak (okul notu, hesaplanan gerçekler, öğrencinin yazdıkları)
function aiOk(s, izin, max) {
  if (typeof s != "string") return false;
  const t = s.trim();
  if (!t || t.length > (max || 400)) return false;
  if (AI_YASAK.test(t)) return false;
  const en = typeof LANG != "undefined" && LANG === "en";
  if ((en ? AI_VAAT_EN : AI_VAAT).test(t) && !(en ? AI_VAAT_OLUMSUZ_EN : AI_VAAT_OLUMSUZ).test(t)) return false;
  if ((en ? AI_IDDIA_EN : AI_IDDIA).test(t)) {
    const var_ = new Set(aiSayi(izin || ""));
    if (aiSayi(t).some((n) => !var_.has(n))) return false;
  }
  return true;
}
// Tek metin: geçerse temizlenmiş metin, geçmezse "" döner.
function aiTxt(s, izin, max) {
  const t = typeof s == "string" ? s.replace(/\s+/g, " ").trim() : "";
  if (aiOk(t, izin, max)) return t;
  if (t) {
    AIG.red++;
    if (AIG.son.length < 20) AIG.son.push(t.slice(0, 120));
  }
  return "";
}
// Liste: yalnızca geçen maddeler kalır.
function aiList(a, izin, max, n) {
  return (Array.isArray(a) ? a : []).map((x) => aiTxt(x, izin, max)).filter(Boolean).slice(0, n || 6);
}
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
const esc2 = (s) => esc(s); // tek kaçışlama fonksiyonu (app.js)

// ---------- Aydınlatma ve onay ----------
const KV_SURUM = "1";
function consentOk() {
  return LS.get("dr_kvkk") == KV_SURUM;
}
let KV_ONCE = null,
  KV_BEKLE = false;
function kvKapat() {
  const m = dq("kv");
  if (!m) return;
  m.classList.remove("on");
  if (KV_ONCE && KV_ONCE.focus) KV_ONCE.focus({ preventScroll: true });
}
function showKvkk() {
  const m = dq("kv");
  if (!m) return;
  KV_ONCE = document.activeElement;
  m.classList.add("on");
  setTimeout(() => {
    const h = dq("kvh");
    if (h) {
      h.setAttribute("tabindex", "-1");
      h.focus({ preventScroll: true });
    }
  }, 30);
  dq("kvk").style.display = "";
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
    kvKapat();
    if (KV_BEKLE) {
      KV_BEKLE = false;
      const g = dq("go");
      if (g && !g.disabled) g.click();
    }
  };
  dq("kvk").onclick = () => ((KV_BEKLE = false), kvKapat());
  // Klavye: Esc yalnızca onay zaten verilmişse kapatır; Tab pencerenin içinde döner
  document.addEventListener("keydown", (ev) => {
    if (!m.classList.contains("on")) return;
    if (ev.key == "Escape") return ((KV_BEKLE = false), kvKapat());
    if (ev.key != "Tab") return;
    const f = [...m.querySelectorAll("button,input,a[href]")].filter((x) => !x.disabled && x.offsetParent !== null);
    if (!f.length) return;
    const ilk = f[0],
      son = f[f.length - 1];
    if (ev.shiftKey && (document.activeElement == ilk || document.activeElement == dq("kvh"))) (ev.preventDefault(), son.focus());
    else if (!ev.shiftKey && document.activeElement == son) (ev.preventDefault(), ilk.focus());
  });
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
  const dv = dq("dsv");
  if (dv) dv.textContent = " Puan verileri: " + DATA_SURUM.ad + ", güncelleme " + DATA_SURUM.tarih + ".";
}

// ---------- Kaldığı yerden devam ----------
const DR_FIELDS = ["u", "s", "d", "d2", "pt", "pn", "sr", "t"];
function draftSave() {
  if (!consentOk()) return; // rıza verilmeden yazılanlar cihaza kaydedilmez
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
  a.m = a.m || [];
  document.querySelectorAll("#qaw input[name^=dqm]:checked,#qaw input[name=al]:checked,#qaw input[name=av]:checked").forEach((x) => a.m.push([x.name, x.value]));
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
  o.q = S.quick !== false;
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
  (a.m || []).forEach(([n, v]) => {
    const e = document.querySelector(`#qaw input[name="${n}"][value="${v}"]`);
    if (e) e.checked = true;
  });
  initQaMode(o.q !== false);
  (a.c || []).forEach((v) => {
    const e = document.querySelector(`#qaw input[name=ch][value="${v}"]`);
    if (e) e.checked = true;
  });
  Object.entries(a.t || {}).forEach(([id, v]) => {
    if (dq(id)) dq(id).value = v;
  });
  const steps = [...dq("qaw").querySelectorAll(".st")].filter((e) => !e.hidden);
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
// Karşılaştırma listesi: önce önerilenler (5 + 6), sonra kalan tüm programlar alfabetik. Böylece her bölüm seçilebilir.
const CMP_ILK = 11;
const cmpList = (show, oth) => {
  const ilk = [...show, ...oth.slice(0, 6)],
    var_ = new Set(ilk.map((x) => x.p.id)),
    kalan = (S.all || []).filter((x) => !var_.has(x.p.id)).sort((a, b) => nm(a.p).localeCompare(nm(b.p), "tr"));
  return [...ilk, ...kalan];
};
const cmpOpts = (list, sel) => {
  const o = (x, i) => `<option value="${i}"${i == sel ? " selected" : ""}>${esc2(nm(x.p))}</option>`,
    ilk = list.slice(0, CMP_ILK),
    son = list.slice(CMP_ILK);
  return '<optgroup label="Önerilerin">' + ilk.map((x, i) => o(x, i)).join("") + "</optgroup>" + (son.length ? '<optgroup label="Diğer tüm bölümler">' + son.map((x, i) => o(x, i + CMP_ILK)).join("") + "</optgroup>" : "");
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
  '<div class="card noprint" id="shc"><h2>Sonucu kaydet veya paylaş</h2><p class="mu">Rehber öğretmenine ya da ailene göstermek için. Yazdıkların değil, yalnızca bölüm listesi paylaşılır.</p><div style="display:flex;gap:8px;flex-wrap:wrap"><button class="shb" data-a="print" style="flex:1;min-width:120px;margin-top:8px">🖨️ PDF / Yazdır</button><button class="shb" data-a="copy" style="flex:1;min-width:120px;margin-top:8px">📋 Özeti kopyala</button><button class="shb" data-a="share" id="shs" style="flex:1;min-width:120px;margin-top:8px;display:none">📤 Paylaş</button></div><div id="shm" class="mu" style="margin-top:8px"></div></div>';
function summaryText() {
  if (!LASTRES) return "";
  const l = LASTRES.show.map((x, i) => {
    const t = tierOf(x.p);
    return i + 1 + ". " + nm(x.p) + " — " + band(x.s, x.p) + " (%" + x.s + ")" + (t ? " · " + t : "");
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
    `<tr><td style="padding:4px;border-top:1px solid var(--bd)">Uyum</td><td style="padding:4px;border-top:1px solid var(--bd)">${band(a.s, a.p)} (%${a.s})</td><td style="padding:4px;border-top:1px solid var(--bd)">${band(b.s)} (%${b.s})</td></tr>` +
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
  bindPick();
  const list = cmpList(show, oth);
  LASTRES = { show, oth, list, v, kn };
  bindAsk();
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
    H = ["gun", "kisi", "degerlendirme", "sorulara_geldi", "sonucu_basti", "eleme", "sonuc_gordu", "bilgi_azdi", "uydu", "kismen", "uymadi", "yazi_yazdi", "senaryo_gosterildi", "senaryo_cevapladi", "ag_hatasi", "zaman_asimi", "diger_hata", "sunucu_hatasi"],
    K = ["day", "people", "start", "qa", "fin", "el", "res", "low", "fy", "fp", "fn", "yz", "sg", "sa", "ern", "ert", "erx", "up"];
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
// Yazı ve senaryo katılımı: bu özelliklerin gerçekten kullanılıp kullanılmadığını gösterir
function katilimHtml(days) {
  const S = (k) => days.reduce((s, x) => s + (x[k] || 0), 0),
    pc = (a, b) => (b ? " (%" + Math.round((100 * a) / b) + ")" : ""),
    st = S("start"), yz = S("yz"), sg = S("sg"), sa = S("sa");
  if (!st) return "";
  return (
    '<h3 style="margin:14px 0 4px;font-size:1rem">Yazı ve senaryo katılımı (son 7 gün)</h3><ul style="margin:4px 0;padding-left:20px;font-size:.9rem">' +
    "<li>Yazı yazan: <b>" + yz + "</b>" + pc(yz, st) + " <span class=\"mu\">(başlayanlara göre)</span></li>" +
    "<li>Senaryo adımını gören: <b>" + sg + "</b>" + pc(sg, st) + " <span class=\"mu\">(başlayanlara göre)</span></li>" +
    "<li>En az bir senaryo cevaplayan: <b>" + sa + "</b>" + pc(sa, sg) + " <span class=\"mu\">(senaryoyu görenlere göre)</span></li></ul>"
  );
}
function funnelHtml(days) {
  const S = (k) => days.reduce((s, x) => s + (x[k] || 0), 0),
    st = [["Başladı (değerlendirme)", S("start")], ["Sorulara geldi", S("qa")], ["Sonucu istedi", S("fin")], ["Sonucu gördü", S("res")]],
    mx = Math.max(1, ...st.map((x) => x[1])); // sonuç sayısı başlayandan fazla çıkabilir; çubuk taşmasın
  if (!st[0][1]) return "";
  return (
    '<h3 style="margin:14px 0 4px;font-size:1rem">Hangi aşamada bırakıyorlar? (son 7 gün)</h3>' +
    st
      .map(([n, v], i) => {
        const w = Math.min(100, Math.round((100 * v) / mx)), kayip = i && st[i - 1][1] ? Math.round(100 * (1 - v / st[i - 1][1])) : 0;
        return '<div style="margin:6px 0"><div style="display:flex;justify-content:space-between;font-size:.85rem"><span>' + n + "</span><b>" + v + (i && kayip > 0 ? ' <span class="mu">(önceki aşamadan %' + kayip + " düştü)</span>" : "") + '</b></div><div style="background:var(--bd);border-radius:8px;height:14px;overflow:hidden"><div style="background:var(--ac);border-radius:8px;height:14px;width:' + w + '%"></div></div></div>';
      })
      .join("") +
    '<small class="mu">Sorulara gelen sayısı yalnızca yazı sonrası ek sorulara geçenleri içerir; sonucu doğrudan görenler bu basamağı atlayabilir.</small>'
  );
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
    cols = [["Gün", "day"], ["Kişi", "people"], ["Değerlendirme", "start"], ["Sorulara geldi", "qa"], ["Sonucu bastı", "fin"], ["Eleme", "el"], ["Sonuç gördü", "res"], ["Bilgi azdı", "low"], ["👍", "fy"], ["🤔", "fp"], ["👎", "fn"], ["Yazı yazdı", "yz"], ["Senaryo gösterildi", "sg"], ["Senaryo cevapladı", "sa"], ["Ağ hatası", "ern"], ["Zaman aşımı", "ert"], ["Diğer hata", "erx"], ["Sunucu hatası", "up"]],
    top = d.top || [],
    totF = top.reduce((s, x) => s + x.f, 0),
    t1 = [...top].sort((a, b) => b.f - a.f)[0],
    infl = t1 && totF >= 20 && t1.f / totF > 0.25 ? '<p class="err"><b>⚠️ ' + esc2(t1.n) + "</b> sonuçların %" + Math.round((100 * t1.f) / totF) + "'inde 1. sırada. Vektörü şişkin olabilir, kontrol et.</p>" : "";
  return (
    warn +
    `<p><b>Bugün:</b> ${t.start} / ${d.max} değerlendirme · ${t.people} farklı kişi</p><p><b>Veri sürümü:</b> ${esc2(DATA_SURUM.ad)}, güncelleme ${DATA_SURUM.tarih}</p><div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse;font-size:.8rem"><tr>${cols.map(([h]) => `<th style="text-align:left;padding:4px">${h}</th>`).join("")}</tr>` +
    d.days.map((r) => `<tr>${cols.map(([, k]) => `<td style="padding:4px;border-top:1px solid var(--bd)">${r[k] ?? 0}</td>`).join("")}</tr>`).join("") +
    `</table></div>` +
    funnelHtml(d.days) +
    katilimHtml(d.days) +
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
  initA11y();
  initKvkk();
  initPersist();
  initResume();
});

// ===== Sonuçtan sonra soru: "Neden şu bölüm çıkmadı?" (yapay zekâ kullanmaz, hak harcamaz, en fazla 5 soru) =====
const ASK_MAX = 5;
function askCard() {
  const opts = [...P].sort((a, b) => nm(a).localeCompare(nm(b), "tr")).map((p) => `<option value="${esc2(p.id)}">${esc2(nm(p))}</option>`).join("");
  return `<div class="card noprint" id="askc"><h2>Merak ettiğin bir bölüm var mı?</h2><p class="mu">Bir bölüm seç; önerilerde neden çıkmadığını ya da hangi sırada olduğunu söyleyeyim. En fazla ${ASK_MAX} soru sorabilirsin.</p><label for="askS">Bölüm</label><select id="askS">${opts}</select><button id="askB" type="button">Neden çıkmadı?</button><div id="askR" aria-live="polite" style="margin-top:10px"></div></div>`;
}
function whyNot(p) {
  const x = S.all.find((y) => y.p == p),
    pr = S.pool.findIndex((y) => y.p == p) + 1,
    L = [];
  if (S.show.some((y) => y.p == p)) return "<p>Bu bölüm zaten önerilerinin arasında, yukarıdaki kartına bak.</p>";
  if (!S.lv.includes(p.l)) L.push("Seçtiğin düzeyde (lisans / ön lisans) değil.");
  if (!ok(p, S.u)) L.push("Uyruk seçimine göre bu programa başvuru açık olmayabilir.");
  const b = bl(p, S.sr, S.pt);
  if (b) L.push(b.k == "tur" ? `${esc2(b.a)} için ${esc2(b.t)} puan türü gerekiyor; sen ${esc2(S.pt || "puan türü belirtmedin")}.` : `${esc2(b.a)} için başarı sırası ${b.m.toLocaleString("tr-TR")} ve daha iyi olmalı; senin sıran ${S.sr.toLocaleString("tr-TR")}.`);
  if (elOut(p)) L.push("Evet / Hayır sorularındaki cevapların bu bölümün temel şartlarıyla uyuşmadı.");
  if (x) exclReasons(x).forEach((r) => L.push(esc2(r.charAt(0).toLocaleUpperCase("tr") + r.slice(1)) + "."));
  if ((S.al || []).length && !alanOf(p).some((id) => S.al.includes(id)) && !(S.wants || []).includes(p)) L.push("Seçtiğin ilgi alanlarının dışında kaldığı için puanı biraz düştü.");
  const o = ovc(p);
  if (!L.length) {
    const son = Math.min(...S.show.map((y) => y.s));
    L.push(`Elemeye takılmadı ama puanı ${x ? x.s : "?"}; önerilen en düşük puan ${son}. Uygun ${S.pool.length} program arasında ${pr}. sırada.`);
  }
  return "<ul>" + L.map((t) => "<li>" + t + "</li>").join("") + "</ul>" + (o.cf.length ? `<p class="mu">En çok çatışan yönler: ${esc2(o.cf.join(", "))}.</p>` : "") + (o.ov.length ? `<p class="mu">Örtüşen yönler: ${esc2(o.ov.join(", "))}.</p>` : "");
}
function bindAsk() {
  const b = document.getElementById("askB");
  if (!b) return;
  let n = 0;
  b.onclick = () => {
    const r = document.getElementById("askR");
    if (n >= ASK_MAX) {
      r.textContent = "Bu sonuç için soru hakkın doldu. Daha fazlası için bölüm kartlarındaki ayrıntılara bakabilirsin.";
      return;
    }
    const p = P.find((q) => q.id == document.getElementById("askS").value);
    if (!p) return;
    n++;
    r.innerHTML = `<b>${esc2(nm(p))}</b>${whyNot(p)}<small class="mu">Kalan soru hakkı: ${ASK_MAX - n}</small>`;
  };
}

// ===== Okunabilirlik: yazı boyutu ve yüksek kontrast =====
function initA11y() {
  const root = document.documentElement;
  let st = { f: 0, h: 0 };
  try {
    st = { ...st, ...JSON.parse(LS.get("dr_a11y") || "{}") };
  } catch {}
  const uy = () => {
    root.classList.remove("fs1", "fs2", "fs3", "hc");
    if (st.f) root.classList.add("fs" + st.f);
    if (st.h) root.classList.add("hc");
    LS.set("dr_a11y", JSON.stringify(st));
    const c = document.getElementById("a11hc");
    if (c) c.setAttribute("aria-pressed", st.h ? "true" : "false");
  };
  const bar = document.createElement("div");
  bar.setAttribute("role", "group");
  bar.setAttribute("aria-label", "Okunabilirlik ayarları");
  bar.style.cssText = "display:flex;gap:6px;justify-content:flex-end;max-width:760px;margin:0 auto;padding:6px 16px 0";
  const mk = (id, t, lbl, fn) => {
    const b = document.createElement("button");
    b.type = "button";
    b.id = id;
    b.textContent = t;
    b.setAttribute("aria-label", lbl);
    b.style.cssText = "margin:0;width:auto;padding:6px 10px;font-size:.85rem;background:var(--sf);color:var(--tx);border:1px solid var(--bd);box-shadow:none";
    b.onclick = fn;
    bar.appendChild(b);
  };
  mk("a11m", "A−", "Yazıyı küçült", () => ((st.f = Math.max(0, st.f - 1)), uy()));
  mk("a11p", "A+", "Yazıyı büyüt", () => ((st.f = Math.min(3, st.f + 1)), uy()));
  mk("a11hc", "Kontrast", "Yüksek kontrastı aç veya kapat", () => ((st.h = st.h ? 0 : 1), uy()));
  document.body.insertBefore(bar, document.body.firstChild);
  uy();
  if (/^test\./.test(location.hostname)) {
    const t = document.createElement("div");
    t.textContent = "TEST SÜRÜMÜ: gerçek öğrenciler için değildir";
    t.style.cssText = "background:#d9480f;color:#fff;text-align:center;font-weight:700;padding:6px";
    document.body.insertBefore(t, document.body.firstChild);
  }
}

// ===== Tercih sepeti: "Listeme ekle", sıralama, yazdırma. Liste yalnızca bu sayfa açıkken bellekte tutulur (cihaza kaydedilmez). =====
const PB = "margin:0 2px;width:auto;padding:4px 9px;font-size:.8rem;background:var(--sf);color:var(--tx);border:1px solid var(--bd);box-shadow:none";
const pickBtn = (p) => `<button type="button" class="pkb noprint" data-pid="${esc2(p.id)}" aria-pressed="false" style="${PB};margin-top:10px;padding:8px 14px;font-size:.9rem">☆ Listeme ekle</button>`;
function listCard() {
  return `<div class="card pk lst" id="lstc"><h2>Tercih listem</h2><p class="mu noprint" id="lste">Henüz bölüm eklemedin. Kartlardaki "☆ Listeme ekle" düğmesine basarak beğendiklerini buraya biriktir, sırasını değiştir ve yazdır.</p><ol id="lstl" style="padding-left:1.3em"></ol><p class="mu" id="lstn" style="display:none"><small>Bu liste yönlendirme amaçlıdır; kontenjan, ücret ve başvuru şartlarını okuldan doğrula.</small></p><div class="noprint" id="lsta" style="display:none;gap:8px;margin-top:8px"><button type="button" data-a="print" style="margin:0">Listemi yazdır</button><button type="button" data-a="copy" style="margin:0;background:var(--sf);color:var(--tx);border:1px solid var(--bd);box-shadow:none">Kopyala</button></div><div id="lstm" class="mu noprint" role="status" aria-live="polite"></div></div>`;
}
function pickText() {
  const l = (S.pick || []).map((id, i) => {
    const p = P.find((q) => q.id == id),
      x = S.all.find((y) => y.p == p),
      t = tierOf(p);
    return i + 1 + ". " + nm(p) + " — " + band(x.s, x.p) + " (%" + x.s + ")" + (t ? " · " + t : "");
  });
  return "Tercih listem (" + new Date().toLocaleDateString("tr-TR") + ")\n" + l.join("\n") + "\n\nBu liste ilgi ve yetenek uyumunu gösterir; kabul ihtimali değildir. Kontenjan ve şartları okuldan doğrula.";
}
function renderPick() {
  const L = (S.pick = (S.pick || []).filter((id) => P.some((q) => q.id == id) && S.all.some((y) => y.p.id == id))),
    ol = dq("lstl");
  if (!ol) return;
  ol.innerHTML = L.map((id, i) => {
    const p = P.find((q) => q.id == id),
      x = S.all.find((y) => y.p == p),
      t = tierOf(p);
    return `<li style="margin:8px 0"><b>${esc2(nm(p))}</b> <span class="mu">${esc2(band(x.s, x.p))} · %${x.s}${t ? " · " + esc2(t) : ""}</span><span class="noprint" style="white-space:nowrap;margin-left:6px"><button type="button" class="lsb" data-a="up" data-i="${i}" aria-label="Yukarı taşı" style="${PB}"${i ? "" : " disabled"}>▲</button><button type="button" class="lsb" data-a="dn" data-i="${i}" aria-label="Aşağı taşı" style="${PB}"${i < L.length - 1 ? "" : " disabled"}>▼</button><button type="button" class="lsb" data-a="rm" data-i="${i}" aria-label="Listeden çıkar" style="${PB}">✕</button></span></li>`;
  }).join("");
  dq("lste").style.display = L.length ? "none" : "";
  dq("lstn").style.display = L.length ? "" : "none";
  dq("lsta").style.display = L.length ? "flex" : "none";
  document.querySelectorAll(".pkb").forEach((b) => {
    const on = L.includes(b.dataset.pid);
    b.setAttribute("aria-pressed", on ? "true" : "false");
    b.textContent = on ? "✓ Listende · çıkar" : "☆ Listeme ekle";
  });
  let bar = dq("lstbar");
  if (!bar) {
    bar = document.createElement("button");
    bar.type = "button";
    bar.id = "lstbar";
    bar.style.cssText = "position:fixed;right:12px;bottom:calc(12px + env(safe-area-inset-bottom,0px));width:auto;margin:0;padding:10px 16px;border-radius:999px;z-index:20;display:none";
    bar.onclick = () => dq("lstc") && dq("lstc").scrollIntoView({ behavior: "smooth", block: "center" });
    document.body.appendChild(bar);
  }
  bar.textContent = "Tercih listem (" + L.length + ")";
  bar.style.display = L.length ? "" : "none";
}
function bindPick() {
  S.pick = S.pick || [];
  const out = dq("out");
  if (!out._pk) {
    out._pk = 1;
    out.addEventListener("click", async (e) => {
      const b = e.target.closest(".pkb,.lsb,#lsta button");
      if (!b) return;
      const L = S.pick || (S.pick = []);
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
        const m = dq("lstm"),
          tx = pickText();
        try {
          await navigator.clipboard.writeText(tx);
          m.textContent = "Liste kopyalandı.";
        } catch {
          m.innerHTML = '<small>Kopyalanamadı. Metni elle seçip kopyala:</small><pre style="white-space:pre-wrap">' + esc2(tx) + "</pre>";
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

// ===== Alan ilgisi: öğrencinin seçtiği alanlardaki bölümlere hafif öne çıkarma (14 özellikten bağımsız ayrı katman) =====
const ALAN = [["sag", "Sağlık"], ["muh", "Mühendislik ve teknoloji"], ["bil", "Bilişim ve yazılım"], ["huk", "Hukuk ve siyaset"], ["isl", "İşletme ve ekonomi"], ["egt", "Eğitim"], ["san", "Sanat ve tasarım"], ["tur", "Turizm ve yemek"], ["ilt", "İletişim ve medya"], ["spo", "Spor"], ["bilm", "Bilim"]];
const ALAN_BONUS = 12;
const ALAN_KURAL = [
  ["sag", /Tıp|Tıbbi|Diş|Eczac|Hemşire|Fizyoterapi|Beslenme|Ebelik|Paramedik|Sağlık|Ameliyathane|Anestezi|Diyaliz|Radyoterapi|İlk ve Acil|Ortopedik|Görüntüleme|Biyomedikal|Psikoloji$/],
  ["muh", /Mühendisliği|Elektrik ve Elektronik Teknolojisi|Harita|İnşaat Teknolojisi|Biyomedikal Cihaz|Mimarlık$/],
  ["bil", /Bilgisayar|Yazılım|Yapay Zeka|Bilişim|Bilgi Güvenliği|Yönetim Bilişim|Dijital Oyun/],
  ["huk", /^Hukuk|Uluslararası İlişkiler|Siyaset|Kamu Yönetimi/],
  ["isl", /^İşletme$|İşletme Mühendisliği|İktisat|Finans|Muhasebe|Pazarlama|İnsan Kaynakları|Uluslararası Ticaret|Aktüerya|Sağlık Yönetimi|Yönetim Bilişim|Endüstri/],
  ["egt", /Öğretmenliği|Rehberlik/],
  ["san", /Mimarlık|Görsel İletişim|Dijital Oyun|Radyo, Televizyon|Arkeoloji ve Sanat|Müzik/],
  ["tur", /Gastronomi|Turizm|Rekreasyon|Aşçılık|Pastacılık|Sivil Havacılık/],
  ["ilt", /Halkla İlişkiler|Radyo, Televizyon|Görsel İletişim|Yeni Medya|Mütercim|Türk Dili/],
  ["spo", /Egzersiz ve Spor|Rekreasyon|Fizyoterapi/],
  ["bilm", /^Fizik|^Kimya|Matematik ve Bilgisayar|İstatistik ve Bilgisayar|Moleküler Biyoloji|Aktüerya|^Psikoloji$/],
];
const alanOf = (p) => ALAN_KURAL.filter(([, r]) => r.test(p.n)).map(([id]) => id);
const alanTag = (p) => {
  const e = alanOf(p).filter((id) => (S.al || []).includes(id));
  return e.length ? '<span class="tag">İlgilendiğin alan: ' + esc2(ALAN.find((a) => a[0] == e[0])[1]) + "</span>" : "";
};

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
function dreamCard(x, i) {
  const p = x.p,
    v = S.v,
    kn = S.kn,
    pv = (i) => p.v[i] ?? 4,
    guc = D.map((n, i) => i).filter((i) => kn[i] && v[i] >= 6 && pv(i) >= 6).sort((a, b) => Math.min(v[b], pv(b)) - Math.min(v[a], pv(a))).slice(0, 3),
    zor = D.map((n, i) => i).filter((i) => kn[i] && v[i] <= 4 && pv(i) >= 7).sort((a, b) => pv(b) - v[b] - (pv(a) - v[a])).slice(0, 3),
    bil = D.map((n, i) => i).filter((i) => !kn[i] && pv(i) >= 7 && GR[i] != "T").slice(0, 3),
    ad = (i) => esc2(D[i].toLocaleLowerCase("tr")),
    b = bl(p, S.sr, S.pt),
    o = typeof cc == "function" ? cc(p, S.pn, S.pt, S.sr) : null,
    notlar = [];
  if (b) notlar.push(b.k == "tur" ? esc2(b.a) + " için " + esc2(b.t) + " puan türü gerekiyor." : esc2(b.a) + " için başarı sırası " + b.m.toLocaleString("tr-TR") + " ve daha iyi olmalı; senin sıran " + S.sr.toLocaleString("tr-TR") + ".");
  else if (o) notlar.push(esc2(o.x));
  if (elOut(p)) notlar.push('Evet / Hayır sorularında bu bölümün temel şartlarına "Hayır" dedin; yine de bölümü merak ediyorsan şartları okuldan öğren.');
  if (x.cs && x.cs.low.length) notlar.unshift('<b style="color:var(--no)">Yeterlilik karşılanmadı:</b> bu bölümün asıl istediği yönlerde (' + x.cs.low.map(ad).join(", ") + ') eksik olduğunu belirttin. Bu yönde kendini geliştirirsen bölüm sana uygun olabilir; bir danışmanla da konuşabilirsin.');
  const alan = alanOf(p).filter((id) => (S.al || []).includes(id));
  return `<div class="card noprint" style="border-left:4px solid var(--btn)"><h2>Hayalin: ${esc2(nm(p))}</h2><p>Uyum: <b>${esc2(band(x.s, x.p))} · %${x.s}</b>. Bu oran seni bu bölümden vazgeçirmek için değil, nelerin seni desteklediğini ve nelere hazırlanman gerektiğini göstermek için.</p>${alan.length ? "<p class='mu'><small>İlgilendiğin alanlardan biri: " + esc2(ALAN.find((a) => a[0] == alan[0])[1]) + ".</small></p>" : ""}<p><b style="color:var(--ok)">Güçlü yanların:</b> ${guc.length ? guc.map(ad).join(", ") + " alanlarında bölümün istediği düzeye yakınsın." : "Henüz bölümle belirgin örtüşen bir yön yakalayamadık; kaydırıcılarla ve detaylı sorularla netleşir."}</p>${zor.length ? '<p><b style="color:var(--no)">Seni zorlayabilecekler:</b> ' + zor.map(ad).join(", ") + ".</p><ul>" + zor.map((i) => "<li>" + esc2(DREAM_ONERI[i]) + "</li>").join("") + "</ul>" : ""}${bil.length ? '<p class="mu"><small>Henüz öğrenemediğimiz ama bölümün istediği yönler: ' + bil.map(ad).join(", ") + ". Detaylı sonuç sorularıyla netleşir.</small></p>" : ""}${notlar.length ? "<p><b>Puan ve şartlar:</b> " + notlar.join(" ") + "</p>" : ""}<div id="yl${i}"></div></div>`;
}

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
const REQ = {
  "Bilgisayar Mühendisliği": [0, 5, 12], "Yazılım Mühendisliği": [0, 5, 12], "Yapay Zeka Mühendisliği": [0, 5, 7, 12],
  "Bilişim Sistemleri Mühendisliği": [0, 5], "Bilişim Sistemleri ve Teknolojileri": [0, 5], "Bilgi Güvenliği Teknolojisi": [0, 5, 12],
  "Elektrik ve Elektronik Mühendisliği": [0, 12, 7], "Elektronik ve Haberleşme Mühendisliği": [0, 12, 7],
  "Elektrik ve Yenilenebilir Enerji Mühendisliği": [0, 12, 7], "Enerji Sistemleri Mühendisliği": [0, 12, 7],
  "Makine Mühendisliği": [0, 3, 12], "Mekatronik Mühendisliği": [0, 3, 5], "İnşaat Mühendisliği": [0, 3, 12],
  "Endüstri Mühendisliği": [0, 6], "İşletme Mühendisliği": [0, 6], "Biyomedikal Mühendisliği": [0, 7, 3],
  "Mimarlık": [1, 0, 12, 3], "İç Mimarlık": [1, 12, 3],
  "Hukuk": [4, 12, 2], "Psikoloji": [2, 7, 4], "Rehberlik ve Psikolojik Danışmanlık": [2, 4],
  "Fizik": [0, 7, 12], "Kimya": [7, 3, 12], "Matematik ve Bilgisayar Bilimleri": [0, 7], "İstatistik ve Bilgisayar Bilimleri": [0, 7],
  "Aktüerya Bilimleri": [0, 12], "Moleküler Biyoloji ve Genetik": [7, 3, 12], "Arkeoloji ve Sanat Tarihi": [7, 4],
  "İngilizce Mütercim-Tercümanlık": [4], "Türk Dili ve Edebiyatı": [4, 1],
  "Tıp": [7, 2, 12], "Diş Hekimliği": [2, 12, 7], "Eczacılık": [7, 12], "Hemşirelik": [2], "Fizyoterapi ve Rehabilitasyon": [2, 7],
  "Beslenme ve Diyetetik": [2, 7], "Ebelik": [2, 7], "Paramedik": [2], "Egzersiz ve Spor Bilimleri": [2, 3], "Sağlık Yönetimi": [6, 2],
  "İşletme": [6], "İktisat": [0, 4], "Finans, Bankacılık ve Sigortacılık": [0, 12], "Muhasebe ve Finans Yönetimi": [0, 12],
  "Pazarlama": [6, 2, 1], "İnsan Kaynakları Yönetimi": [2, 6], "Uluslararası İlişkiler": [4, 2], "Siyaset Bilimi": [4, 2],
  "Kamu Yönetimi": [2, 4], "Uluslararası Ticaret ve İşletmecilik": [6], "Yönetim Bilişim Sistemleri": [5, 0],
  "Halkla İlişkiler ve Reklamcılık": [2, 4, 1], "Radyo, Televizyon ve Sinema": [1], "Görsel İletişim Tasarımı": [1, 3],
  "Dijital Oyun Tasarımı": [1, 5], "Yeni Medya ve İletişim": [1, 5, 4], "Gastronomi ve Mutfak Sanatları": [3, 1],
  "Turizm İşletmeciliği": [2, 6], "Rekreasyon": [2, 3], "Okul Öncesi Öğretmenliği": [2, 1, 3], "Sınıf Öğretmenliği": [2, 4],
  "Özel Eğitim Öğretmenliği": [2, 3], "İngilizce Öğretmenliği": [4, 2], "Türkçe Öğretmenliği": [4, 2],
  "İlköğretim Matematik Öğretmenliği": [0, 2], "Müzik Öğretmenliği": [1, 2],
  "Bilgisayar ve Öğretim Teknolojileri Öğretmenliği": [5, 2], "Sosyal Bilgiler Öğretmenliği": [4, 2],
  "Bilgisayar Programcılığı": [5, 0], "Bilişim Güvenliği Teknolojisi": [5], "Biyomedikal Cihaz Teknolojisi": [3, 0],
  "Bilgisayar Teknolojileri ve Programlama": [5], "Aşçılık": [3], "Pastacılık ve Ekmekçilik": [3, 1],
  "Sivil Havacılık Kabin Hizmetleri": [2], "Turizm ve Otel İşletmeciliği": [2], "Ağız ve Diş Sağlığı": [2],
  "Ameliyathane Hizmetleri": [12, 2], "Anestezi": [12, 7], "Diyaliz": [2], "Fizyoterapi": [2],
  "Elektrik ve Elektronik Teknolojisi": [3, 0], "Harita ve Kadastro": [0, 3], "İnşaat Teknolojisi": [3, 0],
  "Kurumsal Bilişim Uzmanlığı": [5], "Muhasebe ve Vergi Uygulamaları": [0, 12], "Tıbbi Dökümantasyon ve Sekreterlik": [12, 4],
  "Yapay Zeka Operatörlüğü": [5], "Radyoterapi": [12, 2], "İlk ve Acil Yardım": [2], "Ortopedik Protez ve Ortez": [3, 2],
  "Tıbbi Görüntüleme Teknikleri": [12, 2],
};
const coreDims = (p) => REQ[p.n] || p.v.map((x, i) => [x, i]).filter(([x, i]) => x >= CORE_ESIK && GR[i] != "T").map(([, i]) => i);
const coreState = (p, v, kn) => {
  const c = coreDims(p);
  return { low: c.filter((i) => kn[i] && v[i] <= CORE_LOW), unk: c.filter((i) => !kn[i]), mid: c.filter((i) => kn[i] && v[i] > CORE_LOW && v[i] < 6).map((i) => [i, v[i]]) };
};
const corePen = (cs) => (cs.low.length ? Math.min(45, 25 + 10 * (cs.low.length - 1)) : 0) + (cs.unk.length ? CORE_PEN_UNK : 0) + (cs.mid ? cs.mid.reduce((a, [, x]) => a + 7 * (6 - x), 0) : 0);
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
  if ((S.coreRound || 0) >= 3) return false;
  const say = new Map();
  show.forEach((x) => coreState(x.p, v, kn).unk.forEach((d) => say.set(d, (say.get(d) || 0) + 1)));
  const dims = [...say.keys()].filter((d) => CORE_SORU[d]).sort((a, b) => say.get(b) - say.get(a));
  S.coreRound = (S.coreRound || 0) + 1;
  if (!dims.length) return false;
  const ps = (d) => show.filter((x) => coreState(x.p, v, kn).unk.includes(d)).map((x) => nm(x.p)).slice(0, 3).join(", ");
  if (dq("cg")) dq("cg").remove();
  const rd = (n, i, t) => '<label class="rd"><input type="radio" name="' + n + '" value="' + i + '">' + esc2(t) + "</label>";
  dq("qa").insertAdjacentHTML(
    "beforeend",
    '<div class="card" id="cg"><h2>Bir şeyi netleştirelim</h2><p class="mu">Önerdiğimiz bölümlerin asıl istediği bazı yetenekler cevaplarında görünmedi. Yanlış öneri vermemek için bu soruların hepsini cevaplaman gerekiyor.</p>' +
      dims.map((d) => '<div class="qb" style="margin-bottom:12px"><p style="font-weight:600;margin:0 0 4px">' + esc2(CORE_SORU[d]) + '</p><p class="mu" style="margin:0 0 8px"><small>Örneğin: ' + esc2(ps(d)) + '</small></p><div class="opts" style="grid-template-columns:repeat(3,1fr)">' + rd("cg" + d, 0, "İyiyim") + rd("cg" + d, 1, "Orta") + rd("cg" + d, 2, "Zorlanırım") + "</div></div>").join("") +
      '<button id="cgb" type="button">Devam</button></div>',
  );
  dq("cgb").onclick = () => {
    S.ve = S.ve || [];
    dims.forEach((d) => {
      const c = document.querySelector("input[name=cg" + d + "]:checked");
      if (c) ((S.ve[d] = [8, 5, 2][+c.value]), ((S.veCg = S.veCg || {})[d] = S.ve[d]));
    });
    if (dims.some((d) => S.ve[d] == null)) {
      setMsg("Devam etmek için bütün soruları cevapla. Bu bölümlerin olmazsa olmaz yetenekleri bunlar.");
      return;
    }
    setMsg("");
    dq("cg").remove();
    dq("out").scrollIntoView({ behavior: "smooth" });
    finish();
  };
  dq("cg").scrollIntoView({ behavior: "smooth" });
  return true;
}
function coreNote(x) {
  const ad = (i) => esc2(D[i].toLocaleLowerCase("tr"));
  if (!x.cs) return "";
  if (x.cs.low.length) return '<div style="color:var(--no);margin-top:8px"><b>Yeterlilik karşılanmadı:</b> bu bölümün asıl istediği yönlerde (' + x.cs.low.map(ad).join(", ") + ') eksik olduğunu belirttin. Bu yönde kendini geliştirirsen bölüm sana uygun olabilir.</div>';
  if (x.cs.unk.length) return '<div class="mu" style="margin-top:8px"><small>Bu bölümün asıl istediği yönler (' + x.cs.unk.map(ad).join(", ") + ") hakkında cevaplarında bilgi yoktu; puanı biraz düşük tuttuk.</small></div>";
  return "";
}

// Her alanda kendini "iyi/çok" (veya "hiç/az") gören öğrenciye sıralamanın ayırt edici olmadığını söyler.
function flatNote() {
  const ve = (S.ve || []).filter((x) => x != null);
  if (ve.length < 11) return "";
  const hi = ve.filter((x) => x >= 7).length,
    lo = ve.filter((x) => x <= 3).length;
  if (hi >= 11)
    return '<div class="card" style="border-left:4px solid var(--ac,#2a6)"><b>Çok alanda kendini güçlü gördün.</b> Bu yüzden birçok bölüm sana uyuyor ve sıralama ayırt edici değil. Önceliğini belirlemek için "Hangi alanlar ilgini çekiyor?" ve "Mezun olunca en çok neyi önemsiyorsun?" sorularına dikkatle cevap ver, sonra sonucu yenile.</div>';
  if (lo >= 11)
    return '<div class="card" style="border-left:4px solid var(--no,#c33)"><b>Çoğu alanda zorlandığını söyledin.</b> Aşağıdaki bölümler seni en az zorlayacak olanlar; yine de bir rehber öğretmenle konuşmanı öneririz.</div>';
  return "";
}

// ===== 2. aşama: bölüme özel yetenekler ve ince ayrım soruları =====
// Genel 14 boyut aileyi bulur; bu yetenekler aynı ailedeki kardeş bölümleri (yazılım/donanım, tıp/diş, hukuk/kamu...) ayırır.
const SK = [
  "Üç boyutlu / uzamsal düşünme", "Soyut matematik", "Mantık ve algoritma", "Çok bilgiyi ezberleme", "Kan, yara ve hastane ortamı",
  "İnsana sabır ve empati", "Tartışma ve savunma", "Çok metin okuma", "Yazılı anlatım", "Yabancı dil rahatlığı",
  "Devre ve donanım merakı", "Kod yazma sabrı", "Veri ve istatistik yorumlama", "Laboratuvar ve deney titizliği", "Hassas el becerisi",
  "Görsel estetik", "Hikâye ve medya üretimi", "Saha ve şantiye çalışması", "Yönetme ve organize etme", "Satış ve ikna",
  "Muhasebe ve finans titizliği", "Çocuklarla çalışma", "Stres altında hızlı karar", "Fiziksel dayanıklılık", "Müzik ve sanatsal performans",
  "Kamera ve sahne önü", "Mutfak ve yemek yapma", "Misafir ağırlama ve hizmet",
];
const SKREQ_S = {
  "Bilgisayar Mühendisliği": "2:8,11:8,1:7,12:5", "Yazılım Mühendisliği": "2:8,11:9,1:6", "Yapay Zeka Mühendisliği": "1:8,12:8,2:8,11:7",
  "Bilişim Sistemleri Mühendisliği": "2:7,11:7,12:6,18:5", "Bilişim Sistemleri ve Teknolojileri": "2:6,11:6,12:6", "Bilgi Güvenliği Teknolojisi": "2:7,11:6,10:5",
  "Elektrik ve Elektronik Mühendisliği": "10:8,1:8,2:6", "Elektronik ve Haberleşme Mühendisliği": "10:8,1:8", "Elektrik ve Yenilenebilir Enerji Mühendisliği": "10:7,1:7,17:5",
  "Enerji Sistemleri Mühendisliği": "1:7,10:6,17:5", "Makine Mühendisliği": "0:8,1:7,14:6", "Mekatronik Mühendisliği": "10:7,0:7,2:6,14:6",
  "İnşaat Mühendisliği": "0:8,17:8,1:7", "Endüstri Mühendisliği": "12:8,18:7,1:6", "İşletme Mühendisliği": "18:7,12:7,19:5",
  "Biyomedikal Mühendisliği": "10:6,13:6,4:5,1:7", "Mimarlık": "0:9,15:8,14:6,1:6", "İç Mimarlık": "0:8,15:9,14:6",
  "Hukuk": "6:8,7:8,8:8,3:6", "Psikoloji": "5:8,7:6,12:6,8:6", "Rehberlik ve Psikolojik Danışmanlık": "5:9,6:5,8:6",
  "Fizik": "1:9,13:6,12:6", "Kimya": "13:9,1:6,3:6", "Matematik ve Bilgisayar Bilimleri": "1:9,2:7", "İstatistik ve Bilgisayar Bilimleri": "1:8,12:9,2:6",
  "Aktüerya Bilimleri": "1:8,12:8,20:7", "Moleküler Biyoloji ve Genetik": "13:9,3:7,12:6", "Arkeoloji ve Sanat Tarihi": "7:7,17:7,3:6,8:6",
  "İngilizce Mütercim-Tercümanlık": "9:9,8:8,7:6", "Türk Dili ve Edebiyatı": "7:8,8:9,16:6", "Tıp": "3:9,4:8,5:7,22:6",
  "Diş Hekimliği": "14:9,4:7,3:8,5:6", "Eczacılık": "13:8,3:8,20:5", "Hemşirelik": "4:8,5:8,22:7,23:7", "Fizyoterapi ve Rehabilitasyon": "5:7,23:7,3:6,14:6",
  "Beslenme ve Diyetetik": "3:6,13:5,5:7", "Ebelik": "4:8,5:8,22:7", "Paramedik": "22:9,4:8,23:8", "Egzersiz ve Spor Bilimleri": "23:8,5:6",
  "Sağlık Yönetimi": "18:8,7:5,20:5", "İşletme": "18:7,19:6", "İktisat": "1:7,12:7,7:6", "Finans, Bankacılık ve Sigortacılık": "12:8,20:8,1:6",
  "Muhasebe ve Finans Yönetimi": "20:9,12:6", "Pazarlama": "19:8,15:5,16:6", "İnsan Kaynakları Yönetimi": "5:6,18:7,6:5",
  "Uluslararası İlişkiler": "9:8,7:8,6:7", "Siyaset Bilimi": "7:8,6:7,8:7", "Kamu Yönetimi": "7:6,18:6", "Uluslararası Ticaret ve İşletmecilik": "19:7,9:7,20:6",
  "Yönetim Bilişim Sistemleri": "11:5,12:7,18:6", "Halkla İlişkiler ve Reklamcılık": "6:7,8:7,16:6,25:6", "Radyo, Televizyon ve Sinema": "16:9,25:6,15:7",
  "Görsel İletişim Tasarımı": "15:9,16:6,0:6", "Dijital Oyun Tasarımı": "15:7,11:7,16:7,2:6", "Yeni Medya ve İletişim": "16:8,15:6,8:6",
  "Gastronomi ve Mutfak Sanatları": "26:9,14:6,23:7", "Turizm İşletmeciliği": "27:8,9:7,19:5", "Rekreasyon": "5:6,23:7,18:6",
  "Okul Öncesi Öğretmenliği": "21:9,5:8,16:5", "Sınıf Öğretmenliği": "21:8,5:7,6:6,8:6", "Özel Eğitim Öğretmenliği": "21:8,5:9",
  "İngilizce Öğretmenliği": "9:9,6:6,5:6", "Türkçe Öğretmenliği": "8:8,6:6,5:6", "İlköğretim Matematik Öğretmenliği": "1:7,6:6,5:6",
  "Müzik Öğretmenliği": "24:9,21:5,5:6", "Bilgisayar ve Öğretim Teknolojileri Öğretmenliği": "11:6,5:6,6:5", "Sosyal Bilgiler Öğretmenliği": "7:7,6:6,5:6",
  "Bilgisayar Programcılığı": "11:7,2:6", "Bilişim Güvenliği Teknolojisi": "2:6,10:5", "Biyomedikal Cihaz Teknolojisi": "10:6,14:6,4:4",
  "Bilgisayar Teknolojileri ve Programlama": "11:6,2:5", "Aşçılık": "26:8,14:6,23:7", "Pastacılık ve Ekmekçilik": "26:8,14:7,15:6,23:6",
  "Sivil Havacılık Kabin Hizmetleri": "27:8,9:7,22:6,23:5", "Turizm ve Otel İşletmeciliği": "27:8,9:6", "Ağız ve Diş Sağlığı": "14:7,4:6,5:6",
  "Ameliyathane Hizmetleri": "4:8,14:7,22:7", "Anestezi": "4:8,22:8,3:6", "Diyaliz": "4:7,5:7", "Fizyoterapi": "5:6,23:6,14:5",
  "Elektrik ve Elektronik Teknolojisi": "10:7,14:6", "Harita ve Kadastro": "17:7,0:6,1:5", "İnşaat Teknolojisi": "17:7,0:6,14:5",
  "Kurumsal Bilişim Uzmanlığı": "11:5,12:5,2:5", "Muhasebe ve Vergi Uygulamaları": "20:8,12:5", "Tıbbi Dökümantasyon ve Sekreterlik": "8:5,20:5,7:5",
  "Yapay Zeka Operatörlüğü": "2:6,11:5,12:5", "Radyoterapi": "4:7,22:6,3:5", "İlk ve Acil Yardım": "22:9,4:8,23:7",
  "Ortopedik Protez ve Ortez": "14:8,0:6,5:5", "Tıbbi Görüntüleme Teknikleri": "4:6,10:5,3:5",
};
const SKREQ = Object.fromEntries(
  Object.entries(SKREQ_S).map(([n, s]) => [n, Object.fromEntries(s.split(",").map((x) => x.split(":").map(Number)))]),
);
// Soru: [metin, [[seçenek, {yetenek: ağırlık}], ...]]. L = 3 kademeli (rahatım/orta/zorlanırım), diğerleri seçmeli.
const L3 = (q, s, a, b, c) => [q, [[a, { [s]: 3 }], [b, {}], [c, { [s]: -3 }]]];
const FQ = [
  ["Bir yazılım projesinde seni en çok ne heyecanlandırır?", [["Ekranı ve kullanıcının gördüğü tasarımı kurmak", { 15: 2, 11: 1 }], ["Arka planda çalışan mantığı ve algoritmayı yazmak", { 2: 3, 11: 2 }], ["Veriden öğrenen, tahmin yapan sistemler kurmak", { 12: 3, 1: 2, 2: 1 }], ["Cihaz, devre ve sensör gibi donanımla uğraşmak", { 10: 3, 14: 1 }], ["Sistemleri korumak, açık aramak", { 2: 2, 11: 1 }]]],
  ["Mühendislikte hangisi sana daha yakın?", [["Bina, köprü, yol gibi yapılar", { 0: 2, 17: 3 }], ["Makine ve mekanik sistemler", { 0: 2, 14: 2 }], ["Elektrik, elektronik ve haberleşme", { 10: 3, 1: 1 }], ["Üretimi ve süreçleri verimli hale getirmek", { 12: 2, 18: 3 }]]],
  ["Sağlıkta hangisi sana daha çok uyar?", [["İnsanlarla konuşup onlara destek olmak", { 5: 3 }], ["Hareket ve egzersizle iyileştirmek", { 23: 3, 5: 1 }], ["Cihazlarla görüntüleme ve ölçüm yapmak", { 10: 2, 4: 1 }], ["İlaç ve laboratuvar çalışması", { 13: 3, 3: 1 }], ["Ameliyat ve acil müdahale", { 22: 3, 4: 2, 14: 1 }]]],
  L3("Kod hatasını saatlerce ayıklamaya sabrın?", 11, "Bulmaca gibi severim", "Gerekirse yaparım", "Çabuk sıkılırım"),
  L3("Soyut matematikle (ispat, denklem) uzun süre uğraşmak", 1, "Keyif alırım", "Gerekirse yaparım", "Zorlanırım"),
  L3("Elektrik devresi, motor, sensör gibi parçalarla uğraşmak", 10, "Rahatım", "Olur", "İstemem"),
  L3("Bir nesnenin üç boyutlu halini zihninde döndürmek", 0, "Kolay gelir", "Orta", "Zor gelir"),
  L3("Hastanede kan, yara ve acil durumlar görmek", 4, "Rahatım", "Alışabilirim", "Çok rahatsız eder"),
  L3("Çok bilgiyi yıllarca ezberleyip sınav vermek", 3, "Güçlüyüm", "Orta", "Zorlanırım"),
  L3("Acil durumda soğukkanlı karar vermek", 22, "Rahatım", "Orta", "Panik yaparım"),
  L3("Elle çok hassas ve küçük işler (diş, alet, saat tamiri)", 14, "Çok iyiyim", "Orta", "Beceriksizim"),
  L3("Hasta, yaşlı ya da zorlanan insanlarla sabırla ilgilenmek", 5, "Rahatım", "Orta", "Zorlanırım"),
  L3("Bir görüşü savunup karşı tarafı ikna etmek", 6, "Severim", "Orta", "Kaçınırım"),
  L3("Günde onlarca sayfa metin, kanun, makale okumak", 7, "Severim", "Olur", "Sıkılırım"),
  L3("Yabancı dilde (İngilizce) okumak ve konuşmak", 9, "Rahatım", "Orta", "Zorlanırım"),
  L3("Laboratuvarda deney, ölçüm ve titiz tekrar", 13, "Severim", "Olur", "Sıkılırım"),
  L3("Tablolardan ve grafiklerden sonuç çıkarmak", 12, "Severim", "Orta", "Zorlanırım"),
  L3("Para, hesap ve rakamları titizlikle kontrol etmek", 20, "Titizimdir", "Orta", "Sıkılırım"),
  L3("Bir ekibi yönetmek, iş dağıtmak", 18, "Severim", "Orta", "Kaçınırım"),
  L3("Bir ürün ya da fikri satmak, ikna etmek", 19, "Severim", "Orta", "İstemem"),
  L3("Küçük çocuklarla uzun süre ilgilenmek, ders anlatmak", 21, "Severim", "Orta", "Zorlanırım"),
  L3("Dış mekân, şantiye ve arazi çalışması", 17, "Severim", "Olur", "İstemem"),
  L3("Saatlerce ayakta çalışmak, fiziksel yorgunluk", 23, "Rahatım", "Orta", "Zorlanırım"),
  L3("Renk, düzen ve görsel estetik konusunda kendin", 15, "Güçlüyüm", "Orta", "Zayıfım"),
  L3("Hikâye, video ve içerik kurgulamak", 16, "Severim", "Orta", "İstemem"),
  L3("Kamera ya da sahne önünde konuşmak", 25, "Rahatım", "Orta", "Çekinirim"),
  L3("Mutfakta yoğun tempoda yemek yapmak", 26, "Severim", "Orta", "İstemem"),
  L3("Gelen kişiyi karşılayıp memnun etmek", 27, "Severim", "Orta", "Sıkılırım"),
  L3("Müzik, ritim ve sanatsal performans", 24, "Yeteneğim var", "Orta", "Yok"),
  L3("Uzun yazılı metin yazmak", 8, "Severim", "Orta", "Zorlanırım"),
];
const skVal = (s) => (S.sk && S.sk[s] != null ? Math.max(0, Math.min(10, 5 + S.sk[s])) : null);
function skState(p) {
  const q = SKREQ[p.n] || {},
    low = [];
  Object.entries(q).forEach(([s, r]) => {
    const x = skVal(+s);
    if (x != null && r >= 8 && x <= 3) low.push(+s);
  });
  return { low };
}
function skAdj(p) {
  const q = SKREQ[p.n] || {};
  const pens = [];
  let bon = 0;
  Object.entries(q).forEach(([s, r]) => {
    const x = skVal(+s);
    if (x == null) return;
    const d = x - r;
    if (d < 0) pens.push(Math.min(14, -d * 3));
    else bon += x >= 7 && r >= 7 ? 1.5 : 0.7;
  });
  // Çok beceri isteyen bölümler haksız cezalanmasın: en büyük eksik tam, diğerleri %35 sayılır
  pens.sort((a, b) => b - a);
  const pen = (pens[0] || 0) + 0.35 * pens.slice(1).reduce((t, v) => t + v, 0);
  // Ödül en fazla +2 (bölüm sadece az şey istediği için puan kazanmasın); ceza %40 yumuşatıldı
  return Math.max(-20, Math.min(2, bon) - pen * 0.6);
}
// Adaylar arasında en çok ayrım yapan soruları seçer (açgözlü). Çok az fark varsa hiç soru sormaz.
// Aile sorularının ana boyutu: bu boyuta "Hiç/Az" dediysen soru gizlenir (0 yazılım, 1 mühendislik, 2 sağlık)
const FQFAM = { 0: [5], 1: [0], 2: [2] };
function pickFine(cands, max = 3, focus = [], bank = FQ, usedKey = "fqDone", esik = 2.5, fam = FQFAM) {
  const FQ = bank,
    FQFAM = fam;
  const cs = cands.slice(0, 9).map((p) => SKREQ[p.n] || {});
  const used = new Set(S[usedKey] || []);
  const out = [];
  // 1) Öğrencinin hayalindeki bölümün bilinmeyen kritik yeteneklerini öncelikle sor
  const need = {};
  focus.forEach((p) => Object.entries(SKREQ[p.n] || {}).forEach(([s, r]) => { if (r >= 7 && skVal(+s) == null) need[s] = Math.max(need[s] || 0, r); }));
  Object.entries(need).sort((a, b) => b[1] - a[1]).forEach(([s]) => {
    if (out.length >= 2) return;
    let qi = -1,
      bw = 0;
    FQ.forEach((q, i) => {
      if (used.has(i) || out.includes(i)) return;
      const m = Math.max(0, ...q[1].map(([, w]) => Math.abs(w[s] || 0))) - 0.01 * q[1].length; // o yeteneği en çok ölçen, en kısa soru
      if (m > bw) ((bw = m), (qi = i));
    });
    if (qi >= 0) out.push(qi);
  });
  out.forEach((q) => used.add(q));
  const aff = (q, c) => q[1].map(([, w]) => Object.entries(w).reduce((a, [s, k]) => a + k * (c[s] || 0), 0));
  const cov = {};
  for (let n = out.length; n < max; n++) {
    let best = null,
      bs = 0;
    const lo = liveEv().lo2; // "Hiç" ve "Az" dediğin alanlar
    const top3 = cands.slice(0, 3).map((p) => SKREQ[p.n] || {});
    FQ.forEach((q, qi) => {
      if (used.has(qi)) return;
      // sevmediğini belirttiğin konuya başka sorudan dönme; ilk 3 aday o yeteneği güçlü istiyorsa yine sor
      const ks = [...new Set(q[1].flatMap(([, w]) => Object.keys(w).map(Number)))];
      const guclu = top3.some((c) => ks.some((k) => (c[k] || 0) >= 8));
      const gFam = cands.slice(0, 3).some((p) => (REQ[p.n] || []).some((i) => (FQFAM[qi] || []).includes(i)));
      if (!gFam && FQFAM[qi] && FQFAM[qi].every((i) => lo.has(i))) return;
      if (!guclu && ks.length && ks.every((k) => (SKD[k] || []).length && SKD[k].every((i) => lo.has(i)))) return;
      if (q[1].every(([, w]) => Object.keys(w).every((s) => skVal(+s) != null))) return; // zaten bildiğimiz yeteneği tekrar sorma
      const A = cs.map((c) => aff(q, c));
      let sc = 0;
      for (let a = 0; a < cs.length; a++)
        for (let b = a + 1; b < cs.length; b++) {
          const sep = A[a].reduce((t, x, o) => t + Math.abs(x - A[b][o]), 0) / 10;
          sc += sep / (1 + (cov[a + "," + b] || 0));
        }
      cs.forEach((c) => Object.keys(c).forEach((s) => {
        if (c[s] >= 8 && skVal(+s) == null && q[1].some(([, w]) => w[s])) sc += 0.6;
      }));
      if (sc > bs) ((bs = sc), (best = qi));
    });
    if (best == null || bs < esik) break;
    used.add(best);
    out.push(best);
    const A = cs.map((c) => aff(FQ[best], c));
    for (let a = 0; a < cs.length; a++)
      for (let b = a + 1; b < cs.length; b++) cov[a + "," + b] = (cov[a + "," + b] || 0) + A[a].reduce((t, x, o) => t + Math.abs(x - A[b][o]), 0) / 10;
  }
  return out;
}
// Ortam soruları: kardeş bölümleri yetenekle değil, çalışılacak ortamla ayırır. Kısa listede aynı aileden en az 3 bölüm varsa sorulur.
// [id, soru, aile bölümleri, [[seçenek, öne çıkan bölümler]]]
const CQ = [
  [
    "saglik",
    "Sağlıkta hangi ortamda çalışmak seni daha çok çeker?",
    ["Tıp", "Diş Hekimliği", "Hemşirelik", "Ebelik", "Diyaliz", "Paramedik", "İlk ve Acil Yardım", "Anestezi", "Ameliyathane Hizmetleri", "Fizyoterapi ve Rehabilitasyon", "Fizyoterapi", "Ortopedik Protez ve Ortez", "Egzersiz ve Spor Bilimleri", "Ağız ve Diş Sağlığı", "Radyoterapi", "Tıbbi Görüntüleme Teknikleri", "Tıbbi Dökümantasyon ve Sekreterlik", "Sağlık Yönetimi"],
    [
      ["Doğum, anne ve yeni doğan bebekle", ["Ebelik"]],
      ["Hastane servisinde hastalara bakım vermek", ["Hemşirelik"]],
      ["Böbrek hastalarının makineyle uzun süreli tedavisinde", ["Diyaliz"]],
      ["Ambulansta, kaza veya acil durum yerinde", ["Paramedik", "İlk ve Acil Yardım"]],
      ["Ameliyat odasında hekime yardım etmek", ["Ameliyathane Hizmetleri", "Anestezi"]],
      ["Hareket ve egzersizle iyileşmeye destek olmak", ["Fizyoterapi ve Rehabilitasyon", "Fizyoterapi", "Egzersiz ve Spor Bilimleri", "Ortopedik Protez ve Ortez"]],
      ["Röntgen, tomografi, ışın tedavisi gibi cihazlarla", ["Tıbbi Görüntüleme Teknikleri", "Radyoterapi"]],
      ["Diş ve ağız sağlığıyla ilgilenmek", ["Ağız ve Diş Sağlığı", "Diş Hekimliği"]],
      ["Hekim olup hastalığı bulmak ve tedavi etmek", ["Tıp"]],
      ["Hastane kayıtlarını ve işleyişini düzenlemek", ["Tıbbi Dökümantasyon ve Sekreterlik", "Sağlık Yönetimi"]],
    ],
  ],
  [
    "bilisim",
    "Bilgisayarla ilgili hangi iş seni daha çok çeker?",
    ["Bilgisayar Mühendisliği", "Yazılım Mühendisliği", "Yapay Zeka Mühendisliği", "Bilişim Sistemleri Mühendisliği", "Bilişim Sistemleri ve Teknolojileri", "Bilgi Güvenliği Teknolojisi", "Bilişim Güvenliği Teknolojisi", "Yönetim Bilişim Sistemleri", "Bilgisayar Programcılığı", "Bilgisayar Teknolojileri ve Programlama", "Kurumsal Bilişim Uzmanlığı", "Yapay Zeka Operatörlüğü", "Dijital Oyun Tasarımı", "Bilgisayar ve Öğretim Teknolojileri Öğretmenliği", "Matematik ve Bilgisayar Bilimleri", "İstatistik ve Bilgisayar Bilimleri"],
    [
      ["Uygulama, site veya oyunun kodunu yazıp sıfırdan yapmak", ["Yazılım Mühendisliği", "Bilgisayar Mühendisliği", "Bilgisayar Programcılığı", "Bilgisayar Teknolojileri ve Programlama"]],
      ["Verilerden öğrenen, tahmin yapan sistemler kurmak (yapay zekâ)", ["Yapay Zeka Mühendisliği", "İstatistik ve Bilgisayar Bilimleri", "Matematik ve Bilgisayar Bilimleri"]],
      ["Hazır yapay zekâ araçlarını kullanıp işe yarar sonuç aldırmak", ["Yapay Zeka Operatörlüğü"]],
      ["Sistemleri ve ağları saldırılara karşı korumak", ["Bilgi Güvenliği Teknolojisi", "Bilişim Güvenliği Teknolojisi"]],
      ["Bir kurumun bilgisayar sistemlerini kurup çalışır tutmak", ["Kurumsal Bilişim Uzmanlığı", "Bilişim Sistemleri ve Teknolojileri"]],
      ["İşletmenin ihtiyacını anlayıp teknolojiyi ona uyarlamak", ["Yönetim Bilişim Sistemleri", "Bilişim Sistemleri Mühendisliği"]],
      ["Oyun veya görsel bir dünya tasarlamak", ["Dijital Oyun Tasarımı"]],
      ["Bilgisayarla çocuklara ve öğrencilere bir şey öğretmek", ["Bilgisayar ve Öğretim Teknolojileri Öğretmenliği"]],
    ],
  ],
  [
    "dil",
    "Dil ve edebiyatla ilgili hangi iş seni daha çok çeker?",
    ["Türk Dili ve Edebiyatı", "İngilizce Mütercim-Tercümanlık", "İngilizce Öğretmenliği", "Türkçe Öğretmenliği", "Sosyal Bilgiler Öğretmenliği"],
    [
      ["Edebiyat eserlerini incelemek, yazı yazmak, dili araştırmak", ["Türk Dili ve Edebiyatı"]],
      ["Bir yabancı dilden diğerine çeviri yapmak", ["İngilizce Mütercim-Tercümanlık"]],
      ["Okulda yabancı dil öğretmek", ["İngilizce Öğretmenliği"]],
      ["Okulda Türkçe ve yazı yazmayı öğretmek", ["Türkçe Öğretmenliği"]],
      ["Tarih, coğrafya ve toplumu öğretmek", ["Sosyal Bilgiler Öğretmenliği"]],
    ],
  ],
  [
    "hukuk",
    "Devlet, hukuk ve toplumla ilgili hangi iş seni daha çok çeker?",
    ["Hukuk", "Siyaset Bilimi", "Uluslararası İlişkiler", "Kamu Yönetimi"],
    [
      ["Mahkemede insanları savunmak, kanunları yorumlamak", ["Hukuk"]],
      ["Siyasetin ve yönetimlerin nasıl işlediğini incelemek", ["Siyaset Bilimi"]],
      ["Ülkeler arası ilişkilerde ve diplomaside çalışmak", ["Uluslararası İlişkiler"]],
      ["Devlet kurumlarının günlük işlerini yürütmek", ["Kamu Yönetimi"]],
    ],
    3,
  ],
  [
    "isletme",
    "İş dünyasında hangi iş seni daha çok çeker?",
    ["İşletme", "İşletme Mühendisliği", "Pazarlama", "İnsan Kaynakları Yönetimi", "Uluslararası Ticaret ve İşletmecilik", "Finans, Bankacılık ve Sigortacılık", "Muhasebe ve Finans Yönetimi", "Muhasebe ve Vergi Uygulamaları", "İktisat", "Aktüerya Bilimleri", "Endüstri Mühendisliği"],
    [
      ["Bir ürünü veya markayı müşteriye tanıtıp satmak", ["Pazarlama"]],
      ["Çalışanları işe almak, işyeri düzenini kurmak", ["İnsan Kaynakları Yönetimi"]],
      ["Başka ülkelerle mal alıp satmak", ["Uluslararası Ticaret ve İşletmecilik"]],
      ["Para, yatırım ve bankacılıkla ilgilenmek", ["Finans, Bankacılık ve Sigortacılık"]],
      ["Şirketin gelir-gider kayıtlarını ve vergisini tutmak", ["Muhasebe ve Finans Yönetimi", "Muhasebe ve Vergi Uygulamaları"]],
      ["Ekonominin nasıl işlediğini, fiyatların nedenini anlamak", ["İktisat"]],
      ["Risk ve ihtimalleri hesaplayıp sigorta planlamak", ["Aktüerya Bilimleri"]],
      ["Üretimi daha verimli ve ucuz hâle getirmek", ["Endüstri Mühendisliği", "İşletme Mühendisliği"]],
      ["Bir şirketi baştan sona yönetmek", ["İşletme"]],
    ],
    3,
  ],
  [
    "tasarim",
    "Tasarım dendiğinde hangisi seni daha çok heyecanlandırır?",
    ["Mimarlık", "İç Mimarlık", "Görsel İletişim Tasarımı", "Dijital Oyun Tasarımı"],
    [
      ["Bina, yapı ve şehir tasarlamak", ["Mimarlık"]],
      ["Odanın içini, mobilya ve dekoru tasarlamak", ["İç Mimarlık"]],
      ["Logo, afiş ve görsel kimlik tasarlamak", ["Görsel İletişim Tasarımı"]],
      ["Oyun dünyası ve karakter tasarlamak", ["Dijital Oyun Tasarımı"]],
    ],
    2,
  ],
  [
    "muhendislik",
    "Mühendislikte hangi iş seni daha çok çeker?",
    ["İnşaat Mühendisliği", "Makine Mühendisliği", "Mekatronik Mühendisliği", "Elektrik ve Elektronik Mühendisliği", "Elektronik ve Haberleşme Mühendisliği", "Elektrik ve Yenilenebilir Enerji Mühendisliği", "Enerji Sistemleri Mühendisliği", "Endüstri Mühendisliği", "İşletme Mühendisliği", "Biyomedikal Mühendisliği", "İnşaat Teknolojisi", "Harita ve Kadastro", "Elektrik ve Elektronik Teknolojisi", "Biyomedikal Cihaz Teknolojisi"],
    [
      ["Bina, köprü ve yol gibi yapıların yapımını yönetmek", ["İnşaat Mühendisliği", "İnşaat Teknolojisi"]],
      ["Arazide ölçüm yapıp harita ve plan çıkarmak", ["Harita ve Kadastro"]],
      ["Motor, makine ve mekanik parçaları tasarlamak", ["Makine Mühendisliği"]],
      ["Robot ve otomasyon kurmak (mekanik ile elektronik birlikte)", ["Mekatronik Mühendisliği"]],
      ["Elektrik devreleri, panolar ve şebeke ile uğraşmak", ["Elektrik ve Elektronik Mühendisliği", "Elektrik ve Elektronik Teknolojisi"]],
      ["Telefon, internet ve kablosuz haberleşme sistemleri", ["Elektronik ve Haberleşme Mühendisliği"]],
      ["Güneş ve rüzgâr gibi yenilenebilir elektrik tesisleri", ["Elektrik ve Yenilenebilir Enerji Mühendisliği"]],
      ["Santral, ısıtma-soğutma ve enerji sistemlerini kurmak", ["Enerji Sistemleri Mühendisliği"]],
      ["Fabrika ve iş süreçlerini daha verimli hale getirmek", ["Endüstri Mühendisliği", "İşletme Mühendisliği"]],
      ["Tıbbi cihaz tasarlamak veya bakımını yapmak", ["Biyomedikal Mühendisliği", "Biyomedikal Cihaz Teknolojisi"]],
    ],
  ],
  [
    "egitim",
    "Öğretmenlikte hangi iş seni daha çok çeker?",
    ["Okul Öncesi Öğretmenliği", "Sınıf Öğretmenliği", "Özel Eğitim Öğretmenliği", "Türkçe Öğretmenliği", "İlköğretim Matematik Öğretmenliği", "İngilizce Öğretmenliği", "Müzik Öğretmenliği", "Bilgisayar ve Öğretim Teknolojileri Öğretmenliği", "Sosyal Bilgiler Öğretmenliği"],
    [
      ["3-6 yaş çocuklarla oyun ve etkinlik yapmak", ["Okul Öncesi Öğretmenliği"]],
      ["İlkokulda bir sınıfa bütün temel dersleri öğretmek", ["Sınıf Öğretmenliği"]],
      ["Özel gereksinimli çocuklarla birebir çalışmak", ["Özel Eğitim Öğretmenliği"]],
      ["Türkçeyi, okumayı ve yazmayı sevdirmek", ["Türkçe Öğretmenliği"]],
      ["Matematiği anlaşılır hale getirip sevdirmek", ["İlköğretim Matematik Öğretmenliği"]],
      ["Öğrencilere yabancı dil öğretmek", ["İngilizce Öğretmenliği"]],
      ["Müzik öğretmek, koro veya çalgı çalıştırmak", ["Müzik Öğretmenliği"]],
      ["Bilgisayar ve teknolojiyi derslere katmak", ["Bilgisayar ve Öğretim Teknolojileri Öğretmenliği"]],
      ["Tarih, coğrafya ve toplumu öğretmek", ["Sosyal Bilgiler Öğretmenliği"]],
    ],
  ],
  [
    "turizm",
    "Yemek ve turizmde hangi iş seni daha çok çeker?",
    ["Gastronomi ve Mutfak Sanatları", "Aşçılık", "Pastacılık ve Ekmekçilik", "Sivil Havacılık Kabin Hizmetleri", "Turizm ve Otel İşletmeciliği", "Turizm İşletmeciliği", "Rekreasyon"],
    [
      ["Mutfakta yoğun tempoda yemek pişirmek", ["Aşçılık"]],
      ["Yeni tarifler ve mutfak kültürü üzerine çalışmak", ["Gastronomi ve Mutfak Sanatları"]],
      ["Pasta, tatlı ve ekmek yapmak", ["Pastacılık ve Ekmekçilik"]],
      ["Uçakta yolcuları karşılayıp güvenliğini sağlamak", ["Sivil Havacılık Kabin Hizmetleri"]],
      ["Otelde misafir ağırlamak, resepsiyon ve konaklama işleri", ["Turizm ve Otel İşletmeciliği"]],
      ["Turizm işletmesini yönetmek, tur ve seyahat planlamak", ["Turizm İşletmeciliği"]],
      ["Eğlence, spor ve açık hava etkinlikleri düzenlemek", ["Rekreasyon"]],
    ],
  ],
  [
    "fen",
    "Bilim ve matematikte hangi iş seni daha çok çeker?",
    ["Fizik", "Kimya", "Moleküler Biyoloji ve Genetik", "Matematik ve Bilgisayar Bilimleri", "İstatistik ve Bilgisayar Bilimleri", "Aktüerya Bilimleri"],
    [
      ["Evrenin ve maddenin işleyişini fizik yasalarıyla çözmek", ["Fizik"]],
      ["Madde ve tepkimeleri laboratuvarda incelemek", ["Kimya"]],
      ["Canlıların hücre ve gen yapısını araştırmak", ["Moleküler Biyoloji ve Genetik"]],
      ["Soyut matematikle problem ve ispat üzerinde çalışmak", ["Matematik ve Bilgisayar Bilimleri"]],
      ["Veriden istatistikle sonuç çıkarıp tahmin yapmak", ["İstatistik ve Bilgisayar Bilimleri"]],
      ["Sigorta ve risk hesapları yapmak", ["Aktüerya Bilimleri"]],
    ],
  ],
  [
    "psiko",
    "İnsanlara nasıl yardım etmek istersin?",
    ["Psikoloji", "Rehberlik ve Psikolojik Danışmanlık", "Özel Eğitim Öğretmenliği", "Okul Öncesi Öğretmenliği"],
    [
      ["İnsan davranışını ve zihni araştırıp anlamak", ["Psikoloji"]],
      ["Okulda öğrencilere rehberlik ve danışmanlık yapmak", ["Rehberlik ve Psikolojik Danışmanlık"]],
      ["Özel gereksinimli çocuklarla eğitim çalışması yapmak", ["Özel Eğitim Öğretmenliği"]],
      ["Küçük çocukların gelişimini oyunla desteklemek", ["Okul Öncesi Öğretmenliği"]],
    ],
    2,
  ],
];
const CQCORE = { saglik: 2, bilisim: 5, dil: 4, hukuk: 4, isletme: 6, tasarim: 1, muhendislik: 0, egitim: 2, turizm: 3, fen: 7, psiko: 2 };
function pickCtx(cands, lo2 = new Set()) {
  const done = new Set(S.ctxDone || []),
    names = cands.map((p) => p.n);
  return CQ.map((q, i) => [q, i]).filter(([q, i]) => !done.has(q[0]) && !lo2.has(CQCORE[q[0]]) && names[0] != null && q[2].includes(names[0]) && names.filter((n) => q[2].includes(n)).length >= (q[4] || 3)).map(([, i]) => i).slice(0, 1); // lider tek aileden olduğu için tek ortam sorusu
}
// Cevaplanan ortam sorusuna göre: seçilen ortamın bölümleri öne, ailenin diğerleri biraz geri
function ctxAdj(p) {
  let a = 0;
  Object.entries(S.ctx || {}).forEach(([id, o]) => {
    const q = CQ.find((x) => x[0] == id);
    if (!q || o < 0 || !q[2].includes(p.n)) return;
    a += q[3][o][1].includes(p.n) ? 8 : -4;
  });
  return a;
}
function fineGate(cands, focus = []) {
  if (S.fineDone) return false;
  S.fineDone = 1;
  const cx = pickCtx(cands, liveEv().lo2),
    qs = pickFine(cands, 4, focus);
  if (!qs.length && !cx.length) return false;
  if (dq("fg")) dq("fg").remove();
  const rd = (n, i, t) => '<label class="rd"><input type="radio" name="' + n + '" value="' + i + '">' + esc2(t) + "</label>";
  dq("qa").insertAdjacentHTML(
    "beforeend",
    '<div class="card" id="fg"><h2>Son birkaç ince soru</h2><p class="mu">Sana yakın çıkan bölümleri birbirinden ayırmak için ' + (qs.length + cx.length) + " kısa soru soruyoruz. İstediğini boş bırakabilirsin; seçtiğine tekrar dokunursan seçim kalkar.</p>" +
      cx.map((ci) => '<div class="qb" style="margin-bottom:12px"><p style="font-weight:600;margin:0 0 8px">' + esc2(CQ[ci][1]) + '</p><div class="opts" style="grid-template-columns:1fr">' + CQ[ci][3].map(([t], o) => rd("cq" + ci, o, t)).join("") + rd("cq" + ci, -1, CQ[ci][0] == "hukuk" ? "Hepsi" : "Emin değilim, hepsi olabilir") + "</div></div>").join("") +
      qs.map((qi) => '<div class="qb" style="margin-bottom:12px"><p style="font-weight:600;margin:0 0 8px">' + esc2(FQ[qi][0]) + '</p><div class="opts" style="grid-template-columns:1fr">' + FQ[qi][1].map(([t], o) => rd("fq" + qi, o, t)).join("") + "</div></div>").join("") +
      '<button id="fgb" type="button">Devam</button></div>',
  );
  // Seçili şıkka ikinci kez dokununca seçim kalksın
  dq("fg").addEventListener("click", (ev) => {
    const r = ev.target;
    if (!r || r.tagName != "INPUT" || r.type != "radio") return;
    if (r._was) {
      r.checked = false;
      r._was = false;
    } else {
      document.querySelectorAll("#fg input[name=" + r.name + "]").forEach((x) => (x._was = false));
      r._was = true;
    }
  });
  dq("fgb").onclick = () => {
    S.sk = S.sk || {};
    S.fqDone = [...(S.fqDone || []), ...qs];
    S.ctx = S.ctx || {};
    S.ctxDone = S.ctxDone || [];
    cx.forEach((ci) => {
      const c = document.querySelector("input[name=cq" + ci + "]:checked");
      S.ctx[CQ[ci][0]] = c ? +c.value : -1; // boş bırakılan = "hepsi"
      S.ctxDone.push(CQ[ci][0]);
    });
    qs.forEach((qi) => {
      const c = document.querySelector("input[name=fq" + qi + "]:checked");
      if (!c) return; // boş bırakılan soru puana girmez
      S.skF = S.skF || {};
      Object.entries(FQ[qi][1][+c.value][1]).forEach(([s, w]) => ((S.sk[s] = (S.sk[s] || 0) + w), (S.skF[s] = (S.skF[s] || 0) + w)));
    });
    setMsg("");
    dq("fg").remove();
    dq("out").scrollIntoView({ behavior: "smooth" });
    finish();
  };
  dq("fg").scrollIntoView({ behavior: "smooth" });
  return true;
}

// ===== Senaryo soruları (çoktan seçmeli) =====
// İnce sorularla aynı biçim: [senaryo, [[seçenek, {yetenek: ağırlık}], ...]]. Yetenek numaraları SK dizisindedir.
// Her senaryonun en az bir seçeneği boştur ({}): "hiçbirine yakın değil" demek puana girmez. Cevap seçmek zorunlu değildir.
const SQ = [
  ["Arkadaş grubunuzun okul pikniğini planlamak sana kaldı. Ne yaparsın?", [["Kim ne getirecek, bütçe ne, listeyi çıkarıp herkese iş dağıtırım", { 18: 3, 20: 1 }], ["Eğlenceli oyunlar ve sürprizler düşünürüm", { 16: 2, 25: 1 }], ["Mekânı gezip uygun yeri bulurum, gerisini diğerleri yapsın", { 17: 2 }], ["Katılıp ne dersem yaparım, planı başkası yapsın", {}]]],
  ["Okulda bir arkadaşın kötü bir not aldı ve çok üzgün. Ne yaparsın?", [["Yanında oturur, dinler, moral veririm", { 5: 3 }], ["Birlikte çalışma planı çıkarır, ona konu anlatırım", { 21: 2, 8: 1 }], ["Notu hocayla konuşmasını önerir, haksızlık varsa savunurum", { 6: 3 }], ["Bir süre yalnız kalmak isteyebilir, ona karışmam", {}]]],
  ["Evde bozuk bir cihaz buldun (radyo, fan, priz). Ne yaparsın?", [["Açıp içine bakar, neyin bozuk olduğunu anlamaya çalışırım", { 10: 3, 14: 1 }], ["İnternetten nasıl tamir edildiğini bulur, adım adım izlerim", { 10: 1, 2: 1 }], ["Ailemden birine veririm, tamirciye götürsün", {}]]],
  ["Telefon uygulaman beklenmedik şekilde sürekli kapanıyor. Sen ne yaparsın?", [["Ne zaman kapandığını not eder, hatayı bulana kadar denerim", { 11: 3, 2: 1 }], ["Güncelleme veya ayar arar, olmazsa vazgeçerim", { 11: -1 }], ["Başka uygulamaya geçerim, uğraşmam", { 11: -3 }]]],
  ["Sınıfta bir konuyu anlatman istendi ama arkadaşların dinlemiyor. Ne yaparsın?", [["Örnekler ve espriyle dikkatlerini çekmeye çalışırım", { 25: 2, 21: 1, 19: 1 }], ["Sakince devam eder, ilgilenenlere anlatırım", { 21: 1 }], ["Gergin olurum, sunumdan kaçarım", { 25: -3 }]]],
  ["Bir yarışmada ekibin takıldı, süre azalıyor. Ne yaparsın?", [["Toparlar, görev paylaştırır, kararları ben alırım", { 18: 2, 22: 2 }], ["Sakin kalıp çözüm bulmaya odaklanırım", { 22: 3 }], ["Heyecandan kararsız kalırım, başkasının karar vermesini beklerim", { 22: -3 }]]],
  ["Haftasonu iki saatini boş geçirebileceğin bir yer buldun. Hangisini seçersin?", [["Çizim, fotoğraf veya tasarım denemesi", { 15: 3 }], ["Müzik çalmak ya da şarkı söylemek", { 24: 3 }], ["Kısa bir video çekip kurgulamak", { 16: 3, 25: 1 }], ["Hiçbiri, dinlenirim", {}]]],
  ["Yeni taşındığın evin odasını düzenleyeceksin. Önce neye bakarsın?", [["Renkler, ışık, eşyaların uyumu", { 15: 3 }], ["Ölçüler, yerleşim planı, eşyanın sığıp sığmayacağı", { 0: 3 }], ["Rahat kullanım, hızlıca bitirmek", {}]]],
  ["Bir kitabın bin sayfalık hâlini okuman gerekiyor. Ne düşünürsün?", [["Merak ederim, yavaş yavaş okurum", { 7: 3 }], ["Özet çıkarıp önemli yerleri okurum", { 7: 1, 8: 1 }], ["Mümkünse okumam, bir özetle yetinirim", { 7: -3 }]]],
  ["Bir konuda arkadaşınla fikir ayrılığın var. Ne yaparsın?", [["Argümanlarımı sıralar, onu ikna etmeye çalışırım", { 6: 3, 19: 1 }], ["Dinler, ortak nokta bulmaya çalışırım", { 5: 1, 6: 1 }], ["Tartışmayı uzatmam, konuyu kapatırım", { 6: -3 }]]],
  ["Bir yazı ödevi aldın: konu serbest, 3 sayfa. Nasıl hissedersin?", [["İyi bir fırsat, anlatmayı severim", { 8: 3 }], ["Yazarım ama zorlanırım", { 8: -1 }], ["Yazı yazmayı hiç sevmem, kaçınırım", { 8: -3 }]]],
  ["İngilizce bir videoyu altyazısız izlemen gerekiyor. Sen…", [["Rahat anlar, takip ederim", { 9: 3 }], ["Anlarım ama yorulurum", {}], ["Altyazı olmadan zorlanırım", { 9: -3 }]]],
  ["Bir deneyde sonuçlar her seferinde biraz farklı çıkıyor. Ne yaparsın?", [["Neden farklı çıktığını bulmak için tekrar tekrar denerim", { 13: 3, 12: 1 }], ["Ortalamasını alır, geçerim", { 12: 1 }], ["Sıkılırım, sonucu kabul ederim", { 13: -3 }]]],
  ["Elinde bir tablo var: bir mağazanın aylara göre satışları. Ne yaparsın?", [["Eğilimi bulur, neden arttı veya azaldı diye araştırırım", { 12: 3 }], ["Bakar ama çok ilgimi çekmez", { 12: -2 }], ["Başka biri baksın, ben bakmam", { 12: -3 }]]],
  ["Okul kantininin kasasında 5 lira fark çıktı. Sen…", [["Fişleri tek tek kontrol edip farkı bulana kadar bırakmam", { 20: 3 }], ["Bir kez bakarım, bulamazsam bırakırım", {}], ["Küçük fark, önemsemem", { 20: -3 }]]],
  ["Küçük kardeşin veya akrabanın çocuğu ağlıyor, anne baba yok. Ne yaparsın?", [["Oyun veya hikâyeyle oyalar, sakinleştiririm", { 21: 3, 5: 1 }], ["Yanında olurum ama ne yapacağımı bilmem", {}], ["Başka birinin gelmesini beklerim, çocuklarla zorlanırım", { 21: -3 }]]],
  ["Yanında biri yere yığıldı, çevredekiler paniklemiş. Ne yaparsın?", [["Sakin kalır, yardım çağırır, ilk yardımı denerim", { 22: 3, 4: 1 }], ["Yardım çağırırım ama uzak dururum", {}], ["Çok korkarım, olay yerinden uzaklaşmak isterim", { 22: -3, 4: -2 }]]],
  ["Hastane koridorunda kanlı bir yara gördün. Ne hissedersin?", [["Rahatım, yardım etmek isterim", { 4: 3 }], ["Rahatsız olurum ama dayanırım", {}], ["Çok rahatsız olurum, bakamam", { 4: -3 }]]],
  ["Bir saatin içindeki küçük bir vidayı yerine takman gerekiyor. Sen…", [["Sabırla, el titremeden yaparım", { 14: 3 }], ["Yaparım ama zaman alır", {}], ["Elim titrer, çabuk sıkılırım", { 14: -3 }]]],
  ["Hafta sonu şantiyede veya arazide gezi yapılacak. Sen…", [["Heyecanlanırım, açık havada çalışmak hoşuma gider", { 17: 3, 23: 1 }], ["Giderim, ama çok uzun sürmesin", {}], ["Masa başında çalışmayı tercih ederim", { 17: -3 }]]],
  ["Gün boyu ayakta kalıp koşuşturman gereken bir etkinlik var. Sen…", [["Enerjik olurum, yorgunluk beni durdurmaz", { 23: 3 }], ["Yapabilirim ama akşam yorulurum", {}], ["Uzun süre ayakta kalmak beni çok yorar", { 23: -3 }]]],
  ["Mutfakta misafirler için yoğun bir yemek hazırlığı var. Sen…", [["Mutfağa girip yönetmeyi severim", { 26: 3, 18: 1 }], ["Yardım ederim ama sorumluluk almam", {}], ["Mutfaktan uzak dururum", { 26: -3 }]]],
  ["Kapıdan gelen misafirleri karşılayıp onları rahat ettirmen gerekiyor. Sen…", [["Güler yüzle karşılar, sohbet ederim", { 27: 3, 5: 1 }], ["Yaparım ama yorulurum", {}], ["Bu iş bana göre değil", { 27: -3 }]]],
  ["Bir ürünü tanıtıp arkadaşlarına satman gerekiyor. Sen…", [["İlginç anlatır, kendime güvenirim", { 19: 3, 25: 1 }], ["Yaparım ama pek rahat değilim", {}], ["Satış yapmaktan kaçınırım", { 19: -3 }]]],
  ["Sınıf temsilciliği için aday olmanı istiyorlar. Sen…", [["Kabul ederim, sınıfı yönetmeyi severim", { 18: 3 }], ["Düşünürüm, gerekirse yaparım", {}], ["Kesinlikle istemem, sorumluluk almak istemem", { 18: -3 }]]],
  ["Üç boyutlu bir cismin dönmüş hâlini zihninde canlandırman isteniyor. Sen…", [["Kolayca yaparım", { 0: 3 }], ["Biraz uğraşırım ama yaparım", {}], ["Çok zorlanırım", { 0: -3 }]]],
  ["Bir matematik sorusunda ispat yapman istendi, çözüm yolu yok. Sen…", [["Yolu bulana kadar uğraşırım, bunu severim", { 1: 3, 2: 1 }], ["Çözüm yolu verilirse yaparım", {}], ["İspat işleri beni sıkar", { 1: -3 }]]],
  ["Bir sınavda 300 sayfa ezber bilgi çıkacak. Sen…", [["Ezberlemeyi iyi yaparım, planlı çalışırım", { 3: 3 }], ["Yaparım ama zorlanırım", {}], ["Ezberlemeyi hiç sevmem", { 3: -3 }]]],
  ["Bir sahnede kısa bir konuşma yapacaksın, herkes seni izleyecek. Sen…", [["Heyecanlanırım ama keyif alırım", { 25: 3 }], ["Yapabilirim, yeter ki kısa olsun", {}], ["Çok gerilirim, mümkünse kaçınırım", { 25: -3 }]]],
];
function scenGate(cands, focus = []) {
  if (S.scenDone) return false;
  S.scenDone = 1;
  const own = (S.pr && S.pr.sqx) || [],
    qs = pickFine(cands, 6, focus, SQ, "sqDone", 1.2, {});
  if (!qs.length && !own.length) return false;
  if (dq("sg")) dq("sg").remove();
  const rd = (n, i, t) => '<label class="rd"><input type="radio" name="' + n + '" value="' + i + '">' + esc2(t) + "</label>",
    blok = (name, q, o) => '<div class="qb" style="margin-bottom:14px"><p style="font-weight:600;margin:0 0 8px">' + esc2(q) + '</p><div class="opts" style="grid-template-columns:1fr">' + o.map((t, k) => rd(name, k, t)).join("") + "</div></div>";
  dq("qa").insertAdjacentHTML(
    "beforeend",
    '<div class="card" id="sg"><h2>Kısa senaryolar</h2><p class="mu">Bu ' + (qs.length + own.length) + " senaryoda sana en yakın cevabı seç. Doğru ya da yanlış yok. İstediğini boş bırakabilirsin; seçtiğine tekrar dokunursan seçim kalkar.</p>" +
      own.map((o, i) => blok("sqa" + i, o.q, o.o.map((x) => x.t))).join("") +
      qs.map((qi) => blok("sq" + qi, SQ[qi][0], SQ[qi][1].map(([t]) => t))).join("") +
      '<button id="sgb" type="button">Devam</button></div>',
  );
  dq("sg").addEventListener("click", (ev) => {
    const r = ev.target;
    if (!r || r.tagName != "INPUT" || r.type != "radio") return;
    if (r._was) {
      r.checked = false;
      r._was = false;
    } else {
      document.querySelectorAll("#sg input[name=" + r.name + "]").forEach((x) => (x._was = false));
      r._was = true;
    }
  });
  dq("sgb").onclick = () => {
    S.sk = S.sk || {};
    S.skF = S.skF || {};
    S.sqDone = [...(S.sqDone || []), ...qs];
    const uygula = (w) => Object.entries(w).forEach(([s, k]) => ((S.sk[s] = (S.sk[s] || 0) + k), (S.skF[s] = (S.skF[s] || 0) + k)));
    own.forEach((o, i) => {
      const c = document.querySelector("input[name=sqa" + i + "]:checked");
      if (c) uygula(o.o[+c.value].w);
    });
    qs.forEach((qi) => {
      const c = document.querySelector("input[name=sq" + qi + "]:checked");
      if (c) uygula(SQ[qi][1][+c.value][1]);
    });
    S.sqN = (S.sqN || 0) + own.length + qs.length;
    if (typeof ev == "function" && document.querySelector("#sg input[type=radio]:checked")) ev("sa");
    setMsg("");
    dq("sg").remove();
    dq("out").scrollIntoView({ behavior: "smooth" });
    finish();
  };
  dq("sg").scrollIntoView({ behavior: "smooth" });
  if (typeof ev == "function") ev("sg");
  return true;
}
function skNote(x) {
  if (!x.sk || !x.sk.low.length) return "";
  return '<div style="color:var(--no);margin-top:8px"><b>Yetenek uyarısı:</b> Bu bölümün çok istediği yönlerde (' + x.sk.low.map((s) => esc2(SK[s].toLocaleLowerCase("tr"))).join(", ") + ") zorlanacağını söyledin.</div>";
}

// Seçim sınırı ve sayaç: "zamanın nasıl geçtiğini anlamadığın işler" (en çok 7) ve "kaçındıkların" (en çok 3)
document.addEventListener("change", (e) => {
  const t = e.target;
  if (!t || !t.name || (t.name != "ch" && t.name != "av")) return;
  const max = t.name == "ch" ? CH_MAX : AV_MAX,
    all = [...document.querySelectorAll("input[name=" + t.name + "]:checked")];
  if (all.length > max) {
    t.checked = false;
    const sy = dq(t.name == "ch" ? "chn" : "avn");
    if (sy) {
      sy.textContent = max + "/" + max + " (en fazla " + max + " seçebilirsin)";
      return;
    }
  }
  const n = document.querySelectorAll("input[name=" + t.name + "]:checked").length,
    sy = dq(t.name == "ch" ? "chn" : "avn");
  if (sy) sy.textContent = n + "/" + max;
});

// "Neden çıkmadı?" gerekçeleri: olmazsa olmaz boyut, yetenek ve kaçınma eşleşmeleri
function exclReasons(x) {
  const ad = (i) => D[i].toLocaleLowerCase("tr"),
    R = [];
  ((x.cs && x.cs.low) || []).forEach((i) => R.push(ad(i) + " konusunda zorlandığını belirttin"));
  ((x.sk && x.sk.low) || []).forEach((s) => R.push(SK[s].toLocaleLowerCase("tr") + " yeteneğinde zorlanacağını söyledin"));
  const av = (S.avc || []).filter((i) => x.p.v[i] >= 6);
  if (av.length) R.push("kaçındığın şeylerle çatışıyor (" + av.map(ad).join(", ") + ")");
  return R;
}
// Sonuç sayfasında kısa özet: puanı yüksek olduğu halde öğrencinin cevapları yüzünden elenen bölümler
function exclNote() {
  if (!S.all || !S.show || !S.show.length) return "";
  const alt = Math.min(...S.show.map((y) => y.s)),
    ex = S.all
      .filter((x) => !S.show.some((y) => y.p == x.p) && x.raw != null && ok(x.p, S.u) && (!S.lv || S.lv.includes(x.p.l)) && exclReasons(x).some((r) => !/çatışıyor/.test(r)))
      // sınıra yakın olanlar ya da öğrencinin seçtiği alandaki ve genel olarak yüksek puanlı (sessizce kaybolmaması gereken) bölümler
      .filter((x) => x.raw >= alt - 5 || (alanOf(x.p).some((id) => (S.al || []).includes(id)) && x.raw >= 55))
      .sort((a, b) => (alanOf(b.p).some((id) => (S.al || []).includes(id)) ? 1 : 0) - (alanOf(a.p).some((id) => (S.al || []).includes(id)) ? 1 : 0) || b.raw - a.raw)
      .slice(0, 4);
  if (!ex.length) return "";
  return (
    '<div class="card noprint"><h2>Neden bazı bölümler çıkmadı?</h2><p class="mu"><small>Bunlar genel olarak sana yakın olsa da cevaplarına göre önermedik:</small></p><ul>' +
    ex.map((x) => "<li><b>" + esc2(nm(x.p)) + ":</b> " + esc2(exclReasons(x).join("; ")) + ".</li>").join("") +
    "</ul></div>"
  );
}

// ===== Dinamik soru akışı: önceki cevaplara göre sonraki ekranlar şekillenir =====
// Sevmediğini ya da zorlandığını belirttiğin konu başka bir soruda yeni kılıkla tekrar karşına çıkmaz.
const FIELD_GRP = { sag: ["Sağlık ve insan"], muh: ["Bilgisayar ve teknik", "Sayı ve bilim"], bil: ["Bilgisayar ve teknik"], huk: ["Dil, hukuk ve toplum"], isl: ["İş ve hizmet"], egt: ["Dil, hukuk ve toplum"], san: ["Yaratıcılık ve medya"], tur: ["İş ve hizmet"], ilt: ["Yaratıcılık ve medya", "Dil, hukuk ve toplum"], spo: ["Çalışma tarzı", "Sağlık ve insan"], bilm: ["Sayı ve bilim"] };
// yetenek → ilişkili ilgi boyutu (boyut gizlenmişse o yeteneği sorma)
const SKD = { 0: [3], 1: [0], 2: [0, 5], 3: [7], 4: [2], 5: [2], 6: [11], 7: [4], 8: [4], 9: [4], 10: [5, 3], 11: [5], 12: [0, 12], 13: [7], 14: [3], 15: [1], 16: [1], 17: [10], 18: [6], 19: [6], 20: [12, 0], 21: [2], 22: [2], 23: [13], 24: [1], 25: [11], 26: [3], 27: [2] };
function liveEv() {
  const d = Array(14).fill(0),
    h = Array(14).fill(0),
    q = (sel) => document.querySelectorAll("#qaw " + sel);
  for (let i = 0; i < 14; i++) {
    const c = document.querySelector("#qaw input[name=sa" + i + "]:checked");
    if (c) {
      const k = +c.value;
      if (k == 0) d[i] += 3;
      else if (k == 1) d[i] += 2;
      else if (k == 3) h[i] += 2;
      else if (k == 4) h[i] += 3;
    }
  }
  q("input[name=av]:checked").forEach((x) => AV[+x.value][1].forEach((i) => (d[i] += 3)));
  q("input[name=ch]:checked").forEach((x) => CH[+x.value][1].forEach((i) => (h[i] += 2)));
  AB.forEach(([, a, b], i) => {
    const c = document.querySelector("#qaw input[name=ab" + i + "]:checked");
    if (!c) return;
    const ch = +c.value == 0 ? a : b,
      ot = +c.value == 0 ? b : a;
    ch[1].forEach(([x, w]) => (h[x] += w * 0.7));
    ot[1].forEach(([x, w]) => (d[x] += w * 0.4));
  });
  ((S.pr && S.pr.avoid) || []).forEach((i) => Number.isInteger(+i) && +i >= 0 && +i < 14 && (d[+i] += 3));
  (S.wants || []).filter(Boolean).forEach((p) => {
    (REQ[p.n] || []).forEach((i) => (h[i] += 1.5));
    p.v.forEach((x, i) => x >= 8 && GR[i] != "T" && (h[i] += 1));
  });
  const lo = new Set(d.map((x, i) => (x >= 3 && x > h[i] ? i : -1)).filter((i) => i >= 0));
  const lo2 = new Set(d.map((x, i) => (x >= 2 && x > h[i] ? i : -1)).filter((i) => i >= 0)); // "Az" da sayılır (yalnızca ilgi listesi için)
  const grp = {};
  q("input[name=al]:checked").forEach((x) => (FIELD_GRP[x.value] || []).forEach((g) => (grp[g] = (grp[g] || 0) + 3)));
  return { d, h, lo, lo2, grp };
}
function adaptStep(st, dir) {
  try {
    if (!st || S.noAdapt) return;
    // Genel ikili sorular: iki tarafın da düzeyini kendini değerlendirmede zaten belirttiysen soruyu atla (cevabı oradan türet)
    const ab = st.querySelector("input[name^=ab]");
    if (ab) {
      const n = +ab.name.slice(2),
        lv = (d) => {
          const c = document.querySelector("#qaw input[name=sa" + d + "]:checked");
          return c ? +c.value : null;
        },
        la = lv(AB[n][1][1][0][0]),
        lb = lv(AB[n][2][1][0][0]);
      if (la != null && lb != null && Math.abs(la - lb) >= 2) {
        const sec = st.querySelector("input[name=ab" + n + "][value=\"" + (la > lb ? 0 : 1) + "\"]");
        if (sec && !st.querySelector("input:checked")) sec.checked = true;
        const go = st.querySelector(dir < 0 ? "[data-go=back]" : "[data-go=next]");
        if (go) setTimeout(() => go.click(), 40);
        return;
      }
    }
    // Kaçınma adımı: yalnızca kan/bakım/konuşma gibi risk taşıyan alanlarda (sağlık, eğitim, hukuk) veya alan seçilmemişse sorulur
    if (st.querySelector("input[name=av]")) {
      const al = [...document.querySelectorAll("input[name=al]:checked")].map((x) => x.value);
      if (al.length && !al.some((a) => ["sag", "egt", "huk"].includes(a))) {
        const go = st.querySelector(dir < 0 ? "[data-go=back]" : "[data-go=next]");
        if (go) setTimeout(() => go.click(), 40);
        return;
      }
    }
    const ev = liveEv(),
      note = (id, n, extra) => {
        let e = dq(id);
        if (!e) {
          e = document.createElement("p");
          e.id = id;
          e.className = "mu";
          const nav = st.querySelector("[data-go]");
          (nav ? nav.parentNode : st).insertAdjacentElement("beforebegin", e);
        }
        e.className = "";
        e.hidden = !n;
        e.style.cssText = n ? "margin:14px 0;padding:14px 16px;border:2px solid var(--a2,#b45309);border-radius:12px;background:rgba(245,158,11,.12);font-size:1.05rem;line-height:1.5;font-weight:600" : "";
        e.innerHTML = n ? "Cevaplarına göre " + n + " seçenek gizlendi" + (extra || "") + '.<br><button type="button" class="adall" style="width:auto;background:transparent;box-shadow:none;border:0;text-decoration:underline;padding:6px 0 0;color:inherit;cursor:pointer;font:inherit">Hepsini göster</button>' : "";
        const b = e.querySelector(".adall");
        if (b) b.onclick = () => ((S.noAdapt = 1), st.querySelectorAll("label.rd,h3.chg,.opts").forEach((x) => (x.hidden = false)), (e.innerHTML = ""), (e.style.cssText = ""), (e.hidden = true));
      };
    const hideIf = (labels, dimsOf, birincil, az) => {
      const L = az ? ev.lo2 : ev.lo;
      let n = 0;
      labels.forEach((l) => {
        const dm = dimsOf(l),
          inp = l.querySelector("input"),
          gizle = dm.length && (birincil ? L.has(dm[0]) : dm.every((i) => L.has(i))) && !(inp && inp.checked);
        l.hidden = !!gizle;
        if (gizle) n++;
      });
      return n;
    };
    if (st.querySelector("input[name=ch]")) {
      const n = hideIf([...st.querySelectorAll("label.rd")], (l) => CH[+l.querySelector("input").value][1], true, true);
      const groups = [...st.querySelectorAll("h3.chg")].map((h) => ({ h, o: h.nextElementSibling }));
      groups.forEach((g) => {
        const vis = [...g.o.querySelectorAll("label.rd")].filter((l) => !l.hidden);
        g.h.hidden = g.o.hidden = !vis.length;
        g.sc = (ev.grp[g.h.textContent] || 0) + vis.reduce((a, l) => a + CH[+l.querySelector("input").value][1].reduce((t, i) => t + ev.h[i], 0), 0) / (vis.length || 1);
      });
      const nav = st.querySelector("[data-go]").parentNode;
      [...groups].sort((a, b) => b.sc - a.sc).forEach((g) => (nav.insertAdjacentElement("beforebegin", g.h), nav.insertAdjacentElement("beforebegin", g.o)));
      note("chd", n, ", ilgini çeken gruplar öne alındı");
    } else if (st.querySelector("input[name=av]")) {
      note("avd", hideIf([...st.querySelectorAll("label.rd")], (l) => AV[+l.querySelector("input").value][1]), " (bunlardan zaten kaçındığını belirttin)");
    } else if (st.querySelector("input[name^=dqm]")) {
      const nm0 = st.querySelector("input[name^=dqm]").name,
        gi = +nm0.slice(3),
        n = hideIf([...st.querySelectorAll("label.rd")], (l) => DQ[gi].o[+l.querySelector("input").value][1].filter(([, w]) => w > 0).map(([i]) => i));
      note("dqd" + gi, n, "");
      if (![...st.querySelectorAll("label.rd")].some((l) => !l.hidden)) setTimeout(() => (st.querySelector("[data-go=next]") || {}).click && st.querySelector("[data-go=next]").click(), 60);
    }
  } catch (e) {
    console.error("adapt", e);
  }
}
