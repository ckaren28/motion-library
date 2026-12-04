import { useEffect, useLayoutEffect, useRef } from 'react';
import { integrate } from './spring';
import { reducedMotion, tokens, type TokenName } from './tokens';

// An animated number. It keeps its velocity when the target changes mid-flight,
// so interrupted motion stays continuous instead of restarting.
// Subscribers write straight to the DOM: animation never re-renders React.

export class SpringValue {
  x: number;
  v = 0;
  target: number;
  private raf = 0;
  private last = 0;
  private subs = new Set<(x: number) => void>();
  token: TokenName;
  private precision: number;

  constructor(initial: number, token: TokenName, precision = 0.001) {
    this.token = token;
    this.precision = precision;
    this.x = initial;
    this.target = initial;
  }

  set(target: number) {
    this.target = target;
    if (reducedMotion.get()) return this.jump(target);
    this.start();
  }

  jump(x: number) {
    this.stop();
    this.x = this.target = x;
    this.v = 0;
    this.emit();
  }

  /** Kick the value with a velocity, e.g. an error shake. */
  impulse(velocity: number) {
    if (reducedMotion.get()) return;
    this.v += velocity;
    this.start();
  }

  subscribe(fn: (x: number) => void) {
    this.subs.add(fn);
    fn(this.x);
    return () => {
      this.subs.delete(fn);
    };
  }

  stop() {
    cancelAnimationFrame(this.raf);
    this.raf = 0;
  }

  private start() {
    if (this.raf) return;
    this.last = performance.now();
    this.raf = requestAnimationFrame(this.tick);
  }

  private tick = (now: number) => {
    const dt = Math.min(0.064, (now - this.last) / 1000); // cap after a hidden tab
    this.last = now;
    [this.x, this.v] = integrate(this.x, this.v, this.target, tokens.get(this.token), dt);
    const resting =
      Math.abs(this.x - this.target) < this.precision &&
      Math.abs(this.v) < this.precision * 10;
    if (resting) {
      this.x = this.target;
      this.v = 0;
      this.raf = 0;
      this.emit();
      return;
    }
    this.emit();
    this.raf = requestAnimationFrame(this.tick);
  };

  private emit() {
    this.subs.forEach((fn) => fn(this.x));
  }
}

export function useSpring(initial: number, token: TokenName, precision?: number) {
  const ref = useRef<SpringValue | null>(null);
  if (!ref.current) ref.current = new SpringValue(initial, token, precision);
  useEffect(() => () => ref.current?.stop(), []);
  return ref.current;
}

/** Runs `apply` on every frame of the spring, outside React's render cycle. */
export function useSpringEffect(spring: SpringValue, apply: (x: number) => void) {
  const fn = useRef(apply);
  fn.current = apply;
  useLayoutEffect(() => spring.subscribe((x) => fn.current(x)), [spring]);
}
