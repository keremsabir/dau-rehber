# Yerleştirme verisini güncelleme (her yıl)

Bu klasördeki üç dosya sitedeki **puan, sıralama ve indirim** bilgilerinin kaynağıdır. Kodu açmana gerek yok.

| Dosya | İçinde ne var |
|---|---|
| `yerlestirme.csv` | Her bölüm için burslu/ücretli taban puan ve başarı sırası |
| `indirim.csv` | Her bölümün ücretli kontenjan indirim kodu |
| `surum.csv` | Sitenin altında yazan veri adı ve güncelleme tarihi |

## Adımlar

1. **Dosyaları Excel'de aç** (çift tıkla). Değerleri yeni yılın tablosuna göre değiştir.
   - Ondalık için virgül kullanabilirsin (360,33). Sıralamayı noktasız yaz (133398).
   - Bilmediğin bir değeri **boş bırak**, uydurma.
2. **Kaydederken** "Farklı Kaydet → **CSV UTF-8 (virgülle ayrılmış)**" seç. Dosya adı ve yeri aynı kalsın.
3. `surum.csv` içindeki **tarihi** (GG.AA.YYYY) ve gerekirse adı (ör. "2027 yerleştirme tablosu…") güncelle.
4. Terminalde klasörde şunu çalıştır: `npm run veri`
   - Hataları ve uyarıları gösterir, eski verilerle **farkı** listeler (⚠ işaretli satırlar çok büyük değişimdir; yazım hatası olabilir, bir daha bak).
   - Hiçbir şeyi değiştirmez, güvenle istediğin kadar çalıştırabilirsin.
5. Temizse: `npm run veri-yaz` (eski veriyi `veri/arsiv/` klasörüne yedekler, `src/veri/veri.js`'i günceller).
6. `npm test` → `npm run deneme` ile dene → `npm run yayinla`.

## Önemli
- `src/veri/veri.js` dosyasını elle düzenleme; her seferinde CSV'den üretilir.
- Yeni bir bölüm eklenecekse önce uygulamada tanımlanması gerekir (bu bir kod değişikliğidir). Tabloda olup uygulamada olmayan bölüm uyarı verir ve kullanılmaz.
- İndirim kodları: `a` = ilk 3 tercihe %75 ve 4-5. tercihe %50 · `b` = ilk 3 tercihe %25 · `c` = %75 · `d` = ilk 3 tercihe %50 · `e` = İngilizce/Türkçe farklı · `n` = ücretli kontenjan yok. Sonundaki `+` = %50 indirimli kontenjanda ilk 3 tercihe ek %25.
- Puan türü: SAY, EA, SÖZ, DİL, TYT, Y (özel yetenek). Tür: L = lisans, O = ön lisans.
- Hata olursa komut ne olduğunu ve hangi satırda olduğunu yazar. Düzeltip tekrar çalıştır.
