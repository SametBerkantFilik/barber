# Studio Zenit — Release Audit Sonucu (7 Ağustos 2026)

Bu dosya, ikinci bağımsız proje incelemesindeki maddeler ile son hardening paketini eşleştirir.

## Kod tarafında kapatılanlar

1. Aynı gün geçmiş saate randevu: backend + availability kapalı.
2. Fake booking: min lead, 90 gün varsayılan ufuk, normalize telefon/e-posta aktif limit, rate-limit, opsiyonel/production-required Turnstile.
3. Proxy IP spoofing: `CLIENT_IP_SOURCE` açık güven modeli; header'lar varsayılan olarak güvenilmez.
4. Admin session: random + imzalı + expiry + MySQL server-side session + logout revoke.
5. Hizmet-personel çakışması ve süre interval motoru: korunuyor.
6. Süre değişikliği snapshot davranışı: korunuyor ve admin UI açıklaması eklendi.
7. Kapatma/concurrency: MySQL lock + backend conflict koruması korunuyor.
8. Personeli olmayan hizmet: müşteri booking listesinde gizleniyor, admin uyarıyor; sahte yetkinlik atanmaz.
9. Personel fotoğraf yolu: yalnız güvenli local public path.
10. KVKK: `/kvkk` aydınlatma sayfası + form/footer linki + retention anonimleştirme aracı.
11. Legacy müşteri JSON: final deploy patch'inde yok; güvenli doğrulayıp silen `data:cleanup` aracı var.
12. README: MySQL/release mimarisine güncel.
13. Nodemailer: exact `9.0.3` + package-lock doğrulayan `deps:check`.
14. Tracking route: no-store/noindex/no-referrer.
15. CSP/HSTS ve temel security headers.
16. State-changing API Origin/Sec-Fetch koruması; forwarded host yalnız güvenilen proxy modunda kullanılır.
17. Public JSON body limitleri.
18. Availability rate limit.
19. Admin randevu geçmişi: varsayılan son 12 ay + gelecek, eski geçmiş isteğe bağlı.
20. Kritik randevu zaman mantığı için otomatik testler.
21. Strict production preflight: DB bütünlüğü + env + Turnstile + retention + legacy data + dependency lock denetimi.

## Kodun tek başına dolduramayacağı canlı yayın girdileri

- `ADMIN_PASSWORD`: gerçek güçlü production parolası kullanıcı/hosting tarafından tanımlanmalı.
- `ADMIN_SESSION_SECRET`: en az 32 karakter rastgele production secret tanımlanmalı.
- Turnstile site/secret key: domain belli olunca Cloudflare'dan alınmalı ve `TURNSTILE_REQUIRED=true` yapılmalı.
- Production DB: `root`/boş parola yerine uygulamaya özel kullanıcı ve güçlü parola.
- KVKK: işletmenin gerçek resmi unvanı ve iletişim bilgileriyle metin son kez doğrulanmalı.
- `RESERVATION_RETENTION_DAYS`: işletmenin gerçek hukuki/operasyonel saklama politikasına göre belirlenmeli.
- SMTP/domain: hosting alındığında gerçek bilgiler girilmeli.

`npm run preflight:strict` bu maddelerin önemli bölümünü canlıya çıkmadan önce release gate olarak denetler.
