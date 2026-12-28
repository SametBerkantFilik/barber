# Studio Zenit

Studio Zenit için Next.js 16 web sitesi, MySQL/MariaDB tabanlı online randevu sistemi ve işletme yönetim paneli.

## Teknoloji

- Next.js 16 App Router
- React 19
- TypeScript
- Tailwind CSS 4
- Framer Motion
- MySQL / MariaDB (`mysql2`)
- SMTP / Nodemailer

## Yerel çalışma

Node.js 20.9 veya daha yeni bir sürüm kullanın. XAMPP kullanılıyorsa MySQL servisini başlatın.

İlk kurulum / bağımlılık değişikliği sonrası:

```bash
npm install
npm run db:setup
npm run db:check
npm run check
npm run build
npm start
```

`package-lock.json` güncel olduktan sonraki temiz kurulumlarda `npm ci` kullanılabilir.

## Yapılandırma

`.env.example` içindeki alanları `.env.local` veya hosting environment değişkenleri olarak tanımlayın.

Önemli alanlar:

- `ADMIN_PASSWORD`: `/admin` paneli için güçlü ve benzersiz parola.
- `ADMIN_SESSION_SECRET`: admin oturum imzasını paroladan ayıran ayrı secret (canlıda önerilir).
- `NEXT_PUBLIC_SITE_URL`: gerçek HTTPS yayın adresi.
- `DB_*` veya `DATABASE_URL`: MySQL/MariaDB bağlantısı.
- `SMTP_*`: işletme ve müşteri randevu e-postaları.

`.env.local` ve gerçek credential'lar repoya/ZIP'e eklenmemelidir.

## Veritabanı

Production veri kaynağı MySQL/MariaDB'dir. Temel ilişkiler:

- `services`
- `staff`
- `staff_services`
- `business_working_hours`
- `staff_working_hours`
- `schedule_closures`
- `schedule_closure_slots`
- `reservations`
- `site_contact`

`npm run db:setup` şemayı idempotent şekilde hazırlar ve eski JSON migration daha önce uygulanmadıysa bir kez içe aktarır. `data/*.json` bundan sonra yalnızca eski migration/yedek kaynağıdır; çalışan uygulama bu dosyalara veri yazmaz.

## Yönetim paneli

`/admin` üzerinden:

- Yeni online randevular onaylı kaydedilir ve panelde **Yeni** etiketiyle görünür. Görüldü işlemi seçili kayıtlara uygulanır.
- Randevular tarih, personel ve durum bazında filtrelenebilir. Eski onay bekleyen kayıtlar panelden onaylanabilir.
- İptal işlemi saati boşa çıkarır ve randevu geçmişini korur. Yeniden açma işlemi kaydın başlangıç ve bitiş saatini kontrol eder.
- Hizmet adı, fiyatı, açıklaması, süresi, ikon/paket içeriği, sırası, aktif/pasif ve randevuya açıklığı yönetilir.
- Hizmetler geçmiş kayıtları bozmadan arşivlenebilir ve geri yüklenebilir.
- Personel profili, aktiflik, verdiği hizmetler ve haftalık özel çalışma saatleri yönetilir.
- Telefon, WhatsApp, adres, harita, e-posta ve Instagram merkezi olarak yönetilir.
- Salon ve personel bazında tek saat, çoklu saat, saat aralığı veya tüm gün kapatma yapılabilir.
- Dahili admin notu ile müşteriye gösterilecek mesaj ayrı tutulur.
- İşletme ve müşteri e-posta bildirimleri ayrı ayrı açılıp kapatılır.

İleri tarihli randevuyu yetim bırakacak personel pasifleştirme, hizmet yetkisi kaldırma veya çalışma saati değişiklikleri backend tarafından reddedilir.

## Randevu motoru

Müsaitlik hizmet başlangıç saatine değil gerçek zaman aralığına göre hesaplanır. Örneğin 55 dakikalık randevu `13:00–13:55` aralığını bloke eder; aynı personel bu aralıkla kesişen başka bir hizmet alamaz.

Backend son kayıt anında tekrar kontrol eder:

- hizmet aktif/randevuya açık mı,
- personel aktif ve o hizmete atanmış mı,
- tarih/saat geçmiş mi,
- hizmet çalışma saatine sığıyor mu,
- salon/personel kapatmasıyla çakışıyor mu,
- aynı personelin aktif randevusuyla zaman aralığı kesişiyor mu.

Rezervasyon, takvim kapatma ve operasyon ayarları MySQL named lock + transaction düzeniyle yarış durumlarına karşı korunur.
Müsaitlik kontrollerinden geçen yeni online randevu aynı işlem içinde `confirmed` durumunda kaydedilir. Özellik mevcut veritabanı şemasıyla çalışır.

## Müşteri takip ve e-posta

- Randevu formu müşteri e-postasını alır.
- Her yeni randevuda 256-bit rastgele takip tokenı üretilir; DB'de yalnız SHA-256 özeti tutulur.
- `/randevum/<token>` sayfası pending / confirmed / cancelled durumunu gösterir ve yaklaşık 30 saniyede bir yenilenir.
- Takip sayfaları cache ve arama motoru indekslemesine kapalıdır.
- İlgili bildirim ayarları ve SMTP etkinse müşteri ilk e-postasında onayı ve özel takip bağlantısını alır. İşletmeye yeni onaylı randevu e-postası gönderilir. Panelden yapılan iptal ve onay değişiklikleri müşteriye ayrıca bildirilir.
- E-posta gönderim hatası randevu kaydını geri almaz.

## Güvenlik

- Admin cookie `HttpOnly`, production'da `Secure`, `SameSite=Strict` ve süreli imzalı oturum tokenı kullanır.
- State-changing API isteklerinde browser cross-site istekleri reddedilir.
- Admin login, müsaitlik ve rezervasyon endpointlerinde rate limit vardır.
- Public POST gövdelerinde boyut sınırı ve server-side input doğrulaması uygulanır.
- Güvenlik header'ları (CSP, HSTS production'da, frame/content/referrer/permissions) tanımlıdır.
- Admin ve müşteri takip sayfaları `noindex/no-store` olarak yayınlanır.
- SQL sorguları parametreli çalışır; DB credential'ları environment'ta tutulur.

Rate limit process içidir. Çoklu Node instance veya saldırı trafiği beklenen canlı kurulumda reverse proxy/WAF/CDN seviyesinde ek limit ve bot koruması kullanılmalıdır.

## Production preflight

Canlıya çıkmadan önce MySQL çalışırken:

```bash
npm run db:check
npm run check
npm run build
npm run preflight
npm audit --omit=dev
```

`preflight` aktif randevu çakışmalarını, süre tutarsızlıklarını, personel-hizmet ilişkilerini, çalışma saati/kapatma çakışmalarını ve kritik environment ayarlarını kontrol eder.

## Hosting gereksinimleri

- Node.js uygulaması çalıştırabilen hosting/VPS.
- Güncel ve desteklenen MySQL/MariaDB.
- Uygulamaya özel, yalnız gerekli DB yetkilerine sahip kullanıcı (`root` kullanmayın).
- HTTPS ve reverse proxy (Nginx/Apache/Plesk Node proxy gibi).
- SMTP hesabı/servisi (e-posta bildirimleri kullanılacaksa).
- Otomatik günlük veritabanı yedeği ve geri yükleme prosedürü.
- Production'da origin Node portunu mümkünse doğrudan internete açmayın; reverse proxy üzerinden yayınlayın.

XAMPP'taki yerel MariaDB yalnız geliştirme ortamıdır; canlı hostingte sağlayıcının güncel desteklenen DB sürümünü kullanın.

## Randevu kötüye kullanım koruması

Randevu politikası Admin → Çalışma Takvimi → **Randevu kuralları** alanından yönetilir:

- minimum önceden alma süresi (varsayılan 30 dk),
- maksimum ileri randevu ufku (varsayılan 90 gün),
- aynı normalize telefon/e-posta için aktif randevu limiti (varsayılan 5).

Personeli olmayan hizmetler müşteri randevu seçiminde gösterilmez; panel Hizmetler sekmesinde eksik gerçek personel eşleşmeleri uyarı olarak gösterilir. Yetkinlik uydurulmaz.

Cloudflare Turnstile isteğe bağlı olarak hazırdır. `NEXT_PUBLIC_TURNSTILE_SITE_KEY` + `TURNSTILE_SECRET_KEY` tanımlanır ve canlıda `TURNSTILE_REQUIRED=true` yapılır. Turnstile kullanılmadığında rate limit + kişi başı aktif randevu limiti çalışmaya devam eder.

`CLIENT_IP_SOURCE` açıkça tanımlanmalıdır:

- `none`: proxy header'larına güvenmez; yerel varsayılan.
- `cloudflare`: yalnız `cf-connecting-ip` kullanır.
- `proxy`: yalnız reverse proxy `x-real-ip`/`x-forwarded-for` başlıklarını dış istemci değerlerinin üzerine güvenilir şekilde yazıyorsa kullanılır.

## KVKK ve veri saklama

`/kvkk` randevu formu aydınlatma sayfasıdır ve randevu formu/footer üzerinden erişilir. Canlıya çıkmadan önce işletmenin gerçek resmi unvanı/iletişim bilgileri ve kullanılacak hosting/e-posta sağlayıcılarıyla metin hukuki/operasyonel açıdan son kez doğrulanmalıdır.

Eski JSON migration dosyalarını MySQL'e geçtiğinden emin olduktan sonra önce kontrol edin:

```bash
npm run data:cleanup
```

MySQL yedeği alındıktan ve ön izleme temiz çıktıktan sonra:

```bash
npm run data:cleanup:apply
```

Randevu kişisel verilerini belirli bir süreden sonra anonimleştirmek için `RESERVATION_RETENTION_DAYS` işletmenin gerçek saklama politikasına göre ayarlanır. Ardından önce ön izleme:

```bash
npm run privacy:cleanup
```

ve onay sonrası:

```bash
npm run privacy:cleanup:apply
```

Anonimleştirme randevunun operasyonel tarih/hizmet/personel/status kaydını korur; ad, telefon, e-posta, not ve takip tokenını kaldırır.

## Otomatik testler ve dependency doğrulaması

Kritik süre/çakışma davranışları için Node testleri vardır:

```bash
npm test
```

Nodemailer canlı release için exact `9.0.3` olarak sabitlenmiştir. `npm install` sonrası lock dosyası da aynı sürümü göstermelidir:

```bash
npm run deps:check
```

Canlı yayın kapısı için:

```bash
npm run db:check
npm run check
npm test
npm run deps:check
npm run build
npm run preflight:strict
npm audit --omit=dev
```

`preflight:strict`, normal `preflight` uyarılarından bazılarını canlı yayın engeline çevirir (zayıf admin parolası, eksik Turnstile/retention/KVKK iletişim verileri/legacy müşteri JSON'u gibi).

Admin randevu listesi son 12 ayı, ileri tarihli randevuları ve görülmemiş kayıtları getirir. **Geçmiş** veya **Tüm tarihler** görünümünde **Tüm geçmişi yükle** seçeneği eski kayıtları ekler.
