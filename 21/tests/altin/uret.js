// Altın kayıt için örnek öğrenci profilleri üretir ve personalar.json dosyasına yazar. Yalnızca bir kez, eski kodun bölüm tablosuna bakarak çalıştırılır;
// çıktı sabit bir dosyadır (tohumlu rastgele sayı), bu yüzden sonradan tarayıcı paketinde bölüm rakamı kalmasa da altın kayıt aynı girdilerle yinelenir.
// Çalıştır:  node tests/altin/uret.js
const fs = require("fs"),
  path = require("path");
const { appYukle } = require("../yardimci");

const mulberry32 = (a) => () => {
  a |= 0;
  a = (a + 0x6d2b79f5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

const CUMLELER = {
  olumlu: [
    "Matematik ve problem çözmeyi severim.",
    "Bilgisayarda yeni şeyler denemeyi çok severim.",
    "İnsanlara yardım etmek beni mutlu eder.",
    "Resim yapmayı ve tasarım yapmayı severim.",
    "Takım halinde çalışmaktan hoşlanırım.",
    "Deney yapmak ve araştırmak ilgimi çeker.",
    "Kitap okumayı ve yazı yazmayı severim.",
    "Bir iş kurmayı hayal ediyorum.",
    "Spor yapmayı ve hareketli işleri severim.",
    "Sunum yapmak bana keyif veriyor.",
  ],
  olumsuz: [
    "Kalabalık önünde konuşmaktan hoşlanmam.",
    "Matematik bana sıkıcı geliyor.",
    "Kan görmekten korkarım ve hastaneden hoşlanmam.",
    "Uzun yazılar yazmak istemem.",
    "Gece nöbeti tutmak istemiyorum.",
    "Ekip çalışmasında zorlanırım.",
    "Fiziksel olarak yorucu işlerden kaçınırım.",
    "Bilgisayar başında uzun süre oturmayı sevmem.",
  ],
  zayif: ["Fizikte biraz zayıfım.", "Detaylara dikkat etmekte zorlanırım.", "Kodlama konusunda kendimi yetersiz hissediyorum."],
  nötr: ["Henüz ne okumak istediğimi tam bilmiyorum.", "Öğretmenlerim bana çalışkan olduğumu söylüyor.", "Okulda notlarım ortalamanın üstünde."],
};
const SENARYO = [
  {
    q: "Takımdaki bir arkadaşın görevini yapmadı ve teslim yarın. Sen ne yaparsın?",
    o: [
      ["Hemen kendim yaparım", [[4, -2]]],
      ["Onunla konuşup birlikte bitiririm", [[21, 2]]],
      ["Hocaya haber veririm", []],
    ],
  },
  {
    q: "Bir sahnede kısa bir konuşma yapman gerekiyor. Sen…",
    o: [
      ["Heyecanlanırım ama keyif alırım", [[25, 2]]],
      ["Çok gerilirim", [[25, -2]]],
    ],
  },
  {
    q: "Karmaşık bir problemi çözmek için saatlerce uğraşman gerekirse…",
    o: [
      ["Keyif alırım", [[2, 2]]],
      ["Çabuk sıkılırım", [[2, -2]]],
      ["Ara ara dinlenerek çözerim", []],
    ],
  },
];

function uret(N = 200, ofset = 0) {
  const { T } = appYukle(),
    P = T.P;
  const out = [];
  for (let i = 0; i < N; i++) {
    const r = mulberry32(1000 + (i + ofset) * 7919),
      ri = (n) => Math.floor(r() * n),
      pick = (a) => a[ri(a.length)],
      chance = (p) => r() < p;
    const arche = P[ri(P.length)],
      tv = arche.v.map((x) => Math.max(0, Math.min(9, x + ri(5) - 2)));
    const u = i % 10 < 6 ? "TC" : i % 10 < 9 ? "KKTC" : "KKTC4",
      yazili = i % 2 == 0,
      kacin = (i >> 1) % 2 == 0,
      s = pick(["LO", "LO", "LO", "LO", "LO", "LO", "LO", "L", "L", "O"]),
      hizli = chance(0.6);
    // istenen bölümler (0-2); kimlik = ad + düzey
    const nw = pick([0, 0, 0, 0, 1, 1, 1, 1, 2, 2]),
      wants = [];
    while (wants.length < nw) {
      const p = chance(0.5) ? arche : pick(P);
      if (!wants.includes(p.id) && (s == "LO" || p.l == s)) wants.push(p.id);
    }
    // İstenen bölüm seçildiyse puan/sıra girilmez: site puan türü ya da sıra şartını karşılamayan bölümü baştan reddeder (bu yol ayrıca test edilir).
    const pt0 = u == "TC" && chance(0.5) ? pick(["SAY", "EA", "SÖZ", "DİL", "TYT"]) : "",
      pn0 = pt0 ? 180 + ri(300) : "",
      sr0 = u == "TC" && chance(0.5) ? 3000 + ri(700000) : "",
      pt = nw ? "" : pt0,
      pn = nw ? "" : pn0,
      sr = nw ? "" : sr0;
    // metin
    let t = "";
    if (yazili) {
      const parçalar = [pick(CUMLELER.olumlu), pick(CUMLELER.olumlu)];
      if (chance(0.7)) parçalar.push(pick(CUMLELER.olumsuz));
      if (chance(0.4)) parçalar.push(pick(CUMLELER.zayif));
      if (chance(0.5)) parçalar.push(pick(CUMLELER.nötr));
      t = parçalar.join(" ");
    }
    // yapay zekâ çıktıları (sahte; profilden türetilir)
    const gur = (x, n) => Math.max(0, Math.min(9, x + ri(2 * n + 1) - n)),
      av = kacin ? [...new Set([ri(14), ri(14)])].filter((x) => x != null) : [];
    const pr1 = {
      v: tv.map((x) => gur(x, 1)),
      g: tv.map(() => ri(3)),
      avoid: kacin && chance(0.6) ? av.slice(0, 1) : [],
      ozet: "Matematik, teknoloji ve insanlarla çalışma konularında ilgin öne çıkıyor.",
      sk: [],
      sq: [],
    };
    if (yazili && chance(0.4)) {
      const cümle = t
        .split(". ")[0]
        .toLocaleLowerCase("tr")
        .replace(/[^\p{L}\p{N} ]/gu, " ")
        .replace(/\s+/g, " ")
        .trim();
      if (cümle.length >= 8) pr1.sk.push({ i: ri(28), d: pick([-3, -2, 2, 3]), q: cümle });
    }
    if (yazili && chance(0.35)) {
      const n = 1 + ri(2);
      for (let k = 0; k < n; k++) {
        const s0 = SENARYO[ri(SENARYO.length)];
        pr1.sq.push({ q: s0.q, o: s0.o.map(([t2, sk]) => ({ t: t2, sk })) });
      }
    }
    const r2 = { v: tv.map((x) => gur(x, 1)), avoid: pr1.avoid.slice(), ozet: "Cevaplarına göre teknik ve sayısal alanlara yakınsın." };
    // sorulara cevaplar
    const sa = tv.map((x) => (chance(0.08) ? null : Math.max(0, Math.min(4, Math.round(x / 2.25 + (r() - 0.5) * 1.4))))),
      tek = !yazili && chance(0.1); // bütün cevaplar aynı: "yeterli bilgi yok" yolu
    if (tek) sa.fill(2);
    const ab = [...Array(8)].map(() => (chance(0.12) ? null : ri(2))),
      ch = [...new Set([...Array(ri(8))].map(() => ri(28)))].slice(0, 7),
      avc = kacin ? [...new Set([...Array(1 + ri(3))].map(() => ri(11)))] : [],
      al = [...new Set([...Array(ri(4))].map(() => pick(T.ALAN)[0]))];
    const dqm = { 0: [...new Set([...Array(ri(4))].map(() => ri(9)))], 3: [...new Set([...Array(ri(4))].map(() => ri(7)))] },
      dq = { "1_0": ri(3), "1_1": ri(3), "1_2": ri(3), "1_3": ri(3) };
    for (let k = 0; k < 5; k++) if (chance(0.7)) dq["2_" + k] = ri(3);
    if (chance(0.6)) dq["4_0"] = ri(3);
    out.push({
      no: i,
      u,
      s,
      wants,
      pt,
      pn,
      sr,
      yazili,
      t,
      hizli,
      al,
      sa: yazili ? [] : sa,
      ab,
      ch,
      av: avc,
      dqm,
      dq,
      hd: chance(0.5) ? ri(5) : null,
      oq0: chance(0.25) ? "Bilgisayarlarla ve insanlarla ilgilenmeyi seviyorum, ama emin değilim." : "",
      ai: { pr1, r2 },
      gtohum: 5000 + (i + ofset) * 13,
    });
  }
  return out;
}

if (require.main === module) {
  const kayit = uret(200);
  fs.writeFileSync(path.join(__dirname, "personalar.json"), JSON.stringify(kayit, null, 1));
  console.log(
    "personalar.json yazıldı:",
    kayit.length,
    "profil; yazılı:",
    kayit.filter((x) => x.yazili).length,
    "kaçınmalı:",
    kayit.filter((x) => x.av.length).length
  );
}
module.exports = { uret, mulberry32 };
