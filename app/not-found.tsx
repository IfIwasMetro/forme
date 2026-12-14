import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex min-h-svh flex-col justify-end bg-white px-6 pb-16 pt-32 text-black md:px-10">
      <p className="text-lg">Error 404</p>
      <h1 className="mt-4 font-display text-[clamp(4rem,16vw,15rem)] leading-[0.85] tracking-tight">
        Page not found
      </h1>
      <p className="mt-8 max-w-md text-xl">
        The page you are looking for does not exist, or it has moved.
      </p>
      <Link href="/" className="mt-8 text-lg underline underline-offset-4">
        Back to home
      </Link>
    </main>
  );
}