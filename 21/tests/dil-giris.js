// Dil testleri için giriş: sözlük tarayıcıda tembel yüklenir, burada eşzamanlı kurulur. Yalnız testlerde kullanılır.
import { LANG, sozlukKur, trEn } from "../src/dil/dil.js";
import * as sozluk from "../src/dil/sozluk-en.js";

sozlukKur(sozluk);
globalThis.__D = { trEn, LANG, EN_S: sozluk.EN_S, EN_P: sozluk.EN_P, EN_D: sozluk.EN_D, EN_SK: sozluk.EN_SK };
