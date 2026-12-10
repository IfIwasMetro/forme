import type { CSSProperties } from "react";

const faces = [
  ["rotateY(0deg)", 1],
  ["rotateY(180deg)", 0.7],
  ["rotateY(90deg)", 0.85],
  ["rotateY(-90deg)", 0.8],
  ["rotateX(90deg)", 1.25],
  ["rotateX(-90deg)", 0.6],
] as const;

export default function Cube({
  size = 56,
  spin = true,
}: {
  size?: number;
  spin?: boolean;
}) {
  return (
    <div style={{ width: size, height: size, perspective: size * 4 }}>
      <div
        data-cube-inner
        className={`relative h-full w-full ${spin ? "cube-spin" : ""}`}
        style={
          {
            transformStyle: "preserve-3d",
            transform: `translateZ(${-size / 2}px)`,
            "--half": `${size / 2}px`,
          } as CSSProperties
        }
      >
        {faces.map(([rot, shade], i) => (
          <div
            key={i}
            className="absolute inset-0 bg-cobalt"
            style={{
              transform: `${rot} translateZ(${size / 2}px)`,
              filter: `brightness(${shade})`,
            }}
          />
        ))}
      </div>
    </div>
  );
}