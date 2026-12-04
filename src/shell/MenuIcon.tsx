import { useEffect, useRef } from 'react';
import { useSpring, useSpringEffect } from '../motion/SpringValue';

// Hamburger to X. The same three lines become the cross: the outer two travel
// to the middle and rotate, the middle one collapses. On `snappy`, so the X
// lands with a small overshoot that reads as a click.
export function MenuIcon({ open, size = 20 }: { open: boolean; size?: number }) {
  const p = useSpring(open ? 1 : 0, 'snappy');
  const top = useRef<HTMLSpanElement>(null);
  const mid = useRef<HTMLSpanElement>(null);
  const bot = useRef<HTMLSpanElement>(null);
  const gap = size * 0.3;

  useEffect(() => p.set(open ? 1 : 0), [open, p]);
  useSpringEffect(p, (x) => {
    if (!top.current || !mid.current || !bot.current) return;
    top.current.style.transform = `translateY(${gap * Math.min(1, x)}px) rotate(${45 * x}deg)`;
    bot.current.style.transform = `translateY(${-gap * Math.min(1, x)}px) rotate(${-45 * x}deg)`;
    mid.current.style.transform = `scaleX(${Math.max(0, 1 - x * 1.6)})`;
    mid.current.style.opacity = String(Math.max(0, 1 - x * 2));
  });

  return (
    <span className="menu-icon" style={{ width: size, height: size }} aria-hidden>
      <span ref={top} style={{ top: size / 2 - gap }} />
      <span ref={mid} style={{ top: size / 2 }} />
      <span ref={bot} style={{ top: size / 2 + gap }} />
    </span>
  );
}
