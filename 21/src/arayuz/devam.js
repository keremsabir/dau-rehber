import { yerelDepo } from "../temel/yerel-depo.js";
import { consentOk, wipeLocal } from "./onay.js";
import { byId, PROGRAMLAR } from "../temel/temel.js";
import { istekAdimi, istekJetonu, setIstekAdimi, setIstekJetonu } from "../ag/api.js";
import { oturumDurumu, setMsg, setOturumDurumu } from "../temel/durum.js";
import { aktifSihirbaz, initQaMode, qaHtml, setAktifSihirbaz, sihirbazKur } from "../sorular/sihirbaz.js";
import { olayGonder } from "../sonuc/sonuc-kartlari.js";
import { finish } from "../sonuc/sonuc.js";

// ---------- Kaldığı yerden devam ----------
const DR_FIELDS = ["u", "s", "d", "d2", "pt", "pn", "sr", "t"];

function draftSave() {
  if (!consentOk()) return; // rıza verilmeden yazılanlar cihaza kaydedilmez
  const v = {};
  DR_FIELDS.forEach((k) => {
    if (byId(k)) v[k] = byId(k).value;
  });
  if (!v.t && !v.pn && !v.sr && !v.d) return yerelDepo.del("dr_f");
  yerelDepo.set("dr_f", JSON.stringify({ ts: Date.now(), v }));
}

function draftRestore() {
  let d;
  try {
    d = JSON.parse(yerelDepo.get("dr_f") || "null");
  } catch {
    // kayıt bozuk ya da okunamıyorsa yok sayılır
  }
  if (!d || !d.v || Date.now() - d.ts > 7 * 864e5) return false;
  DR_FIELDS.forEach((k) => {
    if (byId(k) && d.v[k] != null) {
      byId(k).value = d.v[k];
      if (byId(k).tagName == "SELECT") byId(k).dispatchEvent(new Event("change", { bubbles: true }));
    }
  });
  return !!d.v.t;
}

function readAns() {
  const a = { r: {}, c: [], t: {} };
  document.querySelectorAll("#qaw input[type=radio]:checked").forEach((x) => (a.r[x.name] = x.value));
  document.querySelectorAll("#qaw input[name=ch]:checked").forEach((x) => a.c.push(x.value));
  a.m = a.m || [];
  document
    .querySelectorAll("#qaw input[name^=dqm]:checked,#qaw input[name=al]:checked,#qaw input[name=av]:checked")
    .forEach((x) => a.m.push([x.name, x.value]));
  document.querySelectorAll("#qaw textarea").forEach((x) => {
    if (x.value) a.t[x.id] = x.value;
  });
  return a;
}

function snapSave(first) {
  let o = {};
  try {
    o = JSON.parse(yerelDepo.get("dr_s") || "{}");
  } catch {
    // kayıt bozuk ya da okunamıyorsa yok sayılır
  }
  if (first || !o.t0) {
    o = {
      t0: Date.now(),
      S: {
        t: oturumDurumu.t,
        u: oturumDurumu.u,
        lv: oturumDurumu.lv,
        pn: oturumDurumu.pn,
        pt: oturumDurumu.pt,
        sr: oturumDurumu.sr,
        wants: (oturumDurumu.wants || []).map((p) => p.id),
        pr: oturumDurumu.pr,
        v1: oturumDurumu.v1,
        sc: oturumDurumu.sc,
      },
    };
  }
  o.tok = istekJetonu;
  o.step = istekAdimi;
  o.q = oturumDurumu.quick !== false;
  o.ans = readAns();
  yerelDepo.set("dr_s", JSON.stringify(o));
}

function snapClear() {
  yerelDepo.del("dr_s");
}

function snapResume(o) {
  const n = (x) => (x == null ? NaN : x);
  setOturumDurumu({
    ...o.S,
    pn: n(o.S.pn),
    sr: n(o.S.sr),
    wants: (o.S.wants || []).map((id) => PROGRAMLAR.find((p) => p.id == id)).filter(Boolean),
  });
  setIstekJetonu(o.tok);
  setIstekAdimi(o.step || 1);
  byId("qa").innerHTML = qaHtml();
  setAktifSihirbaz(sihirbazKur(byId("qaw"), { prog: byId("qp"), fin: 1 }));
  byId("fin").onclick = finish;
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
    if (byId(id)) byId(id).value = v;
  });
  const steps = [...byId("qaw").querySelectorAll(".st")].filter((e) => !e.hidden);
  let i = steps.findIndex((s) => s.querySelector("input[type=radio]") && !s.querySelector("input:checked"));
  if (i < 0) i = steps.length - 1;
  aktifSihirbaz.show(i);
  olayGonder("qa");
}

function initResume() {
  const base = draftRestore();
  let o = null;
  try {
    o = JSON.parse(yerelDepo.get("dr_s") || "null");
  } catch {
    // kayıt bozuk ya da okunamıyorsa yok sayılır
  }
  const fresh = o && o.S && o.tok && Date.now() - o.t0 < 100 * 60 * 1000;
  if (!fresh && o) snapClear();
  if (!fresh && !base) return;
  const mins = fresh ? Math.max(1, Math.round((Date.now() - o.t0) / 60000)) : 0;
  byId("qa").innerHTML =
    '<div class="card" id="rsm"><h2>' +
    (fresh ? "Yarım kalan değerlendirmen var" : "Önceki yazdıkların geri yüklendi") +
    '</h2><p class="mu">' +
    (fresh
      ? "Yaklaşık " + mins + " dakika önce başladığın değerlendirmeye, sorulara kaldığın yerden devam edebilirsin. Yeni hak harcanmaz."
      : "Sayfayı yenilesen de yazdıkların bu cihazda duruyor. İstersen silebilirsin.") +
    "</p>" +
    (fresh ? '<button id="rsb">Kaldığım yerden devam et</button>' : "") +
    '<button id="rsc" style="background:#fff;color:var(--ac);border:1.5px solid var(--ac);box-shadow:none;margin-top:8px">Kayıtlı bilgileri sil</button></div>';
  if (fresh)
    byId("rsb").onclick = () => {
      try {
        snapResume(o);
      } catch {
        snapClear();
        byId("qa").innerHTML = "";
        setMsg('<span class="err">Kayıt geri yüklenemedi, baştan başlaman gerekiyor.</span>');
      }
    };
  byId("rsc").onclick = () => {
    wipeLocal();
    byId("qa").innerHTML = "";
    DR_FIELDS.forEach((k) => {
      if (byId(k) && k != "u" && k != "s") byId(k).value = "";
    });
  };
}

function initPersist() {
  document.addEventListener("input", (e) => {
    if (e.target.closest && e.target.closest("#qaw")) {
      if (oturumDurumu && oturumDurumu.pr) snapSave();
    } else if (DR_FIELDS.includes(e.target.id)) draftSave();
  });
  document.addEventListener("change", (e) => {
    if (e.target.closest && e.target.closest("#qaw")) {
      if (oturumDurumu && oturumDurumu.pr) snapSave();
    } else if (DR_FIELDS.includes(e.target.id)) draftSave();
  });
}

export { initPersist, initResume, snapClear, snapSave };
