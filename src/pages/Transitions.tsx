import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { PageHead, Specimen } from '../components/Specimen';
import { useSpring, useSpringEffect } from '../motion/SpringValue';

const clamp01 = (x: number) => Math.max(0, Math.min(1, x));

// The underline's two ends are separate springs. The end facing the
// direction of travel leaves first; the other catches up, so it stretches
// and contracts like an inchworm instead of sliding as a rigid bar.
function InchwormTabs() {
  const tabs = ['Overview', 'Specs', 'Reviews', 'Shipping'];
  const [active, setActive] = useState(0);
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const left = useSpring(0, 'snappy', 0.1);
  const right = useSpring(0, 'snappy', 0.1);
  const bar = useRef<HTMLSpanElement>(null);
  const lag = useRef(0);

  const edges = (i: number) => {
    const b = refs.current[i];
    return b ? [b.offsetLeft + 14, b.offsetLeft + b.offsetWidth - 14] : [0, 0];
  };

  useLayoutEffect(() => {
    document.fonts.ready.then(() => {
      const [l, r] = edges(active);
      left.jump(l);
      right.jump(r);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const go = (i: number) => {
    if (i === active) return;
    const forward = i > active;
    setActive(i);
    const [l, r] = edges(i);
    const lead = forward ? right : left;
    const trail = forward ? left : right;
    lead.token = 'snappy';
    trail.token = 'settle';
    lead.set(forward ? r : l);
    clearTimeout(lag.current);
    lag.current = window.setTimeout(() => trail.set(forward ? l : r), 70);
  };

  useEffect(() => () => clearTimeout(lag.current), []);

  const apply = () => {
    if (!bar.current) return;
    bar.current.style.transform = `translateX(${left.x}px)`;
    bar.current.style.width = `${Math.max(4, right.x - left.x)}px`;
  };
  useSpringEffect(left, apply);
  useSpringEffect(right, apply);

  return (
    <div className="inch" role="tablist">
      {tabs.map((t, i) => (
        <button
          key={t}
          ref={(el) => {
            refs.current[i] = el;
          }}
          role="tab"
          aria-selected={i === active}
          className={i === active ? 'inch-tab on' : 'inch-tab'}
          onClick={() => go(i)}
        >
          {t}
        </button>
      ))}
      <span ref={bar} className="inch-bar" aria-hidden />
    </div>
  );
}

const ITEMS = [
  { title: 'Kyoto', meta: 'Apr 3 – 9 · 6 nights', hue: '#5b6b8c' },
  { title: 'Lisbon', meta: 'May 12 – 16 · 4 nights', hue: '#c9b79c' },
  { title: 'Oaxaca', meta: 'Oct 28 – Nov 2 · 5 nights', hue: '#f04a2e' },
  { title: 'Mexico City', meta: 'Dec 18 – 22 · 4 nights', hue: '#8f8a7a' },
];

// List to detail. The card itself becomes the page: it grows from where it
// sits in the list to fill the screen, while the list behind it steps back.
function ListToDetail() {
  const [openIdx, setOpenIdx] = useState<number | null>(null);
  const [shown, setShown] = useState<number | null>(null);
  const frame = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const cards = useRef<(HTMLButtonElement | null)[]>([]);
  const detail = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const backBtn = useRef<HTMLButtonElement>(null);
  const p = useSpring(0, 'settle');
  const rect = useRef({ top: 0, left: 0, width: 0, height: 0 });

  const open = (i: number) => {
    const c = cards.current[i];
    const f = frame.current;
    if (!c || !f) return;
    rect.current = { top: c.offsetTop, left: c.offsetLeft, width: c.offsetWidth, height: c.offsetHeight };
    setShown(i);
    setOpenIdx(i);
  };

  // Place the detail on the card before the first paint, then let it grow.
  useLayoutEffect(() => {
    if (openIdx === null) return;
    p.token = 'settle';
    p.jump(0);
    p.set(1);
  }, [openIdx, p]);

  useEffect(() => {
    if (openIdx !== null) backBtn.current?.focus({ preventScroll: true });
  }, [openIdx]);

  const back = () => {
    if (openIdx === null) return;
    const i = openIdx;
    setOpenIdx(null);
    p.token = 'snappy';
    p.set(0);
    const unsub = p.subscribe((x) => {
      if (x === 0 && p.target === 0) {
        unsub();
        setShown(null);
        cards.current[i]?.focus({ preventScroll: true });
      }
    });
  };

  useSpringEffect(p, (x) => {
    const f = frame.current;
    if (list.current) {
      list.current.style.transform = `scale(${1 - 0.06 * x})`;
      list.current.style.opacity = String(1 - 0.65 * clamp01(x));
    }
    if (!f || !detail.current) return;
    const r = rect.current;
    const W = f.clientWidth;
    const H = f.clientHeight;
    const lerp = (a: number, b: number) => a + (b - a) * x;
    detail.current.style.top = `${lerp(r.top, 0)}px`;
    detail.current.style.left = `${lerp(r.left, 0)}px`;
    detail.current.style.width = `${lerp(r.width, W)}px`;
    detail.current.style.height = `${lerp(r.height, H)}px`;
    detail.current.style.borderRadius = `${lerp(14, 0)}px`;
    if (body.current) {
      const b = clamp01((x - 0.6) / 0.4);
      body.current.style.opacity = String(b);
      body.current.style.transform = `translateY(${(1 - b) * 12}px)`;
    }
  });

  const item = shown !== null ? ITEMS[shown] : null;
  return (
    <div ref={frame} className="phone">
      <div ref={list} className="ltd-list" inert={openIdx !== null}>
        <div className="phone-title">Trips</div>
        {ITEMS.map((it, i) => (
          <button
            key={it.title}
            ref={(el) => {
              cards.current[i] = el;
            }}
            className="ltd-card"
            style={{ visibility: shown === i ? 'hidden' : 'visible', ['--hue' as string]: it.hue }}
            onClick={() => open(i)}
          >
            <span className="ltd-swatch" />
            <span className="ltd-text">
              {it.title}
              <small>{it.meta}</small>
            </span>
          </button>
        ))}
      </div>
      {item && (
        <div ref={detail} className="ltd-detail" style={{ ['--hue' as string]: item.hue }}>
          <div className="ltd-hero">
            <button ref={backBtn} className="ltd-back" onClick={back} aria-label="Back">
              ←
            </button>
          </div>
          <div ref={body} className="ltd-body">
            <h3>{item.title}</h3>
            <small>{item.meta}</small>
            <p>The card is the page. Nothing new appears from nowhere; it grows out of the list and shrinks back into it.</p>
          </div>
        </div>
      )}
    </div>
  );
}

export function Transitions() {
  return (
    <div className="page">
      <PageHead title="Transitions" line="Moving between places without losing track of where you came from." />
      <div className="grid">
        <Specimen
          name="Indicator that stretches"
          why="The edge facing where you're going leaves first and the other follows 70 ms later on a softer spring. The bar stretches toward the new tab and pulls itself in, so the direction of travel is visible."
          tokens={['snappy', 'settle']}
        >
          <InchwormTabs />
        </Specimen>
        <Specimen
          name="The card becomes the page"
          why="The detail view grows out of the card you tapped, from its exact position, while the list steps back behind it. Back reverses it into the same spot, so your place in the list is never lost."
          tokens={['settle', 'snappy']}
        >
          <ListToDetail />
        </Specimen>
      </div>
    </div>
  );
}
