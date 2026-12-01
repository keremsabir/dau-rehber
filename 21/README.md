# Bölüm Rehberi (dau-rehber)

Lise öğrencilerine ilgi ve yeteneklerine göre üniversite bölümü öneren tek sayfalık araç.

## Yapı
- `worker.js`: Cloudflare Worker. DeepSeek vekil sunucusu; IP başına hak sınırı, günlük tavan, imzalı jeton, yönetici istatistikleri. Sayaçlar `Limiter` Durable Object sınıfında.
- `wrangler.toml`: Worker ayarı (Durable Object tanımı, izleme, izinli adres).
- `site/index.html`: sayfa iskeleti ve stiller.
- `site/app.js`: tüm istemci mantığı. Bölüm verisi (`P`), puanlama (`score`), soru sihirbazı (`wiz`, `qaHtml`, `collect`), eleme soruları (`EG`, `elGate`), sonuç ekranı (`finish`).
- `site/_headers`: Cloudflare Pages güvenlik başlıkları (CSP: yalnızca kendi `app.js`'e izin verir).

## Yayınlama
Bu klasörde:

    npx wrangler deploy
    npx wrangler pages deploy site --project-name dau-rehber --branch main

Gizli değerler dosyada tutulmaz: `DEEPSEEK_API_KEY`, `TOKEN_SECRET`, `OWNER_KEY` (`npx wrangler secret put ...`).

## Testler
Kurulum gerektirmez (Node 18 veya üstü): `21` klasöründe `node --test` yaz.
- `tests/uygulama.test.js`: bölüm verisi bütünlüğü, `score()`, `cc()`, `bl()`, eleme mantığı.
- `tests/worker.test.js`: hız sınırı, günlük tavan, jeton, hata iadesi, yönetici sayaçları (sahte Durable Object ile).

## Dosyalar
- `site/ekler.js`: aydınlatma/onay, kaldığı yerden devam, sonucu kaydet/paylaş, bölüm karşılaştırma, yönetici paneli yardımcıları.
- `site/kartlar.js`: 92 bölümün kısa bilgi kartları.


## İzleme ve bildirim
Worker her saat başı (cron) kotayı, hata oranını ve sitenin açık olup olmadığını kontrol eder; pazartesi 09:00'da (TSİ) haftalık özet yollar. Bildirim kanalı için bir kez şunları ekle (biri yeter):
- Telegram: `npx wrangler secret put TG_TOKEN` ve `npx wrangler secret put TG_CHAT`
- ntfy uygulaması: `npx wrangler secret put NTFY_TOPIC` (telefona ntfy kurup aynı konuya abone ol; konu adını tahmin edilmesi zor seç)
Kanal tanımlı değilse bildirim yalnızca Cloudflare günlüğüne yazılır. Aynı uyarı aynı gün tekrarlanmaz.

## Test sürümü
`npx wrangler deploy --env test` ayrı bir Worker (`dau-rehber-api-test`) yayınlar; kendi sayaçları vardır. Gizli değerleri `--env test` ekleyerek ayrıca gir. Siteyi önizlemek için: `npx wrangler pages deploy site --project-name dau-rehber --branch test` (adres `test.dau-rehber.pages.dev`; bu adreste sayfa otomatik test Worker'ını kullanır ve üstte turuncu "TEST SÜRÜMÜ" şeridi görünür).

## Holland (RIASEC)
`holland_inceleme.csv`: her programın 14 boyuttan türetilen yaklaşık Holland kodu. Danışman sütunları doldurup düzeltirse eşleme tablosu buna göre ayarlanır. Kod puana girmez, kartta ek doğrulama olarak görünür.

## Yayınlama (kısa yol)
Proje klasöründe terminalde:
- `npm run yayinla`: önce testleri çalıştırır, hepsi geçerse sunucuyu (Worker) ve siteyi sırayla yayınlar.
- `npm run yayinla-site`: yalnızca siteyi yayınlar. Dal adı **production** olmalıdır (projenin production dalı budur; `main` yazarsan yayın yalnızca önizleme adresinde görünür).
- `npm run yayinla-sunucu`: yalnızca Worker'ı yayınlar.
Not: komutlar `npx wrangler` kullanır; wrangler'a bir kez giriş yapmış olman yeterli (`npx wrangler login`). Yayın komutlarını yalnızca proje klasöründe çalıştır.
