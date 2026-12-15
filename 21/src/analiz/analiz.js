import { BOYUTLAR, htmlKacis } from "../temel/temel.js";

// "Dikkat" uyarısı: öğrencinin sevmediğini ya da zorlandığını belirttiği alanlar bölümde yoğunsa (sunucu bunları x.uyar olarak bildirir) gösterilir.
const warn = (x) =>
  x.uyar && x.uyar.length
    ? `<div style="color:var(--no);margin-top:8px"><b>Dikkat:</b> sevmediğini veya zorlandığını belirttiğin şu alanlar bu bölümde yoğun: ${htmlKacis(x.uyar.map((i) => BOYUTLAR[i]).join(", "))}.</div>`
    : "";

export { warn };
