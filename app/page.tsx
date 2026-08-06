import Navbar from "./components/Navbar";
import Hero from "./components/Hero";
import Atelier from "./components/Atelier";
import Services from "./components/Services";
import WashExperience from "./components/WashExperience";
import Team from "./components/Team";
import Gallery from "./components/Gallery";
import WhyZenit from "./components/WhyZenit";
import Reservation from "./components/Reservation";
import Contact from "./components/Contact";
import Footer from "./components/Footer";

export default function Home() {
  return (
    <>
      <Navbar />
      <main id="main-content">
        <Hero />
        <Atelier />
        <Services />
        <WashExperience />
        <Team />
        <Gallery />
        <WhyZenit />
        <Reservation />
        <Contact />
      </main>
      <Footer />
    </>
  );
}
