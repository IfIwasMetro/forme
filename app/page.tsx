import Intro from "./components/Intro";
import Header from "./components/Header";
import Hero from "./components/Hero";

export default function Home() {
  return (
    <>
      <Intro />
      <Header />
      <main>
        <Hero />
        <section className="flex min-h-svh items-center justify-center bg-white text-black">
          <p className="text-4xl tracking-tight">Next section goes here</p>
        </section>
      </main>
    </>
  );
}