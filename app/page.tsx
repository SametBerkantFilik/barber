import Navbar from "./components/Navbar";
import Hero from "./components/Hero";
import Atelier from "./components/Atelier";
import Services from "./components/Services";
import CareSpaces from "./components/CareSpaces";
import Team from "./components/Team";
import Gallery from "./components/Gallery";
import WhyZenit from "./components/WhyZenit";
import Reservation from "./components/Reservation";
import Contact from "./components/Contact";
import Footer from "./components/Footer";
import WhatsAppDock from "./components/WhatsAppDock";
import { readSettings } from "@/lib/server/settingsDb";

export const dynamic = "force-dynamic";

export default async function Home() {
  const settings = await readSettings();
  return (
    <>
      <Navbar />
      <main id="main-content">
        <Hero />
        <Atelier />
        <Services services={settings.services} contact={settings.contact} />
        <CareSpaces />
        <Team barbers={settings.barbers} />
        <Gallery />
        <WhyZenit />
        <Reservation services={settings.services} barbers={settings.barbers} bookingPolicy={settings.bookingPolicy} turnstileSiteKey={process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || ""} />
        <Contact contact={settings.contact} workingHours={settings.workingHours} />
      </main>
      <Footer contact={settings.contact} />
      <WhatsAppDock contact={settings.contact} />
    </>
  );
}
