import { ImageResponse } from "next/og";

export const alt = "forme: backend & AI engineering, built like art.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          background: "#000",
          color: "#fff",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 72,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
          <div style={{ width: 56, height: 56, background: "#0047ab" }} />
          <div style={{ fontSize: 56 }}>forme</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", fontSize: 120, lineHeight: 1 }}>
          <div>Backend & AI,</div>
          <div>built like art.</div>
        </div>
      </div>
    ),
    size
  );
}