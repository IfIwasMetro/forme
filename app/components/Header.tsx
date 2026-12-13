import Cube from "../components/Cube";

export default function Header() {
  return (
    <header className="fixed inset-x-0 top-0 z-40 flex items-center gap-3 px-8 py-6">
      <Cube size={22} />
      <span className="text-xl tracking-tight text-white">forme</span>
    </header>
  );
}