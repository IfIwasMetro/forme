import Intro from "./components/Intro";
import Hero from "./components/Hero";
import FeaturedWork from "./components/FeaturedWork";
import About from "./components/About";
import Marquee from "./components/Marquee";

export default function Home() {
  return (
    <>
      <Intro />
      <main>
        <Hero />
        <FeaturedWork />
        <About />
        <Marquee />
      </main>
    </>
  );
}