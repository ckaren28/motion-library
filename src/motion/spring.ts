// Damped spring physics: one function steps the simulation, everything else
// (live animation, the tuner plot, CSS export) is built on top of it.

export type Spring = { stiffness: number; damping: number; mass: number };

const STEP = 1 / 240; // fixed substep keeps stiff springs stable at any frame rate

export function integrate(
  x: number,
  v: number,
  target: number,
  s: Spring,
  dt: number,
): [number, number] {
  let t = 0;
  while (t < dt) {
    const h = Math.min(STEP, dt - t);
    const a = (-s.stiffness * (x - target) - s.damping * v) / s.mass;
    v += a * h; // semi-implicit Euler: velocity first, then position
    x += v * h;
    t += h;
  }
  return [x, v];
}

/** 1 = critically damped (no overshoot), below 1 = bouncy, above 1 = sluggish */
export const dampingRatio = (s: Spring) =>
  s.damping / (2 * Math.sqrt(s.stiffness * s.mass));

export type Sample = { pts: { t: number; x: number }[]; settle: number };

/** Simulates a 0 → 1 move and reports when it comes to rest. */
export function sample(s: Spring, maxT = 3): Sample {
  const fps = 120;
  const pts: { t: number; x: number }[] = [];
  let x = 0;
  let v = 0;
  let lastMoving = 0;
  for (let i = 0; i <= maxT * fps; i++) {
    const t = i / fps;
    pts.push({ t, x });
    if (Math.abs(x - 1) > 0.002 || Math.abs(v) > 0.02) lastMoving = t;
    [x, v] = integrate(x, v, 1, s, 1 / fps);
  }
  return { pts, settle: Math.min(maxT, lastMoving + 1 / fps) };
}

/** Bakes a spring into a CSS linear() easing so non-JS surfaces get the same feel. */
export function toCSS(s: Spring, stops = 40) {
  const { pts, settle } = sample(s);
  const values: string[] = [];
  for (let i = 0; i <= stops; i++) {
    const idx = Math.min(pts.length - 1, Math.round((settle * i * 120) / stops));
    const x = i === stops ? 1 : pts[idx].x;
    values.push(String(+x.toFixed(3)));
  }
  return { duration: Math.round(settle * 1000), easing: `linear(${values.join(', ')})` };
}
