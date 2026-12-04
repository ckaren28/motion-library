import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { PageHead, Specimen } from '../components/Specimen';
import { useSpring, useSpringEffect } from '../motion/SpringValue';

const clamp01 = (x: number) => Math.max(0, Math.min(1, x));

/**
 * Pointer velocity in px/s, measured across the last ~100 ms. Two events a
 * millisecond apart can report thousands of px/s from a 3 px wobble, so
 * nothing is reported until the samples span at least 24 ms, and the result
 * is capped. That noise was what sent the sheet to the bottom on release.
 */
function velocityTracker() {
  let pts: { t: number; y: number }[] = [];
  return {
    reset(y: number) {
      pts = [{ t: performance.now(), y }];
    },
    add(y: number) {
      const t = performance.now();
      pts.push({ t, y });
      pts = pts.filter((p) => t - p.t < 100);
    },
    get() {
      if (pts.length < 2) return 0;
      const a = pts[0];
      const b = pts[pts.length - 1];
      if (b.t - a.t < 24) return 0;
      const v = ((b.y - a.y) / (b.t - a.t)) * 1000;
      return Math.max(-2600, Math.min(2600, v));
    },
  };
}

const TILES = [
  { title: 'Kyoto', hue: '#f04a2e' },
  { title: 'Lisbon', hue: '#5b6b8c' },
  { title: 'Oaxaca', hue: '#c9b79c' },
];

// The modal opens out of the tile that was clicked and goes back into it.
// It can be flicked down to close: the flick's speed carries into the exit.
function OriginModal() {
  const [openIdx, setOpenIdx] = useState<number | null>(null);
  const [shown, setShown] = useState<number | null>(null); // stays set until the close lands
  const tiles = useRef<(HTMLButtonElement | null)[]>([]);
  const modal = useRef<HTMLDivElement>(null);
  const backdrop = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const closeBtn = useRef<HTMLButtonElement>(null);
  const p = useSpring(0, 'settle'); // 0 = inside the tile, 1 = open
  const drag = useSpring(0, 'settle', 0.5); // px pulled down
  const from = useRef({ dx: 0, dy: 0, sx: 1, sy: 1 });
  const vel = useRef(velocityTracker());
  const dragging = useRef<{ startY: number } | null>(null);

  const measure = (i: number) => {
    const t = tiles.current[i]?.getBoundingClientRect();
    const m = modal.current?.getBoundingClientRect();
    if (!t || !m) return;
    // Measured at rest, so the modal's own transform must be cleared first.
    from.current = {
      dx: t.left + t.width / 2 - (m.left + m.width / 2),
      dy: t.top + t.height / 2 - (m.top + m.height / 2),
      sx: t.width / m.width,
      sy: t.height / m.height,
    };
  };

  const open = (i: number) => {
    setShown(i);
    setOpenIdx(i);
  };

  useLayoutEffect(() => {
    if (shown === null || openIdx === null || !modal.current) return;
    modal.current.style.transform = 'none';
    measure(openIdx);
    p.token = 'settle';
    p.jump(0);
    drag.jump(0);
    p.set(1);
    closeBtn.current?.focus({ preventScroll: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [openIdx]);

  const close = (withVelocity = 0) => {
    if (openIdx === null) return;
    const i = openIdx;
    setOpenIdx(null);
    p.token = 'snappy';
    drag.v = withVelocity;
    drag.set(0);
    p.set(0);
    // Back in the tile: hand focus back to what opened it.
    const unsub = p.subscribe((x) => {
      if (x === 0 && p.target === 0) {
        unsub();
        setShown(null);
        tiles.current[i]?.focus({ preventScroll: true });
      }
    });
  };

  useEffect(() => {
    if (openIdx === null) return;
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && close();
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  });

  const apply = () => {
    const m = modal.current;
    if (!m || shown === null) return;
    const x = p.x;
    const f = from.current;
    const sx = f.sx + (1 - f.sx) * x;
    const sy = f.sy + (1 - f.sy) * x;
    const d = Math.max(0, drag.x);
    const pullScale = 1 - Math.min(0.08, d / 3000); // the card shrinks a touch as you pull
    m.style.transform = `translate(${f.dx * (1 - x)}px, ${f.dy * (1 - x) + drag.x}px) scale(${sx * pullScale}, ${sy * pullScale})`;
    m.style.borderRadius = `${16 / Math.min(sx, sy)}px ${16 / Math.min(sx, sy)}px`;
    if (content.current) content.current.style.opacity = String(clamp01((x - 0.55) / 0.45));
    if (backdrop.current) backdrop.current.style.opacity = String(clamp01(x) * (1 - clamp01(d / 420)));
  };
  useSpringEffect(p, apply);
  useSpringEffect(drag, apply);

  const onDown = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest('button')) return;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    dragging.current = { startY: e.clientY - drag.x };
    vel.current.reset(e.clientY);
    drag.stop();
  };
  const onMove = (e: React.PointerEvent) => {
    if (!dragging.current) return;
    if (e.buttons === 0) return onUp();
    vel.current.add(e.clientY);
    const raw = e.clientY - dragging.current.startY;
    // Down follows the finger; up resists, since there's nowhere to go.
    drag.jump(raw > 0 ? raw : raw * 0.2);
  };
  const onUp = () => {
    if (!dragging.current) return;
    dragging.current = null;
    const v = vel.current.get();
    if (drag.x > 120 || v > 700) close(v);
    else {
      drag.v = v;
      drag.set(0);
    }
  };

  return (
    <div className="tiles">
      {TILES.map((t, i) => (
        <button
          key={t.title}
          ref={(el) => {
            tiles.current[i] = el;
          }}
          className="tile"
          style={{ visibility: shown === i ? 'hidden' : 'visible', ['--hue' as string]: t.hue }}
          onClick={() => open(i)}
        >
          <span className="tile-swatch" />
          <span className="tile-title">{t.title}</span>
        </button>
      ))}

      {shown !== null && (
        <div className="modal-layer">
          <div ref={backdrop} className="modal-backdrop" onClick={() => close()} />
          <div
            ref={modal}
            className="modal"
            role="dialog"
            aria-modal="true"
            aria-label={TILES[shown].title}
            style={{ ['--hue' as string]: TILES[shown].hue }}
            onPointerDown={onDown}
            onPointerMove={onMove}
            onPointerUp={onUp}
            onPointerCancel={onUp}
          >
            <span className="modal-grip" aria-hidden />
            <span className="modal-swatch" />
            <div ref={content} className="modal-content">
              <h3>{TILES[shown].title}</h3>
              <p>Close it with the button, Escape, a click outside, or a flick downward.</p>
              <button ref={closeBtn} className="ghost" onClick={() => close()}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// A sheet with three resting points. Where it lands is chosen from where the
// flick was heading, not where the finger let go.
function SnapSheet() {
  const H = 440;
  const SNAPS = { closed: H, peek: H - 110, half: H * 0.5, full: 28 };
  const y = useSpring(SNAPS.closed, 'settle', 0.5);
  const el = useRef<HTMLDivElement>(null);
  const dim = useRef<HTMLDivElement>(null);
  const vel = useRef(velocityTracker());
  const drag = useRef<{ start: number; origin: number; moving: boolean } | null>(null);

  useSpringEffect(y, (v) => {
    if (el.current) el.current.style.transform = `translateY(${v}px)`;
    if (dim.current) {
      const o = clamp01((SNAPS.closed - v) / (SNAPS.closed - SNAPS.full)) * 0.6;
      dim.current.style.opacity = String(o);
      dim.current.style.pointerEvents = o > 0.05 ? 'auto' : 'none';
    }
  });

  const rubber = (v: number) => {
    if (v >= SNAPS.full) return v;
    const over = SNAPS.full - v;
    return SNAPS.full - (1 - 1 / (over / 160 + 1)) * 160; // resists harder the further it goes
  };

  // A press only becomes a drag after it moves 4 px, so a click on the sheet
  // never throws it. If the button is no longer held (a release that landed
  // outside the window), the drag ends instead of following the cursor.
  const onDown = (e: React.PointerEvent) => {
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    drag.current = { start: e.clientY, origin: y.x, moving: false };
    vel.current.reset(e.clientY);
  };
  const onMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    if (e.buttons === 0) return onUp();
    vel.current.add(e.clientY);
    if (!d.moving) {
      if (Math.abs(e.clientY - d.start) < 4) return;
      d.moving = true;
      d.start = e.clientY;
      d.origin = y.x;
      y.stop();
    }
    y.jump(rubber(d.origin + e.clientY - d.start));
  };
  const onUp = () => {
    const d = drag.current;
    drag.current = null;
    if (!d || !d.moving) return;
    const v = vel.current.get();
    const projected = y.x + v * 0.18; // where the flick was heading
    const targets = [SNAPS.peek, SNAPS.half, SNAPS.full, SNAPS.closed];
    const nearest = targets.reduce((a, b) => (Math.abs(b - projected) < Math.abs(a - projected) ? b : a));
    y.v = v;
    y.set(nearest);
  };

  return (
    <div className="phone" style={{ height: H }}>
      <div className="phone-content">
        <div className="phone-title">Lisbon</div>
        <div className="phone-blocks">
          <span />
          <span />
          <span />
          <span />
        </div>
        <button className="ghost phone-open" onClick={() => y.set(y.target < SNAPS.peek ? SNAPS.closed : SNAPS.half)}>
          Details
        </button>
      </div>
      <div ref={dim} className="phone-dim" onClick={() => y.set(SNAPS.closed)} />
      <div
        ref={el}
        className="snap-sheet"
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
      >
        <span className="modal-grip" aria-hidden />
        <h3>Details</h3>
        <p>Drag me. Three resting points: peek, half, full. Past the top it stretches and pulls back.</p>
        <div className="snap-rows">
          {['Dates', 'Flights', 'Stay', 'Notes'].map((r) => (
            <div key={r}>
              <span>{r}</span>
              <i />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function Modals() {
  return (
    <div className="page">
      <PageHead title="Modals" line="A modal should come from something and go back to it." />
      <div className="grid">
        <Specimen
          name="Back where it came from"
          why="The modal grows out of the tile you clicked, and closing returns it there, so you can see what you were looking at. Pull it down and it follows your finger; let go fast enough and that speed carries it out."
          tokens={['settle', 'snappy']}
          wide
        >
          <OriginModal />
        </Specimen>
        <Specimen
          name="Sheet with resting points"
          why="Three heights: peek, half, full. On release it goes where the flick was heading, not where the finger stopped, so a quick flick from peek reaches full. Pulled past the top, it stretches with resistance and settles back."
          tokens={['settle']}
        >
          <SnapSheet />
        </Specimen>
      </div>
    </div>
  );
}
