# Bölüm Rehberi (dau-rehber)

Lise öğrencilerine ilgi ve yeteneklerine göre üniversite bölümü öneren tek sayfalık araç.

## Yapı
- `worker.js`: Cloudflare Worker. DeepSeek vekil sunucusu; IP başına hak sınırı, günlük tavan, imzalı jeton, yönetici istatistikleri. Sayaçlar `Limiter` Durable Object sınıfında.
- `wrangler.toml`: Worker ayarı (Durable Object tanımı, izleme, izinli adres).
- `src/`: sitenin **asıl kaynak kodu**, konulara göre modüllere bölünmüştür (aşağıda "Kaynak kod düzeni"). Düzenlemeyi burada yaparsın.
- `site/index.html`, `site/404.html`, `site/_headers`: sayfa iskeleti ve stiller, hata sayfası, Cloudflare Pages güvenlik başlıkları (CSP: yalnızca kendi dosyalarına izin verir).
- `site/uygulama.js`, `site/sozluk-en.js`, `site/parca-*.js`: **derleme çıktısı** (`npm run derle` üretir). Elle düzenlenmez, git'e girmez; her `deneme` ve `yayinla-site` komutu önce bunları yeniden üretir.
- `araclar/derle.js`: `src/` klasörünü esbuild ile `site/` içine paketler. `araclar/veri.js`: CSV'den yerleştirme verisi üretir.

## Kaynak kod düzeni (`src/`)
- `ana.js`: tüm modülleri doğru sırayla yükler (derlemenin giriş noktası).
- `temel/`: ortak veri ve yardımcılar (bölüm listesi `PROGRAMLAR`, boyutlar, `htmlKacis`, oturum durumu `oturumDurumu`, yerel depo).
- `veri/`: yerleştirme/indirim verisi (`veri.js`, CSV'den üretilir) ve bölüm kartları (`kartlar.js`).
- `analiz/`: puanlama (`score`).
- `sorular/`: soru sihirbazı, eleme soruları, çekirdek/yetenek/bağlam/senaryo soruları.
- `sonuc/`: sonuç listesi, kartlar, "neden yok", paylaşım, hayal kartı.
- `ai/`: yapay zekâ cevaplarının denetimi. `ag/`: Worker'la konuşma.
- `bilgi/`: okul bilgisi ve taban puan/başarı sırası.
- `arayuz/`: aydınlatma/onay, devam et, yükleme ekranı, okunabilirlik (yazı boyutu), KKTC modu, duyuru (bakım mesajı).
- `yonetim/`: yönetici girişi ve paneli.
- `dil/`: Türkçe/İngilizce desteği. `sozluk-en.js` İngilizce sözlüktür ve yalnızca İngilizce seçilince ayrı dosya olarak yüklenir.

## Testler
Proje klasöründe (`package.json`'ın olduğu yer) bir kez `npm install` yaz, sonra `npm test` (Node 18 veya üstü). Testler `src/` modüllerini esbuild ile paketleyip sahte tarayıcıda çalıştırır; bu yüzden `npm install` şarttır.
- `tests/uygulama.test.js`: bölüm verisi bütünlüğü, `score()`, `girisIhtimali()`, `barajDurumu()`, eleme mantığı. (`tests/giris.js`: testlerin kullandığı iç öğeleri `src/` modüllerinden toplayan giriş dosyası.)
- `tests/worker.test.js`: hız sınırı, günlük tavan, jeton, hata iadesi, yönetici sayaçları (sahte Durable Object ile).
- `tests/uygulama.test.js` içindeki regresyon testleri: her bölümün kendi profili ilk 5'te çıkıyor mu, cevaplara gürültü eklenince (±1, ±2, ±3) doğru bölüm ilk 5'te kalıyor mu, T.C. öğrencisine açık her bölümün puan satırı var mı. Puanlama sayısını değiştirince bu testler neyin bozulduğunu gösterir.
- `tests/duman.test.js`: gerçek tarayıcıda uçtan uca test (sayfa açılıyor mu, rıza penceresi, sorular, sonuç, "hepsi aynı" uyarısı). **Playwright kurulu değilse bu test ATLANIR ve `npm test` yine yeşil görünür.** Çalıştırmak için bir kez `npm install` ve `npx playwright install chromium`, sonra `npm run duman`.

## Biçim ve lint
- `npm run bicim`: kodu Prettier ile düzenli biçime getirir (`src`, `tests`, `araclar`). `npm run bicim-kontrol` yalnızca denetler, dosyayı değiştirmez.
- `npm run lint`: ESLint ile tanımsız ad, kullanılmayan değişken gibi hataları arar.
- İkisi de `npm test` ve `yayinla` komutlarının parçası **değildir**; istediğin zaman ayrı çalıştırılır. `worker.js` bu ikisinin kapsamı dışındadır.

## Diğer dosyalar
- `holland_inceleme.csv`: eski Holland (RIASEC) denemesi. Danışman onayı olmadığı için uygulamada kullanılmıyor ve kartlardan kaldırıldı; dosya yalnızca kayıt için duruyor.


## İzleme ve bildirim
Worker her saat başı (cron) kotayı, hata oranını ve sitenin açık olup olmadığını kontrol eder; pazartesi 09:00'da (TSİ) haftalık özet yollar. Bildirim kanalı için bir kez şunları ekle (biri yeter):
- Telegram: `npx wrangler secret put TG_TOKEN` ve `npx wrangler secret put TG_CHAT`
- ntfy uygulaması: `npx wrangler secret put NTFY_TOPIC` (telefona ntfy kurup aynı konuya abone ol; konu adını tahmin edilmesi zor seç)
Kanal tanımlı değilse bildirim yalnızca Cloudflare günlüğüne yazılır. Aynı uyarı aynı gün tekrarlanmaz.

## Test sürümü
`npx wrangler deploy --env test` ayrı bir Worker (`dau-rehber-api-test`) yayınlar; kendi sayaçları vardır. Gizli değerleri `--env test` ekleyerek ayrıca gir. Siteyi önizlemek için: `npm run derle` sonra `npx wrangler pages deploy site --project-name dau-rehber --branch test` (adres `test.dau-rehber.pages.dev`; bu adreste sayfa otomatik test Worker'ını kullanır ve üstte turuncu "TEST SÜRÜMÜ" şeridi görünür).

## Yayınlama
Proje klasöründe terminalde:
- `npm run deneme`: önce siteyi derler, sonra `https://deneme.dau-rehber.pages.dev` adresine yayınlar (gerçek Worker'ı kullanır; öğrencilere görünmez, denemek içindir).
- `npm run yayinla`: önce testleri çalıştırır, hepsi geçerse sunucuyu (Worker) ve siteyi sırayla yayınlar.
- `npm run yayinla-site`: siteyi derleyip yalnızca siteyi yayınlar. Dal adı **production** olmalıdır (projenin production dalı budur; `main` yazarsan yayın yalnızca önizleme adresinde görünür).
- `npm run yayinla-sunucu`: yalnızca Worker'ı yayınlar.
Not: komutlar `npx wrangler` kullanır; wrangler'a bir kez giriş yapmış olman yeterli (`npx wrangler login`). Yayın komutlarını yalnızca proje klasöründe çalıştır.

## Bakım mesajı
Sayfanın üstüne uyarı şeridi koymak için `src/arayuz/duyuru.js` içindeki `DUYURU.tr` (ve istersen `en`) alanına mesajı yaz, siteyi yayınla (`npm run yayinla-site`). Boş bırakınca şerit görünmez.
