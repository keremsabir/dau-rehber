import { yerelDepo } from "../temel/yerel-depo.js";

// ===== Okunabilirlik: yazı boyutu (yakınlaştır / uzaklaştır) =====
function initA11y() {
  const root = document.documentElement;
  let st = { f: 0 };
  try {
    st = { ...st, ...JSON.parse(yerelDepo.get("dr_a11y") || "{}") };
  } catch {
    // kayıt bozuk ya da okunamıyorsa varsayılan ayarlar kalır
  }
  const uy = () => {
    root.classList.remove("fs1", "fs2", "fs3");
    if (st.f) root.classList.add("fs" + st.f);
    yerelDepo.set("dr_a11y", JSON.stringify(st));
  };
  const bar = document.createElement("div");
  bar.setAttribute("role", "group");
  bar.setAttribute("aria-label", "Yakınlaştırma ayarları");
  bar.style.cssText = "display:flex;gap:6px;justify-content:flex-end;max-width:760px;margin:0 auto;padding:6px 16px 0";
  const mk = (id, t, lbl, fn) => {
    const b = document.createElement("button");
    b.type = "button";
    b.id = id;
    b.textContent = t;
    b.setAttribute("aria-label", lbl);
    b.style.cssText =
      "margin:0;width:auto;min-width:44px;min-height:44px;padding:6px 10px;font-size:1rem;background:var(--sf);color:var(--tx);border:1px solid var(--bd);box-shadow:none";
    b.onclick = fn;
    bar.appendChild(b);
  };
  mk("a11m", "−", "Uzaklaştır (yazıyı küçült)", () => ((st.f = Math.max(0, st.f - 1)), uy()));
  mk("a11p", "+", "Yakınlaştır (yazıyı büyüt)", () => ((st.f = Math.min(3, st.f + 1)), uy()));
  document.body.insertBefore(bar, document.body.firstChild);
  uy();
  if (/^test\./.test(location.hostname)) {
    const t = document.createElement("div");
    t.textContent = "TEST SÜRÜMÜ: gerçek öğrenciler için değildir";
    t.style.cssText = "background:#b33a0a;color:#fff;text-align:center;font-weight:700;padding:6px";
    document.body.insertBefore(t, document.body.firstChild);
  }
}

export { initA11y };
