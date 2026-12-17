# Bölüm Rehberi (dau-rehber)

[![Kontrol](https://github.com/keremsabir/dau-rehber/actions/workflows/kontrol.yml/badge.svg)](https://github.com/keremsabir/dau-rehber/actions/workflows/kontrol.yml)

Lise öğrencilerine ilgi ve yeteneklerine göre üniversite bölümü öneren tek sayfalık araç.

## Yapı
- `worker.js`: Cloudflare Worker. DeepSeek vekil sunucusu ve **puanlama sunucusu**; IP başına hak sınırı, günlük tavan, imzalı jeton, yönetici istatistikleri. Sayaçlar `Limiter` Durable Object sınıfında. Bir istek `handle()` içinde sırayla küçük aşamalardan geçer (istek okuma → bağlam → yönetici girişi/oturumu → **puanlama** → istatistik → öneri/aşama sayacı → yazısız başlangıç → yapay zekâ adımı); her aşama kendi işini yapıp ya yanıt döner ya da `null` ile sırayı bir sonrakine bırakır. `Limiter` içinde her işlem (`baslat`, `cagri`, `iade`, `parola`, `birKez`, `asama`, `oneri`, `istatistik`, `puan`) ayrı metottur.
- `sunucu/`: **gizli puanlama kodu ve verisi** (yalnızca Worker'a girer, siteye hiç gitmez; `src/` bu klasörden hiçbir şey içe aktarmaz). Bölümlerin 14 boyutlu profilleri, puan ağırlıkları, "olmazsa olmaz" şartları ve bütün puanlama kararları burada durur. Ayrıntı için aşağıdaki "Puanlama sunucuda" bölümü.
- `wrangler.toml`: Worker ayarı (Durable Object tanımı, izleme, izinli adres).
- `src/`: sitenin **asıl kaynak kodu**, konulara göre modüllere bölünmüştür (aşağıda "Kaynak kod düzeni"). Düzenlemeyi burada yaparsın.
- `site/index.html`, `site/404.html`, `site/_headers`: sayfa iskeleti ve stiller, hata sayfası, Cloudflare Pages güvenlik başlıkları (CSP: yalnızca kendi dosyalarına izin verir).
- `site/uygulama.js`, `site/sozluk-en.js`, `site/parca-*.js`: **derleme çıktısı** (`npm run derle` üretir). Elle düzenlenmez, git'e girmez; her `deneme` ve `yayinla-site` komutu önce bunları yeniden üretir.
- `araclar/derle.js`: `src/` klasörünü esbuild ile `site/` içine paketler. `araclar/veri.js`: CSV'den yerleştirme verisi üretir.

## Kaynak kod düzeni (`src/`)
- `ana.js`: tüm modülleri doğru sırayla yükler (derlemenin giriş noktası).
- `temel/`: ortak veri ve yardımcılar (bölüm listesi `PROGRAMLAR` (yalnızca ad, düzey, işaret ve kimlik; **profil sayıları yok**), boyutlar, `htmlKacis`, oturum durumu `oturumDurumu`, yerel depo).
- `veri/`: yerleştirme/indirim verisi (`veri.js`, CSV'den üretilir) ve bölüm kartları (`kartlar.js`).
- `analiz/`: "Dikkat" uyarısının çizimi (`warn`). Puan hesabı artık burada değil, sunucuda.
- `sorular/`: soru sihirbazı, eleme soruları, çekirdek/yetenek/bağlam/senaryo soruları. Burada yalnızca **soru ve seçenek metinleri** ve ekran çizimi vardır; hangi cevabın hangi boyutu ne kadar etkilediği (ağırlıklar) `sunucu/veri.js`'tedir.
- `sonuc/`: sonuç listesi, kartlar, "neden yok", paylaşım, hayal kartı. `sonuc.js` içindeki `finish()` küçük adımların sırasıdır (cevapları topla → yapay zekâ profili → **puanlama sunucusuna tek istek** → soru kapıları → çizim → açıklamalar); sayıları sunucu verir, tarayıcı yalnızca çizer.
- `ai/`: yapay zekâ cevaplarının denetimi. `ag/`: Worker'la konuşma (`api.js` yapay zekâ, `puan.js` puanlama istekleri).
- `bilgi/`: okul bilgisi ve taban puan/başarı sırası.
- `arayuz/`: aydınlatma/onay, devam et, yükleme ekranı, okunabilirlik (yazı boyutu), KKTC modu, duyuru (bakım mesajı). "Uyumumu hesapla" düğmesi (`degerlendir.js`) denetimler (onay, form, baraj) → profil alma → yapay zekâ çıktısını temizleme → oturum kurma → soru sihirbazı olarak ayrı fonksiyonlara bölünmüştür.
- `yonetim/`: yönetici girişi ve paneli.
- `dil/`: Türkçe/İngilizce desteği. `sozluk-en.js` İngilizce sözlüktür ve yalnızca İngilizce seçilince ayrı dosya olarak yüklenir.

## Puanlama sunucuda (gizli veri)
Amaç: bölümlerin profil sayıları ve puan ağırlıkları siteyle birlikte herkesin tarayıcısına inmesin. Öğrenciye görünen sonuç ve soru sırası değişmedi (200 öğrencilik "altın kayıt" testi, bkz. aşağıda).
- **Akış:** tarayıcı cevapları (ham seçim numaraları) ve yapay zekâ profilini tek bir istekte Worker'a yollar (`POST` aynı adres, gövdede `puan: 1`, `islem: sonuc|neden|karsilastir|bolum|adim`). Worker `sunucu/` kodunu çalıştırıp hazır sonucu döner: bölümlerin yüzdeleri, bantları, gösterilecek bölümler, ek sorulacak sorular (çekirdek/ince/senaryo/Evet-Hayır), "neden çıkmadı" nedenleri, karşılaştırma satırları, sihirbaz adım kararları. **Hiçbir yanıtta bütün bölümlerin profili gitmez**; yalnızca gösterilen bir bölümün "bölüm: N" etiketleri ve iki bölüm karşılaştırılırken en çok ayrışan 8 boyutun değerleri gider.
- **Durumsuz (izinli kayıt hariç):** sunucu öğrencinin cevaplarını saklamaz ve günlüğe yazmaz; tek istisna aşağıdaki "İzinli kayıt" bölümüdür ve yalnızca öğrenci ayrı kutuyu işaretlerse çalışır. Her istek öğrencinin bütün girdisini taşır; kapı sayaçlarını tarayıcı tutar ve her yanıttan sonra yeniden gönderir.
- **Kodlar:** `sunucu/veri.js` (gizli veri: ağırlıklar, profiller, şartlar), `sunucu/puanlama.js` (saf puan fonksiyonları), `sunucu/motor.js` (profil → puan → aday seçimi → kapılar → kart verisi), `sunucu/islemler.js` (işlem dağıtıcısı), `sunucu/dogrula.js` (her alanın tür/uzunluk/aralık denetimi; geçersiz istek `400`), `sunucu/adim.js` (sihirbaz adım kararı). Hepsi saf fonksiyondur: ekran (DOM) ve oturum durumu yok.
- **Güvenlik katmanları:** Origin ve boyut denetimi (80 KB), imzalı IP'ye bağlı jeton (her yanıtla yenilenir, 2 saat), ayrı hız sınırı: IP başına 12 saatte **300** puanlama isteği (yönetici 3000). Bu sınır yapay zekâ hakkından (12 saatte 3 değerlendirme) **ayrıdır**; puanlama istekleri yapay zekâ hakkını harcamaz ve tersi de geçerlidir. Bir değerlendirme sırasında yaklaşık 30-60 puanlama isteği çıkar (sihirbaz adımları dahil).
- **Sunucuya ulaşılamazsa:** tarayıcıda yedek puanlama **yoktur** (veri orada olmadığı için olamaz). Cevaplar silinmez, ekranda hata ve "Tekrar dene" düğmesi çıkar; sunucu dönünce aynı cevaplarla devam edilir. Sihirbazdaki adım kararı alınamazsa hiçbir seçenek gizlenmez ve soru atlanmaz.
- **Soru ya da ağırlık değiştirmek:** soru/seçenek **metni** `src/sorular/` altındaki dosyalardadır; o seçeneğin **ağırlığı** `sunucu/veri.js`'te aynı sıradaki satırdadır (örn. `IKILI_AGIRLIK[i]`). Soru ya da seçenek ekler/çıkarırsan ikisini birlikte değiştir; `tests/sunucu-veri.test.js` sayıların uyuşmadığını yakalar. Sunucu verisini değiştirdiysen Worker'ı da yayınlaman gerekir (`npm run yayinla-sunucu`); yalnızca site yeterli değildir.
- **Yayın sırası ve geri alma:** önce Worker (`yayinla-sunucu`), sonra site (`yayinla-site`); `npm run yayinla` bu sırayı uygular. Eski Worker + yeni site **çalışmaz** (yeni site puanlamayı Worker'dan ister); yeni Worker + eski site çalışır (eski aşamalara dokunulmadı), bu yüzden açık kalmış eski sekmeler bozulmaz. Geri alma: siteyi önceki sürüme döndür (Cloudflare Pages > Deployments > önceki dağıtımı "Rollback") ya da `git revert` + yeniden yayın; Worker'ı geri almak gerekmez (eski site yeni Worker'la da çalışır).
- **Tam deneme:** `npm run deneme-tam` test Worker'ını (`dau-rehber-api-test`) ve test sitesini (`test.dau-rehber.pages.dev`) birlikte yayınlar. `npm run deneme` yalnızca siteyi yayınlar ve **gerçek** Worker'ı kullanır; Worker henüz yayınlanmadıysa puanlama çalışmaz, yeni sürümü denemek için `deneme-tam` kullan.

## İzinli kayıt (doğruluk testi için)
Önerilerin doğruluğunu ölçmek için, **yalnızca aydınlatma penceresindeki ayrı ve işaretsiz kutuyu işaretleyen** öğrencinin seçtiği cevaplar, çıkan profil (14 değer) ve önerilen bölümler (puanlarıyla) **365 gün** saklanır. Serbest yazı (`txtAll`), ad, IP ve jeton kayda girmez. Öğrenci sonuç ekranında Uydu/Kısmen/Uymadı derse bu seçim aynı kayda eklenir.
- **Akış:** tarayıcı sonuç isteğine `kayit: true` ekler (kutu işaretli ve bu aydınlatma sürümünde onaylıysa; yoksa alan hiç gönderilmez). Worker sonucu hesaplar, `sunucu/kayit.js` ile kaydı hazırlar (girdi yeniden doğrulanır, yazı atılır) ve **ayrı** bir Durable Object örneğine (`"kayit"`) yazar; sayaçlarla karışmaz. Yanıtla gelen `kid` (kayıt numarası), geri bildirim düğmesiyle birlikte geri gönderilir.
- **Sınırlar:** bir IP günde en çok 20 kayıt (`KAYIT_IP_GUNLUK`), herkes için günde 150 (`KAYIT_GUNLUK`), saklama süresi `KAYIT_SN` (365 gün). Hepsi `worker.js` başındadır. Aynı girdi aynı gün ikinci kez kaydedilmez. Kayıt yazılamazsa öğrencinin sonucu yine döner.
- **Süre değiştirmek:** `KAYIT_SN` (worker.js) ve aydınlatma metnindeki "365 gün" (`site/index.html`, `src/dil/sozluk-en.js`) birlikte değişir; metin değişince `KV_SURUM` (`src/arayuz/onay.js`) bir artırılır, herkes yeni metni görür. Süresi dolanlar günlük alarmla silinir.
- **Yönetici:** panelde "Kayıtlı değerlendirmeler": bölüm bazında 1. sırada çıkma sayısı ve Uydu/Kısmen/Uymadı, son 20 kayıt, JSON indirme ve "Tüm kayıtları sil" (iki adımlı). Kayıtları yalnızca yönetici oturumu okuyabilir.
- **Doğruluğu nasıl yorumlarsın:** bir bölümün "1. sırada" sayısı küçükse (örneğin 3'ten az) oranına güvenme. Geri bildirim isteğe bağlıdır; vermeyenler sayılmaz, bu yüzden oran tüm öğrencileri temsil etmeyebilir.
- **Gizlilik notu:** kayıtlar kişiye bağlanamadığı için tek tek silinemez; süre dolunca silinir. Metni yayına almadan önce bir hukuk danışmanına gösterman önerilir (özellikle 18 yaş altı için).
- Testler: `tests/kayit.test.js` (Worker), `tests/kayit-istemci.test.js` (tarayıcı + metin), `tests/duman.test.js` (kutu, istek bayrağı, yönetici paneli).

## Testler
Proje klasöründe (`package.json`'ın olduğu yer) bir kez `npm install` yaz, sonra `npm test` (Node 18 veya üstü). Testler `src/` modüllerini esbuild ile paketleyip sahte tarayıcıda çalıştırır; bu yüzden `npm install` şarttır.
- `tests/uygulama.test.js`: bölüm verisi bütünlüğü, `score()`, `girisIhtimali()`, `barajDurumu()`, eleme mantığı. (`tests/giris.js`: testlerin kullandığı iç öğeleri toplayan giriş dosyası. Puanlama artık `sunucu/` içinde olduğu için burada tarayıcıdaki soru metinleri ile sunucudaki ağırlıklar eski tablo biçiminde **birleşik görünüm** olarak bir araya getirilir; testlerin iddiaları değişmedi.)
- `tests/puan.test.js`: Worker'ın puanlama aşaması: geçerli istek, jetonsuz/sahte/başka IP'li/süresi geçmiş jeton reddi, bozuk istekler (`400`), hız sınırı (`429 puan_limit`), yapay zekâ hakkıyla bağımsızlık, sunucu hatası (`500`), cevapların saklanmadığı ve günlüğe yazılmadığı.
- `tests/sunucu-veri.test.js`: tarayıcıdaki soru metinleri ile sunucudaki ağırlık tablolarının aynı boyutta olduğunu denetler.
- `tests/sizinti.test.js`: `npm run derle` çıktısında (küçültülmüş ve okunur) bölüm profillerinin, `ZORUNLU_BOYUTLAR`/`SKREQ` ve ağırlık tablolarının **bulunmadığını** denetler; testin çalıştığı, kasten sızdıran bir paketle kanıtlanır.
- `tests/altin.test.js` ve `tests/altin/`: **altın kayıt**. 200 öğrenci profilinin eski (tarayıcıda puanlayan) sistemdeki sonucu kaydedildi (`kayit.json`); aynı profiller gerçek tarayıcıda yeni sistemle çalıştırılıp sonuç sayfası, ek sorular, sıra, karşılaştırma ve "neden çıkmadı" çıktılarının **birebir aynı** olduğu denetlenir. Tamamı: `npm run altin` (yaklaşık 80 sn). Puanlamayı bilerek değiştirirsen fark çıkar; sonucun doğru olduğuna karar verdiysen `npm run altin-yaz` ile kaydı yenile.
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
- Puanlama artık sunucuya bağımlıdır: Worker'a ya da internete ulaşılamazsa sonuç hesaplanamaz (yedek yok, bkz. "Puanlama sunucuda"). Sunucu koduna kararlı bir saldırgan çok sayıda "karşılaştır/bölüm" isteğiyle bölüm profillerini parça parça çıkarmayı deneyebilir; hız sınırı (12 saatte 300 istek/IP) bunu yavaşlatır ama imkânsız kılmaz. İstek başına işlem süresi çok küçüktür (yaklaşık 1-3 ms sıcak, ilk istekte ~10 ms); Cloudflare **Ücretsiz plan**ın 10 ms işlemci sınırı soğuk ilk istekte aşılabilir (hata kodu 1102). `deneme-tam` ile test Worker'ında `npx wrangler tail` izleyerek görülür; sorun olursa ücretli plana geçmek çözer.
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

## Geliştirme ve yapay zekâ desteği
Bu proje yapay zekâ desteğiyle geliştirilmiştir; bunun açıkça belirtilmesi gerekir.

- **Geliştirme sırasında:** Kodun büyük bölümü, testler ve bu belge **Claude (Anthropic)** ile birlikte yazıldı: kod yazımı ve düzenleme, test yazımı, kod incelemesi ve belgelendirme.
- **Proje sahibinin rolü:** Muhammet Kerem Sabır projenin sahibi ve sorumlusudur. Ne yapılacağına (gereksinimler, kapsam, davranış değişiklikleri) karar verir, her önemli değişikliği onaylar, testleri kendi ortamında çalıştırır ve siteyi kendisi yayınlar. Gizli anahtarları yalnızca kendisi girer; yapay zekâ yayınlama komutlarını çalıştırmaz.
- **Uygulama çalışırken:** Öğrencinin yazdığı metni değerlendirmek için **DeepSeek** kullanılır (yurt dışında bir yapay zekâ hizmeti; ayrıntı yukarıdaki "Bilinen sınırlar" ve sitedeki aydınlatma metninde). Bölüm önerilerini hesaplayan puanlama yapay zekâ değil, sunucudaki kurallı koddur.
- **Doğrulama:** Yapay zekânın yazdığı kod otomatik testlerle (`npm run kontrol`) ve elle denemeyle denetlenir; ayrıntı "Testler" bölümündedir. Yapay zekâ çıktısı doğruluk garantisi sayılmaz: yazılan her şey testle ve gözle denetlenmelidir.
- **Sorumluluk:** Projenin içeriğinden ve kararlarından proje sahibi sorumludur.

## Telif
© 2026 Muhammet Kerem Sabır. Tüm hakları saklıdır. İzinsiz kopyalanamaz.

Kullanım koşulları için [LICENSE](LICENSE) dosyasına bak.
