import { useEffect, useRef, type ReactNode } from 'react';
import { useSpring, useSpringEffect } from '../motion/SpringValue';

export type Pose = { y: number; s: number; o: number };

// One page of the library. Its pose (position, scale, opacity) is set by the
// shell; three springs carry it there, and the corner radius is derived from
// the scale so a card rounds off as it shrinks and squares up as it fills.
export function Sheet({
  pose,
  z,
  depth,
  active,
  menuOpen,
  title,
  onPick,
  children,
}: {
  pose: Pose;
  z: number;
  depth: number;
  active: boolean;
  menuOpen: boolean;
  title: string;
  onPick: () => void;
  children: ReactNode;
}) {
  const y = useSpring(pose.y, 'settle', 0.5);
  const s = useSpring(pose.s, 'settle', 0.0005);
  const o = useSpring(pose.o, 'settle');
  const el = useRef<HTMLElement>(null);
  const scroll = useRef<HTMLDivElement>(null);

  useEffect(() => {
    y.set(pose.y);
    s.set(pose.s);
    o.set(pose.o);
  }, [pose.y, pose.s, pose.o, y, s, o]);

  // A page that leaves the stack and comes back opens at its top.
  useEffect(() => {
    if (menuOpen && !active && scroll.current) scroll.current.scrollTop = 0;
  }, [menuOpen, active]);

  const apply = () => {
    const e = el.current;
    if (!e) return;
    const op = Math.max(0, Math.min(1, o.x));
    e.style.transform = `translateY(${y.x}px) scale(${s.x})`;
    e.style.opacity = String(op);
    e.style.visibility = op < 0.01 ? 'hidden' : 'visible';
    const shrink = Math.max(0, Math.min(1, (1 - s.x) * 12));
    e.style.borderRadius = `${(22 * shrink) / s.x}px`;
    e.style.setProperty('--lift', String(shrink));
  };
  useSpringEffect(y, apply);
  useSpringEffect(s, apply);
  useSpringEffect(o, apply);

  return (
    <section
      ref={el}
      className="sheet"
      style={{ zIndex: z, ["--depth" as string]: depth }}
      aria-label={title}
    >
      <div ref={scroll} className="sheet-scroll" inert={menuOpen || !active}>
        {children}
      </div>
      {menuOpen && (
        <button className="sheet-hit" onClick={onPick} aria-label={`Open ${title}`} />
      )}
    </section>
  );
}
