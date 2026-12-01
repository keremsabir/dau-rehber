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
