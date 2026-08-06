# Studio Zenit

Studio Zenit için hazırlanmış Next.js 16 web sitesi, online randevu akışı ve personel paneli.

## Teknoloji

- Next.js 16 App Router
- React 19
- TypeScript
- Tailwind CSS 4
- Framer Motion
- Dosya tabanlı randevu kaydı

## Yerel çalışma

Node.js 20.9 veya daha yeni bir sürüm kullanın.

```bash
npm ci
npm run dev
```

Kalite kontrolleri:

```bash
npm run check
npm run build
```

## Yapılandırma

`.env.example` dosyasını `.env.local` olarak kopyalayın ve aşağıdaki değerleri gerçek bilgilerle doldurun:

- `ADMIN_PASSWORD`: `/admin` personel paneli için güçlü şifre.
- `NEXT_PUBLIC_SITE_URL`: canonical URL, Open Graph ve sitemap için tam yayın adresi.

Telefon, WhatsApp, adres, e-posta, harita bağlantısı, Instagram ve çalışma saatleri `lib/site.ts` içinden yönetilir. Boş bırakılan bilgiler sitede gösterilmez.

Hizmet fiyatları ve süreleri `lib/data.ts` içindedir. Yayın öncesinde işletmeyle doğrulanmalıdır.

## Randevu verisi

Randevular `data/reservations.json` dosyasında tutulur. Bu nedenle uygulama:

- statik HTML olarak yayınlanamaz;
- kalıcı ve yazılabilir disk sunan, uzun süre çalışan tek bir Node.js süreci gerektirir;
- sunucusuz veya geçici dosya sistemli bir platformda kullanılacaksa veritabanına geçirilmelidir.

Canlı sunucuda `data` klasörünü düzenli yedekleyin ve uygulama kullanıcısına yazma izni verin.

## Üretim

```bash
npm ci
npm run check
npm run build
npm start
```

Sunucuda `ADMIN_PASSWORD` ortam değişkeninin tanımlı olması zorunludur. Üretim ortamında varsayılan admin şifresi yoktur.
