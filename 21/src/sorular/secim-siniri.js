import { byId } from "../temel/temel.js";
import { AV_MAX, CH_MAX } from "./sorular.js";

// Seçim sınırı ve sayaç: "zamanın nasıl geçtiğini anlamadığın işler" (en çok 7) ve "kaçındıkların" (en çok 3)
document.addEventListener("change", (e) => {
  const t = e.target;
  if (!t || !t.name || (t.name != "ch" && t.name != "av")) return;
  const max = t.name == "ch" ? CH_MAX : AV_MAX,
    all = [...document.querySelectorAll("input[name=" + t.name + "]:checked")];
  if (all.length > max) {
    t.checked = false;
    const sy = byId(t.name == "ch" ? "chn" : "avn");
    if (sy) {
      sy.textContent = max + "/" + max + " (en fazla " + max + " seçebilirsin)";
      return;
    }
  }
  const n = document.querySelectorAll("input[name=" + t.name + "]:checked").length,
    sy = byId(t.name == "ch" ? "chn" : "avn");
  if (sy) sy.textContent = n + "/" + max;
});
