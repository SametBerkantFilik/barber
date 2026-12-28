import type { Metadata } from "next";
import Link from "next/link";
import { readSettings } from "@/lib/server/settingsDb";
import Container from "@/app/components/ui/Container";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export const metadata: Metadata = {
  title: "Randevu Formu Aydınlatma Metni | Studio Zenit",
  description: "Studio Zenit randevu formunda işlenen kişisel verilere ilişkin aydınlatma metni.",
};

export default async function KvkkPage() {
  const settings = await readSettings();
  const contact = settings.contact;
  const contactLine = [contact.email, contact.phone].filter(Boolean).join(" · ");
  return (
    <main id="main-content" className="min-h-screen bg-ink py-16 text-bone sm:py-24">
      <Container>
        <div className="mx-auto max-w-3xl">
          <Link href="/#reservation" className="text-xs font-bold uppercase tracking-[.14em] text-brass">← Randevuya dön</Link>
          <p className="eyebrow mt-10">Kişisel Veriler</p>
          <h1 className="mt-3 font-display text-4xl font-medium sm:text-5xl">Randevu Formu Aydınlatma Metni</h1>
          <p className="mt-5 text-sm leading-7 text-muted">Bu metin, Studio Zenit randevu formu üzerinden kişisel veri elde edilirken hangi verilerin hangi amaçlarla işlendiğini açıklamak için sunulur.</p>

          <div className="mt-10 space-y-8 border border-line bg-surface p-6 text-sm leading-7 text-muted sm:p-8">
            <section><h2 className="font-display text-2xl text-bone">1. Veri sorumlusu</h2><p className="mt-3">Randevu formu kapsamında kişisel verileriniz Studio Zenit işletmesi tarafından veri sorumlusu sıfatıyla işlenir.</p>{contact.address&&<p className="mt-2">İletişim adresi: {contact.address}</p>}{contactLine&&<p className="mt-1">İletişim: {contactLine}</p>}</section>
            <section><h2 className="font-display text-2xl text-bone">2. İşlenen kişisel veriler</h2><p className="mt-3">Randevu oluştururken ilettiğiniz ad-soyad, telefon numarası, e-posta adresi, seçilen hizmet/personel, randevu tarih-saat bilgisi ve isteğe bağlı olarak yazdığınız randevu notu işlenebilir.</p></section>
            <section><h2 className="font-display text-2xl text-bone">3. İşleme amaçları</h2><p className="mt-3">Veriler; randevu talebinin oluşturulması, müsaitliğin yönetilmesi, randevunun onaylanması veya iptal edilmesi, müşteriyle randevu hakkında iletişim kurulması, hizmet operasyonunun yürütülmesi, kötüye kullanımın önlenmesi ve gerektiğinde uyuşmazlıkların yönetilmesi amaçlarıyla işlenir.</p></section>
            <section><h2 className="font-display text-2xl text-bone">4. Toplama yöntemi ve hukuki sebep</h2><p className="mt-3">Kişisel veriler, internet sitesindeki randevu formunu sizin doldurmanız yoluyla elektronik ortamda elde edilir. İşleme, uygulanabildiği ölçüde bir hizmet/randevu ilişkisinin kurulması ve ifası, veri sorumlusunun hukuki yükümlülükleri ile temel hak ve özgürlüklerinize zarar vermemek kaydıyla meşru menfaat kapsamında yürütülür. Ayrı bir açık rıza gerektiren bir işlem ortaya çıkarsa bu işlem için ayrıca uygun yöntemle rıza talep edilir.</p></section>
            <section><h2 className="font-display text-2xl text-bone">5. Aktarım</h2><p className="mt-3">Veriler, randevu hizmetinin ve teknik altyapının çalışması için gerekli olduğu ölçüde yetkili hizmet sağlayıcılarla (örneğin hosting/veritabanı ve e-posta altyapısı sağlayıcıları) ve kanunen yetkili kamu kurumlarıyla, ilgili mevzuattaki şartlar çerçevesinde paylaşılabilir.</p></section>
            <section><h2 className="font-display text-2xl text-bone">6. Saklama ve silme</h2><p className="mt-3">Randevu kayıtları, işleme amaçlarının ve uygulanabilir hukuki yükümlülüklerin gerektirdiği süre boyunca tutulur; süre sonunda silinir, yok edilir veya anonim hale getirilir. Studio Zenit teknik altyapısında bu süre kontrollü bir veri saklama politikasıyla uygulanır.</p></section>
            <section><h2 className="font-display text-2xl text-bone">7. Haklarınız</h2><p className="mt-3">6698 sayılı Kişisel Verilerin Korunması Kanunu’nun 11. maddesi kapsamındaki haklarınıza ilişkin taleplerinizi Studio Zenit’e iletebilirsiniz. Talebin değerlendirilebilmesi için kimliğinizi ve talebinizi doğrulamaya yetecek bilgilerin sağlanması istenebilir.</p></section>
          </div>
          <p className="mt-6 text-xs leading-5 text-faint">Son güncelleme: 7 Ağustos 2026. İşletmenin resmi unvanı veya iletişim bilgileri değiştiğinde bu metin de güncellenmelidir.</p>
        </div>
      </Container>
    </main>
  );
}
