import { byId, htmlKacis, SUNUCU_RED_KODLARI } from "./temel.js";
import { callApi } from "../ag/api.js";

let yapayZekaKapali = false; // yapay zekâ yanıt vermediyse bu oturumda bir daha çağrılmaz; sonuçlar yalnızca cevaplardan üretilir

const yapayZekayaSor = async (p, label) => {
  if (yapayZekaKapali) throw { code: "noai", label };
  for (let k = 0; ; k++) {
    try {
      return await callApi(p);
    } catch (hata) {
      const e = typeof hata != "object" || !hata ? { message: String(hata) } : hata;
      if (k || label == "profil" || SUNUCU_RED_KODLARI.includes(e.code)) {
        e.label = label;
        throw e;
      }
    }
  }
};

let oturumDurumu = {};

const setMsg = (h) => {
  byId("msg").innerHTML = h;
  const q = byId("qm");
  if (q) q.innerHTML = h;
};

const boyutVektoru = (a) => {
  const v = (a || []).slice(0, 14).map((x) => (x == null || x === "" || !isFinite(+x) ? 4 : Math.max(0, Math.min(9, Math.round(+x)))));
  while (v.length < 14) v.push(4);
  return v;
};

const listeOgeleri = (a) => (a || []).map((x) => "<li>" + htmlKacis(x) + "</li>").join("");

export function setOturumDurumu(v) {
  return (oturumDurumu = v);
}

export function setYapayZekaKapali(v) {
  return (yapayZekaKapali = v);
}

export { boyutVektoru, listeOgeleri, oturumDurumu, setMsg, yapayZekaKapali, yapayZekayaSor };
