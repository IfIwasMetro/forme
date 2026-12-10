type Pt = [number, number];
const N = 48;

const toClip = (pts: Pt[]) =>
  `polygon(${pts.map(([x, y]) => `${x.toFixed(2)}% ${y.toFixed(2)}%`).join(", ")})`;

function circle(): Pt[] {
  return Array.from({ length: N }, (_, i) => {
    const a = (i / N) * Math.PI * 2 - Math.PI / 2;
    return [50 + 50 * Math.cos(a), 50 + 50 * Math.sin(a)] as Pt;
  });
}

// spreads N points evenly along the edges of any shape
function outline(corners: Pt[]): Pt[] {
  const sides = corners.length;
  return Array.from({ length: N }, (_, i) => {
    const t = (i / N) * sides;
    const edge = Math.floor(t);
    const f = t - edge;
    const [x1, y1] = corners[edge];
    const [x2, y2] = corners[(edge + 1) % sides];
    return [x1 + (x2 - x1) * f, y1 + (y2 - y1) * f] as Pt;
  });
}

export const CIRCLE = toClip(circle());
export const TRIANGLE = toClip(outline([[50, 3], [97, 85], [3, 85]]));
export const SQUARE = toClip(outline([[0, 0], [100, 0], [100, 100], [0, 100]]));