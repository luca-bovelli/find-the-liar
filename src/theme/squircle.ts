// Fallboard's squircle (dist/js/library.js "the squircle"): cards, tiles and
// covers take the glass's own corner (js/glass.js squircleAxis, softness 1/2,
// the controls' shapeN 2): along each axis a smooth hinge, the shape where
// the two add to 1, its corner radius the element's own border-radius. It is
// fuller than a round corner at the diagonal and leaves the straight edge
// sooner, so it clips the element, and the border-radius underneath comes
// down to 0.8 of itself, a round corner just outside the squircle, for
// anything that reads it.

const hinge = (q: number, e: number) => {
  const root = Math.sqrt(q * q + e * e);
  return q < 0 ? (e * e) / Math.max(root - q, 1e-8) : q + root;
};

function sqAxis(x: number, half: number, r: number): number {
  if (Math.abs(half - r) < 1e-6) return (x * x) / (r * r);
  const e = r * 0.5;
  const c = half - r;
  const vp = hinge(x - c, e);
  const vm = hinge(-x - c, e);
  const v0 = hinge(-c, e);
  const eP = hinge(r, e);
  const eM = hinge(r - 2 * half, e);
  const den = Math.max((eP - v0) * (eP + v0) + (eM - v0) * (eM + v0), 1e-8);
  return Math.max(0, ((vp - v0) * (vp + v0) + (vm - v0) * (vm + v0)) / den);
}

// The radius underneath a squircle: a round corner just outside it.
export const SQUIRCLE_UNDER = 0.8;

const made = new Map<string, string>();

// The outline as an SVG path, w × h with corner r: each corner traced by 32
// rays from a point 2.5 corners in from it (the curve leaves the straight
// edge within about two), each to where the two axes add to 1; straight
// edges between.
export function squirclePath(w: number, h: number, r: number): string {
  const key = `${w}x${h}:${r}`;
  const cached = made.get(key);
  if (cached) return cached;
  const hw = w / 2;
  const hh = h / 2;
  const cx = Math.max(0, hw - 2.5 * r);
  const cy = Math.max(0, hh - 2.5 * r);
  const quarter: [number, number][] = [];
  for (let i = 0; i <= 32; i++) {
    const a = (i / 32) * (Math.PI / 2);
    const dx = Math.cos(a);
    const dy = Math.sin(a);
    let lo = 0;
    let hi = hw + hh;
    for (let k = 0; k < 30; k++) {
      const t = (lo + hi) / 2;
      if (sqAxis(cx + t * dx, hw, r) + sqAxis(cy + t * dy, hh, r) < 1) lo = t;
      else hi = t;
    }
    quarter.push([cx + lo * dx, cy + lo * dy]);
  }
  const points: [number, number][] = [];
  for (const [x, y] of quarter) points.push([hw + x, hh - y]); // top right
  for (const [x, y] of [...quarter].reverse()) points.push([hw - x, hh - y]); // top left
  for (const [x, y] of quarter) points.push([hw - x, hh + y]); // bottom left
  for (const [x, y] of [...quarter].reverse()) points.push([hw + x, hh + y]); // bottom right
  const path = `M${points.map(([x, y]) => `${x.toFixed(2)} ${y.toFixed(2)}`).join('L')}Z`;
  made.set(key, path);
  if (made.size > 200) made.delete(made.keys().next().value as string);
  return path;
}
