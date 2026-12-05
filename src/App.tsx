import { useEffect, useRef, useState } from 'react';
import { MenuIcon } from './shell/MenuIcon';
import { Menus } from './pages/Menus';
import { Tooltips } from './pages/Tooltips';
import { Modals } from './pages/Modals';
import { Transitions } from './pages/Transitions';
import { Changes } from './pages/Changes';
import { About } from './pages/About';
import { Tuner } from './components/Tuner';
import { reducedMotion, useReducedMotion } from './motion/tokens';
import { useSpring, useSpringEffect } from './motion/SpringValue';

const PAGES = [
  { id: 'menus', title: 'Menus', Page: Menus },
  { id: 'tooltips', title: 'Tooltips', Page: Tooltips },
  { id: 'modals', title: 'Modals', Page: Modals },
  { id: 'transitions', title: 'Transitions', Page: Transitions },
  { id: 'changes', title: 'Changes', Page: Changes },
  { id: 'about', title: 'About', Page: About },
];

const clamp01 = (x: number) => Math.max(0, Math.min(1, x));

// The index works like the push drawer in the library: the page slides aside
// and recedes, and the page names come in from the left. Choosing one swaps
// the page while it is pushed back, then it slides home.
function IndexLink({ title, shown, delay, current, onPick }: {
  title: string; shown: boolean; delay: number; current: boolean; onPick: () => void;
}) {
  const p = useSpring(0, 'settle');
  const el = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!shown) { p.token = 'snappy'; p.set(0); return; }
    p.token = 'settle';
    const t = setTimeout(() => p.set(1), delay);
    return () => clearTimeout(t);
  }, [shown, delay, p]);
  useSpringEffect(p, (x) => {
    if (!el.current) return;
    el.current.style.opacity = String(clamp01(x));
    el.current.style.transform = `translateX(${(1 - x) * -24}px)`;
  });
  return (
    <button ref={el} className={current ? 'ix-link on' : 'ix-link'} tabIndex={shown ? 0 : -1}
      aria-current={current ? 'page' : undefined} onClick={onPick}>
      {title}
    </button>
  );
}

export default function App() {
  const reduced = useReducedMotion();
  const [current, setCurrent] = useState(0);
  const [open, setOpen] = useState(false);
  const [tuning, setTuning] = useState(false);
  const push = useSpring(0, 'gentle');
  const dock = useSpring(0, 'gentle');
  const page = useRef<HTMLDivElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLElement>(null);
  const timer = useRef(0);

  useEffect(() => push.set(open ? 1 : 0), [open, push]);
  useEffect(() => dock.set(tuning ? 1 : 0), [tuning, dock]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setOpen(false);
      setTuning(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useSpringEffect(push, (x) => {
    const e = page.current;
    if (!e) return;
    const c = clamp01(x);
    const shift = Math.min(window.innerWidth * 0.42, 520);
    e.style.transform = `translateX(${x * shift}px) scale(${1 - 0.1 * x})`;
    e.style.borderRadius = `${22 * c}px`;
    e.style.setProperty('--dim', String(0.5 * c));
  });

  useSpringEffect(dock, (x) => {
    const e = panel.current;
    if (!e) return;
    e.style.transform = `translateX(${(1 - x) * 110}%)`;
    e.style.visibility = x < 0.005 ? 'hidden' : 'visible';
  });

  const pick = (i: number) => {
    clearTimeout(timer.current);
    if (i === current) return setOpen(false);
    setCurrent(i);
    if (scroller.current) scroller.current.scrollTop = 0;
    timer.current = window.setTimeout(() => setOpen(false), reduced ? 0 : 120);
  };

  const { Page, title } = PAGES[current];

  return (
    <div className={`stage ${open ? 'is-open' : ''} ${reduced ? 'reduce' : ''}`}>
      <nav className="ix" aria-label="Library" inert={!open}>
        {PAGES.map((pg, i) => (
          <IndexLink key={pg.id} title={pg.title} shown={open} delay={60 + i * 45}
            current={i === current} onPick={() => pick(i)} />
        ))}
      </nav>

      <div ref={page} className="page-frame" onClick={() => open && setOpen(false)}>
        <div ref={scroller} className="page-scroll" inert={open} aria-label={title}>
          <Page />
        </div>
      </div>

      <div className="controls">
        <button className={`springs-btn ${tuning ? 'on' : ''}`} onClick={() => setTuning((t) => !t)}
          aria-expanded={tuning} aria-controls="springs-panel">
          Springs{reduced && <span className="springs-flag">reduced</span>}
        </button>
        <button className="index-btn" onClick={() => setOpen((o) => !o)} aria-expanded={open}
          aria-label={open ? 'Close index' : 'Open index'}>
          <MenuIcon open={open} />
        </button>
      </div>

      <aside ref={panel} id="springs-panel" className="springs-panel" aria-label="Springs" inert={!tuning}>
        <div className="sp-head">
          <h2>Springs</h2>
          <button className="ghost" onClick={() => setTuning(false)}>Close</button>
        </div>
        <p className="sp-line">Five springs drive every element. Change one and it changes everywhere.</p>
        <label className="toggle sp-reduce">
          <input type="checkbox" checked={reduced}
            onChange={(e) => reducedMotion.set(e.target.checked ? true : null)} />
          Reduce motion everywhere
        </label>
        <Tuner />
      </aside>
    </div>
  );
}
