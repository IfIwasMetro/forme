"use client";

import MacBookScene from "../components/MacBookScene";

export default function ContactPage() {
  return (
    <main
      className="relative h-screen w-full overflow-hidden"
      style={{ backgroundColor: "#D2DED0" }}
    >
      <div className="absolute inset-0">
        <MacBookScene />
      </div>
    </main>
  );
}