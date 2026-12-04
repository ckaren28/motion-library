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

function Dropdown() {
  const options = ['Newest', 'Oldest', 'Most viewed', 'A to Z'];
  const [open, setOpen] = useState(false);
  const [sel, setSel] = useState(0);
  const panel = useSpring(0, 'settle');
  const el = useRef<HTMLDivElement>(null);
  const wrap = useRef<HTMLDivElement>(null);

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
    el.current.style.opacity = String(Math.min(1, c * 1.5));
    el.current.style.transform = `translateY(${(1 - x) * -6}px) scale(${0.94 + 0.06 * x})`;
    el.current.style.visibility = c < 0.01 ? 'hidden' : 'visible';
  });

  return (
    <div ref={wrap} className="dd">
      <button className="dd-trigger" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
        Sort: {options[sel]}
        <span className="caret" style={{ transform: `rotate(${open ? 180 : 0}deg)` }}>
          ▾
        </span>
      </button>
      <div ref={el} className="dd-panel" role="menu">
        {options.map((o, i) => (
          <Stagger
            key={o}
            shown={open}
            delay={30 + i * 24}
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

function PushDrawer() {
  const [open, setOpen] = useState(false);
  const p = useSpring(0, 'gentle');
  const page = useRef<HTMLDivElement>(null);
  const drawer = useRef<HTMLDivElement>(null);
  const items = ['Index', 'Projects', 'Writing', 'Studio', 'Contact'];

  useEffect(() => p.set(open ? 1 : 0), [open, p]);
  useSpringEffect(p, (x) => {
    if (!page.current || !drawer.current) return;
    page.current.style.transform = `translateX(${x * 58}%) scale(${1 - 0.08 * x})`;
    page.current.style.borderRadius = `${14 * Math.min(1, Math.max(0, x))}px`;
    page.current.style.setProperty('--dim', String(0.45 * Math.max(0, Math.min(1, x))));
    drawer.current.style.transform = `translateX(${(x - 1) * 30}%)`;
    drawer.current.style.opacity = String(Math.max(0, Math.min(1, x * 1.4)));
  });

  return (
    <div className="mini">
      <div ref={drawer} className="mini-drawer">
        {items.map((it, i) => (
          <Stagger key={it} shown={open} delay={80 + i * 40} dx={-14} dy={0} className="mini-link">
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
        <div className="mini-title">Spring Collection</div>
        <div className="mini-blocks">
          <span />
          <span />
          <span />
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
          why="Scales from the corner it is attached to, not its center, so it reads as coming out of the button. Items arrive 24 ms apart; on close they leave together and faster, because nobody waits to watch a menu go away."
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
          why="The page slides aside and recedes instead of being covered, so you never lose where you were. The links follow the drawer in, one by one. The same three lines become the close button."
          tokens={['gentle', 'settle', 'snappy']}
          wide
        >
          <PushDrawer />
        </Specimen>
      </div>
    </div>
  );
}
