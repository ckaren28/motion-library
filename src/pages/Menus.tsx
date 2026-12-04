import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { PageHead, Specimen } from '../components/Specimen';
import { useSpring, useSpringEffect } from '../motion/SpringValue';
import { MenuIcon } from '../shell/MenuIcon';

/** A row that arrives a beat after the one above it, and leaves with the rest. */
function Stagger({
  shown,
  delay,
  children,
  className,
  dx = 0,
  dy = 6,
  ...rest
}: {
  shown: boolean;
  delay: number;
  dx?: number;
  dy?: number;
  className?: string;
  children: React.ReactNode;
} & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  const p = useSpring(0, 'settle');
  const el = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!shown) {
      p.token = 'snappy';
      p.set(0);
      return;
    }
    p.token = 'settle';
    const t = setTimeout(() => p.set(1), delay);
    return () => clearTimeout(t);
  }, [shown, delay, p]);
  useSpringEffect(p, (x) => {
    if (!el.current) return;
    el.current.style.opacity = String(Math.max(0, Math.min(1, x)));
    el.current.style.transform = `translate(${(1 - x) * dx}px, ${(1 - x) * dy}px)`;
  });
  return (
    <button ref={el} className={className} tabIndex={shown ? 0 : -1} {...rest}>
      {children}
    </button>
  );
}

type Place = { above: boolean; right: boolean };

// The trigger can be dragged anywhere in its box. Each time the menu opens it
// checks the room around the trigger: too close to the bottom and it opens
// upward, too close to the right and it aligns to the trigger's right edge.
// It always scales out of the corner it is attached to.
function Dropdown() {
  const options = ['Newest', 'Oldest', 'Most viewed', 'A to Z'];
  const [open, setOpen] = useState(false);
  const [sel, setSel] = useState(0);
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null);
  const [place, setPlace] = useState<Place>({ above: false, right: false });
  const [dragging, setDragging] = useState(false);
  const panel = useSpring(0, 'settle');
  const el = useRef<HTMLDivElement>(null);
  const wrap = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const grab = useRef<{ dx: number; dy: number; sx: number; sy: number; moved: boolean } | null>(null);

  const clampTo = (x: number, y: number) => {
    const b = box.current;
    const t = trigger.current;
    if (!b || !t) return { x, y };
    return {
      x: Math.max(0, Math.min(b.clientWidth - t.offsetWidth, x)),
      y: Math.max(0, Math.min(b.clientHeight - t.offsetHeight, y)),
    };
  };

  // Start centred near the top; keep inside the box when it resizes.
  useLayoutEffect(() => {
    const b = box.current;
    const t = trigger.current;
    if (!b || !t) return;
    setPos({ x: (b.clientWidth - t.offsetWidth) / 2, y: 24 });
    const ro = new ResizeObserver(() => setPos((p) => (p ? clampTo(p.x, p.y) : p)));
    ro.observe(b);
    return () => ro.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const measurePlace = (): Place => {
    const b = box.current;
    const t = trigger.current;
    const m = el.current;
    if (!b || !t || !m || !pos) return place;
    const below = b.clientHeight - (pos.y + t.offsetHeight);
    const need = m.offsetHeight + 10;
    return {
      above: below < need && pos.y > below,
      right: pos.x + m.offsetWidth > b.clientWidth,
    };
  };

  // Re-read the room whenever the button moves, so the caret points the way
  // the menu will open.
  useEffect(() => {
    if (!open && pos) setPlace(measurePlace());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pos]);

  useEffect(() => {
    panel.token = open ? 'settle' : 'snappy'; // closing is quicker than opening
    panel.set(open ? 1 : 0);
  }, [open, panel]);

  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => {
      if (!wrap.current?.contains(e.target as Node)) setOpen(false);
    };
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('pointerdown', away);
    document.addEventListener('keydown', esc);
    return () => {
      document.removeEventListener('pointerdown', away);
      document.removeEventListener('keydown', esc);
    };
  }, [open]);

  useSpringEffect(panel, (x) => {
    if (!el.current) return;
    const c = Math.max(0, Math.min(1, x));
    const dir = place.above ? 1 : -1;
    el.current.style.opacity = String(Math.min(1, c * 1.5));
    el.current.style.transform = `translateY(${(1 - x) * 6 * dir}px) scale(${0.94 + 0.06 * x})`;
    el.current.style.visibility = c < 0.01 ? 'hidden' : 'visible';
  });

  const toggle = () => {
    if (!open) setPlace(measurePlace());
    setOpen((o) => !o);
  };

  const onDown = (e: React.PointerEvent) => {
    if (!pos) return;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    grab.current = { dx: e.clientX - pos.x, dy: e.clientY - pos.y, sx: e.clientX, sy: e.clientY, moved: false };
  };
  const onMove = (e: React.PointerEvent) => {
    const g = grab.current;
    if (!g) return;
    if (e.buttons === 0) return onUp();
    if (!g.moved && Math.hypot(e.clientX - g.sx, e.clientY - g.sy) < 4) return;
    if (!g.moved) {
      g.moved = true;
      setDragging(true);
      setOpen(false);
    }
    setPos(clampTo(e.clientX - g.dx, e.clientY - g.dy));
  };
  const onUp = () => {
    const g = grab.current;
    grab.current = null;
    setDragging(false);
    if (g && !g.moved) toggle();
  };

  const origin = `${place.right ? '100%' : '0'} ${place.above ? '100%' : '0'}`;

  return (
    <div ref={box} className="dd-box">
      <div
        ref={wrap}
        className={dragging ? 'dd dragging' : 'dd'}
        style={pos ? { transform: `translate(${pos.x}px, ${pos.y}px)` } : { visibility: 'hidden' }}
      >
        <button
          ref={trigger}
          className="dd-trigger"
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={() => { grab.current = null; setDragging(false); }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              toggle();
            }
          }}
          aria-expanded={open}
          aria-haspopup="menu"
        >
          Sort: {options[sel]}
          <span className="caret" style={{ transform: `rotate(${open !== place.above ? 180 : 0}deg)` }}>
            ▾
          </span>
        </button>
        <div
          ref={el}
          className={`dd-panel ${place.above ? 'above' : ''} ${place.right ? 'right' : ''}`}
          style={{ transformOrigin: origin }}
          role="menu"
        >
          {options.map((o, i) => (
            <Stagger
              key={o}
              shown={open}
              delay={30 + (place.above ? options.length - 1 - i : i) * 24}
              dy={place.above ? -6 : 6}
              className={i === sel ? 'dd-item on' : 'dd-item'}
              role="menuitemradio"
              aria-checked={i === sel}
              onClick={() => {
                setSel(i);
                setOpen(false);
              }}
            >
              {o}
            </Stagger>
          ))}
        </div>
      </div>
      <p className="dd-hint">Drag the button toward an edge, then open it.</p>
    </div>
  );
}

function PillNav() {
  const links = ['Work', 'About', 'Notes', 'Contact'];
  const [active, setActive] = useState(0);
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const x = useSpring(0, 'snappy', 0.1);
  const w = useSpring(0, 'snappy', 0.1);
  const pill = useRef<HTMLSpanElement>(null);

  const moveTo = (i: number, instant = false) => {
    const b = refs.current[i];
    if (!b) return;
    if (instant) {
      x.jump(b.offsetLeft);
      w.jump(b.offsetWidth);
    } else {
      x.set(b.offsetLeft);
      w.set(b.offsetWidth);
    }
  };

  useLayoutEffect(() => {
    document.fonts.ready.then(() => moveTo(active, true));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const apply = () => {
    if (!pill.current) return;
    pill.current.style.transform = `translateX(${x.x}px)`;
    pill.current.style.width = `${Math.max(0, w.x)}px`;
  };
  useSpringEffect(x, apply);
  useSpringEffect(w, apply);

  return (
    <nav className="pill-nav" onPointerLeave={() => moveTo(active)}>
      <span ref={pill} className="pill" aria-hidden />
      {links.map((l, i) => (
        <button
          key={l}
          ref={(el) => {
            refs.current[i] = el;
          }}
          className={i === active ? 'pill-link on' : 'pill-link'}
          aria-current={i === active ? 'page' : undefined}
          onPointerEnter={() => moveTo(i)}
          onFocus={() => moveTo(i)}
          onBlur={() => moveTo(active)}
          onClick={() => {
            setActive(i);
            moveTo(i);
          }}
        >
          {l}
        </button>
      ))}
    </nav>
  );
}

type Side = 'left' | 'right' | 'top' | 'bottom';
const SIDES: Side[] = ['left', 'right', 'top', 'bottom'];

// The drawer can come from any edge. The page always moves away from it,
// so it is pushed aside rather than covered. The links work: choosing one
// changes the page and closes the drawer.
function PushDrawer() {
  const [open, setOpen] = useState(false);
  const [side, setSide] = useState<Side>('left');
  const [here, setHere] = useState(0);
  const p = useSpring(0, 'gentle');
  const page = useRef<HTMLDivElement>(null);
  const drawer = useRef<HTMLDivElement>(null);
  const items = ['Index', 'Projects', 'Writing', 'Studio', 'Contact'];
  const vertical = side === 'top' || side === 'bottom';

  useEffect(() => p.set(open ? 1 : 0), [open, p]);
  useSpringEffect(p, (x) => {
    if (!page.current || !drawer.current) return;
    const c = Math.max(0, Math.min(1, x));
    const amt = vertical ? 52 : 58;
    const sign = side === 'left' || side === 'top' ? 1 : -1;
    const move = vertical ? `translateY(${sign * x * amt}%)` : `translateX(${sign * x * amt}%)`;
    page.current.style.transform = `${move} scale(${1 - 0.08 * x})`;
    page.current.style.borderRadius = `${14 * c}px`;
    page.current.style.setProperty('--dim', String(0.45 * c));
    const off = (x - 1) * 30 * sign;
    drawer.current.style.transform = vertical ? `translateY(${off}%)` : `translateX(${off}%)`;
    drawer.current.style.opacity = String(Math.min(1, c * 1.4));
  });

  const choose = (s: Side) => {
    if (s === side) return;
    setOpen(false);
    p.jump(0);
    setSide(s);
  };

  const dx = side === 'left' ? -14 : side === 'right' ? 14 : 0;
  const dy = side === 'top' ? -14 : side === 'bottom' ? 14 : 0;

  return (
    <div className="drawer-demo">
      <div className="seg" role="radiogroup" aria-label="Drawer side">
        {SIDES.map((s) => (
          <button key={s} role="radio" aria-checked={s === side} className={s === side ? 'seg-btn on' : 'seg-btn'} onClick={() => choose(s)}>
            {s[0].toUpperCase() + s.slice(1)}
          </button>
        ))}
      </div>
      <div className={`mini side-${side}`}>
        <div ref={drawer} className="mini-drawer">
          {items.map((it, i) => (
            <Stagger
              key={it}
              shown={open}
              delay={80 + i * 40}
              dx={dx}
              dy={dy}
              className={i === here ? 'mini-link on' : 'mini-link'}
              aria-current={i === here ? 'page' : undefined}
              onClick={() => {
                setHere(i);
                setOpen(false);
              }}
            >
              {it}
            </Stagger>
          ))}
        </div>
        <div ref={page} className="mini-page" onClick={() => open && setOpen(false)}>
          <div className="mini-bar">
            <button
              className="mini-burger"
              onClick={(e) => {
                e.stopPropagation();
                setOpen((o) => !o);
              }}
              aria-expanded={open}
              aria-label={open ? 'Close menu' : 'Open menu'}
            >
              <MenuIcon open={open} size={18} />
            </button>
          </div>
          <div className="mini-title">{items[here]}</div>
          <div className="mini-blocks">
            <span />
            <span />
            <span />
          </div>
        </div>
      </div>
    </div>
  );
}

export function Menus() {
  return (
    <div className="page">
      <PageHead title="Menus" line="Where a menu comes from, and what it does to the page while it is open." />
      <div className="grid">
        <Specimen
          name="Dropdown from its trigger"
          why="Opens toward whichever side has room: near the bottom it opens upward, near the right edge it lines up with the button's right side. It scales from the corner it is attached to, so it reads as coming out of the button. Items arrive 24 ms apart; on close they leave together and faster, because nobody waits to watch a menu go away."
          tokens={['settle', 'snappy']}
        >
          <Dropdown />
        </Specimen>
        <Specimen
          name="Highlight that follows"
          why="One pill slides between links instead of each link lighting up on its own. The eye follows a single object. When the cursor leaves, the pill returns to the current page, so it always says where you are."
          tokens={['snappy']}
        >
          <PillNav />
        </Specimen>
        <Specimen
          name="Drawer that pushes the page"
          why="Pick the edge it comes from. The page always moves away from the drawer and recedes instead of being covered, so you never lose where you were. The links follow the drawer in, one by one, and they work. The same three lines become the close button."
          tokens={['gentle', 'settle', 'snappy']}
          wide
        >
          <PushDrawer />
        </Specimen>
      </div>
    </div>
  );
}
