import Intro from "./components/Intro";
import Header from "./components/Header";
import Hero from "./components/Hero";
import FeaturedWork from "./components/FeaturedWork";
import About from "./components/About";
import Marquee from "./components/Marquee";
import Footer from "./components/Footer";

export default function Home() {
  return (
    <>
      <Intro />
      <Header />
      <main>
        <Hero />
        <FeaturedWork />
        <About />
        <Marquee />
      </main>
      <Footer />
    </>
  );
}