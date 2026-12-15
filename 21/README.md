# Bölüm Rehberi (dau-rehber)

[![Kontrol](https://github.com/keremsabir/dau-rehber/actions/workflows/kontrol.yml/badge.svg)](https://github.com/keremsabir/dau-rehber/actions/workflows/kontrol.yml)

Lise öğrencilerine ilgi ve yeteneklerine göre üniversite bölümü öneren tek sayfalık araç.

## Yapı
- `worker.js`: Cloudflare Worker. DeepSeek vekil sunucusu; IP başına hak sınırı, günlük tavan, imzalı jeton, yönetici istatistikleri. Sayaçlar `Limiter` Durable Object sınıfında. Bir istek `handle()` içinde sırayla küçük aşamalardan geçer (istek okuma → bağlam → yönetici girişi/oturumu → istatistik → öneri/aşama sayacı → yazısız başlangıç → yapay zekâ adımı); her aşama kendi işini yapıp ya yanıt döner ya da `null` ile sırayı bir sonrakine bırakır. `Limiter` içinde her işlem (`baslat`, `cagri`, `iade`, `parola`, `birKez`, `asama`, `oneri`, `istatistik`) ayrı metottur.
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
- `sonuc/`: sonuç listesi, kartlar, "neden yok", paylaşım, hayal kartı. `sonuc.js` içindeki `finish()` küçük adımların sırasıdır (profil → puanlama → aday seçimi → soru kapıları → çizim → açıklamalar); her adım adı ve açıklamasıyla ayrı fonksiyondur.
- `ai/`: yapay zekâ cevaplarının denetimi. `ag/`: Worker'la konuşma.
- `bilgi/`: okul bilgisi ve taban puan/başarı sırası.
- `arayuz/`: aydınlatma/onay, devam et, yükleme ekranı, okunabilirlik (yazı boyutu), KKTC modu, duyuru (bakım mesajı). "Uyumumu hesapla" düğmesi (`degerlendir.js`) denetimler (onay, form, baraj) → profil alma → yapay zekâ çıktısını temizleme → oturum kurma → soru sihirbazı olarak ayrı fonksiyonlara bölünmüştür.
- `yonetim/`: yönetici girişi ve paneli.
- `dil/`: Türkçe/İngilizce desteği. `sozluk-en.js` İngilizce sözlüktür ve yalnızca İngilizce seçilince ayrı dosya olarak yüklenir.

## Testler
Proje klasöründe (`package.json`'ın olduğu yer) bir kez `npm install` yaz, sonra `npm test` (Node 18 veya üstü). Testler `src/` modüllerini esbuild ile paketleyip sahte tarayıcıda çalıştırır; bu yüzden `npm install` şarttır.
- `tests/uygulama.test.js`: bölüm verisi bütünlüğü, `score()`, `girisIhtimali()`, `barajDurumu()`, eleme mantığı. (`tests/giris.js`: testlerin kullandığı iç öğeleri `src/` modüllerinden toplayan giriş dosyası.)
- `tests/worker.test.js`: hız sınırı, günlük tavan (400), jeton, hata iadesi, yönetici sınırı (1000), sayaçlar ve robot denetimi (sahte Durable Object ve sahte Cloudflare cevabıyla).
- `tests/guvenlik.test.js`: sayfanın iki güvenlik politikası kopyası (`site/_headers` ve `index.html` içindeki meta) birbiriyle aynı mı, yalnızca Turnstile için gereken izinleri mi içeriyor.
- `tests/uygulama.test.js` içindeki regresyon testleri: her bölümün kendi profili ilk 5'te çıkıyor mu, cevaplara gürültü eklenince (±1, ±2, ±3) doğru bölüm ilk 5'te kalıyor mu, T.C. öğrencisine açık her bölümün puan satırı var mı. Puanlama sayısını değiştirince bu testler neyin bozulduğunu gösterir.
- `tests/duman.test.js`: gerçek tarayıcıda uçtan uca test (sayfa açılıyor mu, rıza penceresi, sorular, sonuç, "hepsi aynı" uyarısı). **Playwright kurulu değilse bu test ATLANIR ve `npm test` yine yeşil görünür**; atlandığında ekrana büyük harflerle UYARI yazılır. Atlanamaz hâle getirmek için `DUMAN_ZORUNLU=1` ortam değişkenini ver (kurulu değilse test dosyası hata verir). Çalıştırmak için bir kez `npm install` ve `npx playwright install chromium`, sonra `npm run duman`.

### Testler neyi kanıtlar, neyi kanıtlamaz
- **Kanıtlar:** veri tutarlıdır (92 bölüm × 14 boyut, kartlar, puan tablosu), puanlama kuralları kodlandığı gibi çalışır, Worker'ın hız sınırı/jeton/sayaç mantığı doğrudur, arayüz uçtan uca açılıp sonuç verir.
- **Kanıtlamaz:** önerilerin *doğru* olduğunu. "Her bölümün kendi profili ilk 5'te çıkıyor mu" gibi testler aynı verinin kendi kendiyle tutarlılığını sınar; gerçek öğrencilerde önerinin işe yaradığını göstermez. Ağırlıklar uzman tahminidir ve gerçek öğrenci verisiyle doğrulanmamıştır (bkz. aşağıdaki "Bilinen sınırlar").
- **Kapsama (coverage):** `src/` klasörü esbuild ile paketlenip sahte tarayıcıda çalıştığı için `node --test --experimental-test-coverage` çıktısı `src/` dosyalarını göstermez; görünen yüzde test dosyalarının kendisini de sayar. **Gerçek `src/` kapsamı ölçülmemiştir**; bu yüzden bir kapsama yüzdesi söyleme.

## Biçim, lint ve kontrol
- `npm run bicim`: kodu Prettier ile düzenli biçime getirir (`src`, `tests`, `araclar`, `worker.js`). `npm run bicim-kontrol` yalnızca denetler, dosyayı değiştirmez.
- `npm run lint`: ESLint ile tanımsız ad, kullanılmayan değişken gibi hataları arar (`worker.js` dâhil).
- `npm run kontrol`: lint, biçim denetimi ve testleri sırayla çalıştırır; hepsi geçerse proje temizdir. Commit atmadan önce çalıştırmak iyi bir alışkanlıktır.
- `npm run yayinla` önce `kontrol` çalıştırır (lint + biçim + test); biri başarısız olursa **hiçbir şey yayınlanmaz**. Lint ya da biçim hatası çıkarsa `npm run bicim` ve `npm run lint` çıktısındaki satırları düzelt, sonra yeniden dene. `npm test` tek başına yalnızca testleri çalıştırır.
- Otomatik kontrol (GitHub Actions): iş akışı `dau-rehber\.github\workflows\kontrol.yml` dosyasındadır. **Deponun kökü proje klasörünün (`21`) bir üstüdür**; GitHub yalnızca deponun kökündeki `.github` klasörüne baktığı için dosya orada durur ve `working-directory: 21` ile projeyi bulur. Her gönderimde lint, biçim denetimi ve testler GitHub'da çalışır, sonuç deponun "Actions" sekmesinde görünür. İlk çalıştırma GitHub'da başarılı oldu (14.12.2026); başarısız olursa hata günlüğüne "Actions" sekmesinden bakılır. Başlıktaki rozet son çalışmanın durumunu gösterir.

## Bilinen sınırlar (dürüst liste)
- Puanlama ağırlıkları ve 92×14 bölüm değerleri uzman tahminidir; gerçek öğrenci verisiyle doğrulanmamıştır. Ağırlıkları ±%25 oynatmanın etkisi ölçülmüştür (çoğu parametrede 1. öneri %94-100 aynı kalır); bu "kararlı" olduğunu gösterir, "doğru" olduğunu değil.
- Yüzde (%) profilin bölümle örtüşmesini gösterir, kabul olasılığı değildir; 85'in üstü ekranda sıkıştırılarak gösterilir.
- Bazı bölümler 9 boyutta neredeyse aynı değerlere sahiptir (ör. Elektrik-Elektronik / Elektronik-Haberleşme); sistem bunları ayıramaz. Eğitim dili (Türkçe/İngilizce) bölüm verisinde yoktur, yalnızca uyarı kartı gösterilir.
- Öğrencinin yazısı ve cevapları yapay zekâ servisine (DeepSeek) gönderilir; ekranda onay ve uyarı vardır. Aydınlatma metninde 18 yaşından küçükler için "ebeveynin ya da velinin bilgisi dahilinde kullan" uyarısı vardır; yaş doğrulaması veya veli onayı akışı yoktur.
- Uygulama durumu `oturumDurumu` adlı tek bir paylaşılan nesnede tutulur; bu, modülleri birbirine bağlar ve test için sahte tarayıcı gerektirir.
- Robot denetimi (Turnstile) açıkken bile kararlı bir saldırgan jeton çözme servisleriyle bunu aşabilir; amaç sıradan betikleri ve toplu kötüye kullanımı zorlaştırmaktır, tam koruma değildir. Günlük toplam sınır (400) hâlâ herkes için ortaktır: denetim, o sınırın tek kişi tarafından doldurulmasını zorlaştırır ama imkânsız kılmaz.
- Worker'ın günlük sayacı Türkiye saatine (UTC+3) göre sıfırlanır; tüm sayaçlar tek bir Durable Object'ten geçer (bu ölçekte yeterlidir). Günlük toplam sınır 400'dür (`DAILY_MAX`); %80'de ve %100'de bildirim gider. Yönetici oturumu sınırsız değildir: 12 saatte en fazla 1000 değerlendirme (`OWNER_MAX_EVAL`), günlük toplam sınır yöneticiyi durdurmaz ve yönetici denemeleri istatistiğe sayılmaz.

## Robot denetimi (Cloudflare Turnstile)
Amaç: betikle (curl gibi) toplu değerlendirme başlatıp kotayı ve DeepSeek bütçesini tüketmeyi zorlaştırmak. Değerlendirmenin **ilk isteğinde** (yazısız modda `begin`, yazılı modda 1. adım) tarayıcı, Cloudflare'in kutusundan tek kullanımlık bir jeton alır; Worker bu jetonu Cloudflare'e sorar (`siteverify`). Geçerli değilse `403 captcha` döner ve **hak sayılmaz**. Sonraki adımlar zaten imzalı jetonla gider. Yönetici oturumu denetime takılmaz. Kutu çoğu kişide görünmez; şüpheli tarayıcıda `#cf-kutu` içinde tıklanacak bir kutu çıkar.
- **Varsayılan KAPALI:** `src/ag/robot.js` içindeki `SITE_ANAHTARI` boşsa sayfa hiçbir şey yüklemez; Worker'da `TURNSTILE_SECRET` tanımlı değilse denetim yapılmaz. İkisi de tanımlanınca denetim açılır.
- **Açma sırası (güvenli):** (1) Cloudflare panelinde Turnstile widget oluştur (mod: Managed; ana bilgisayar adı: `dau-rehber.pages.dev`, alt adresleri de kapsar). (2) Site anahtarını `SITE_ANAHTARI`'na yaz. (3) Siteyi ve Worker'ı yayınla (denetim henüz kapalı, öğrenciler etkilenmez). (4) `npx wrangler secret put TURNSTILE_SECRET` (test Worker'ı için `--env test` ile ayrıca). Gizli anahtar yerleşince denetim hemen açılır.
- **Geri alma:** `npx wrangler secret delete TURNSTILE_SECRET` (test için `--env test`): denetim kapanır, siteyi yeniden yayınlamak gerekmez.
- **Güvenli taraf:** gizli anahtar tanımlıyken Cloudflare'e ulaşılamazsa istek reddedilir. Gerçek bir öğrenci geçici olarak "doğrulanamadı" görebilir; sayfayı yenileyip tekrar dener.
- **Testler anahtardan bağımsızdır:** tarayıcı testleri (`tests/duman.test.js`) Cloudflare'in gerçek kutusunu yüklemez, yerine hemen jeton veren sahte bir kutu koyar. Bu yüzden `SITE_ANAHTARI` dolu olsa da `npm run kontrol` ve `npm run yayinla` çalışır. Gerçek kutuyu yalnızca tarayıcıda (`npm run deneme` ile) denersin.
- Test anahtarları (yalnızca deneme için; her şeyi geçirir): site `1x00000000000000000000AA`, gizli `1x0000000000000000000000000000000AA`. Gerçek denetim sağlamazlar, canlıda kullanma.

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
- `npm run yayinla`: önce `kontrol` çalıştırır (lint, biçim denetimi, testler), hepsi geçerse sunucuyu (Worker) ve siteyi sırayla yayınlar.
- `npm run yayinla-site`: siteyi derleyip yalnızca siteyi yayınlar. Dal adı **production** olmalıdır (projenin production dalı budur; `main` yazarsan yayın yalnızca önizleme adresinde görünür).
- `npm run yayinla-sunucu`: yalnızca Worker'ı yayınlar.
Not: komutlar `npx wrangler` kullanır; wrangler'a bir kez giriş yapmış olman yeterli (`npx wrangler login`). Yayın komutlarını yalnızca proje klasöründe çalıştır.

## Bakım mesajı
Sayfanın üstüne uyarı şeridi koymak için `src/arayuz/duyuru.js` içindeki `DUYURU.tr` (ve istersen `en`) alanına mesajı yaz, siteyi yayınla (`npm run yayinla-site`). Boş bırakınca şerit görünmez.

## Telif
© 2026 Muhammet Kerem Sabır. Tüm hakları saklıdır. İzinsiz kopyalanamaz.
