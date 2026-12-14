// Yerleştirme verisi güncelleme düzeni: CSV -> doğrulama -> src/veri/veri.js
const test = require("node:test"),
  assert = require("node:assert/strict"),
  fs = require("fs"),
  path = require("path");
const { csvOku, coz, uret, eskiOku, fark } = require("../araclar/veri-lib");
const KOK = path.join(__dirname, ".."),
  oku = (f) => fs.readFileSync(path.join(KOK, "veri", f), "utf8");
const gercek = () => ({ yerlestirme: oku("yerlestirme.csv"), indirim: oku("indirim.csv"), surum: oku("surum.csv") });
const BAS = "Bölüm;Tür;Puan türü;Dil;Burslu;Ücretli;Burslu sıra;Ücretli sıra\n";
const IBAS = "Bölüm;Tür;Puan türü;Kod\n";
const SUR = "Ayar;Değer\nad;2027 tablosu\ntarih;01.12.2027\n";
const kur = (y, i = "", s = SUR) => coz({ yerlestirme: BAS + y, indirim: IBAS + i, surum: s });

test("src/veri/veri.js, veri/*.csv ile senkron (csv'yi değiştirdiysen npm run veri-yaz çalıştır)", () => {
  const r = coz(gercek());
  assert.deepEqual(r.hata, []);
  assert.equal(fs.readFileSync(path.join(KOK, "src", "veri", "veri.js"), "utf8"), uret(r));
});
test("Excel (Türkçe) biçimi: noktalı virgül, ondalık virgül, binlik nokta, BOM okunur", () => {
  const r = kur("﻿Bilgisayar Mühendisliği;L;SAY;Türkçe;360,33;;133.398;\n".replace("﻿", ""));
  assert.deepEqual(r.hata, []);
  assert.equal(r.puan[0], "Bilgisayar Mühendisliği|L|SAY|Türkçe|360.33||133398|");
  assert.equal(csvOku("﻿a;b\nx;y\n")[0].h[0], "x");
  assert.deepEqual(csvOku('a,b\n"x,1",y\n')[0].h, ["x,1", "y"]);
});
test("hatalı veri yazılmadan yakalanır (tür, puan türü, sayı, aralık, yinelenen satır, eksik tarih, indirim kodu)", () => {
  const r = kur(
    "Tıp;X;SAY;;350;;1000;\nTıp;L;ZZZ;;abc;;10;\nFizik;L;SAY;;9999;;1;\nKimya;L;SAY;;350;;1;\nKimya;L;SAY;;350;;1;\nHukuk;L;EA;;;;;\n",
    "Tıp;L;SAY;q\n",
    "Ayar;Değer\nad;x\ntarih;2027\n"
  );
  const t = r.hata.join("\n");
  [
    "tür L veya O olmalı",
    "puan türü",
    "burslu puan sayı olmalı",
    "makul aralıkta değil",
    "iki kez yazılmış",
    "ikisi de boş",
    "indirim kodu",
    "GG.AA.YYYY",
  ].forEach((x) => assert.ok(t.includes(x), "yakalanmadı: " + x + "\n" + t));
});
test("ters yazılmış değerler ve tanımsız bölüm adı uyarı verir", () => {
  const r = coz({ yerlestirme: BAS + "Tıp;L;SAY;;300;350;500;100\nTıpp;L;SAY;;350;;1;\n", indirim: IBAS, surum: SUR }, ["Tıp"]);
  assert.deepEqual(r.hata, []);
  const u = r.uyari.join("\n");
  assert.ok(u.includes("ücretli puan (350) burslu puandan (300) yüksek") && u.includes("burslu sıra (500)") && u.includes('"Tıpp"'));
});
test("fark raporu: eklenen, silinen, değişen ve büyük değişim işareti", () => {
  const e = eskiOku(uret({ puan: ["Tıp|L|SAY||400||1000|", "Fizik|L|SAY||300||5000|"], inf: [], surum: { ad: "a", tarih: "01.01.2026" } }));
  const y = { puan: ["Tıp|L|SAY||402||1900|", "Kimya|L|SAY||310||6000|"], inf: [] };
  const f = fark(e, y).join("\n");
  assert.ok(f.includes("Tıp (L) · burslu puan: 400 → 402") && !f.includes("burslu puan: 400 → 402  ⚠"));
  assert.ok(f.includes("burslu sıra: 1000 → 1900  ⚠ büyük değişim"));
  assert.ok(f.includes("+ yerleştirme: Kimya (L) eklendi") && f.includes("- yerleştirme: Fizik (L) silindi"));
});
