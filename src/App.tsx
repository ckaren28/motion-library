import { useEffect, useRef, useState } from 'react';
import { MenuIcon } from './shell/MenuIcon';
import { Sheet, type Pose } from './shell/Sheet';
import { Menus } from './pages/Menus';
import { Tooltips } from './pages/Tooltips';
import { Springs } from './pages/Springs';
import { Modals } from './pages/Modals';
import { Transitions } from './pages/Transitions';
import { useReducedMotion } from './motion/tokens';

const PAGES = [
  { id: 'menus', title: 'Menus', Page: Menus },
  { id: 'tooltips', title: 'Tooltips', Page: Tooltips },
  { id: 'modals', title: 'Modals', Page: Modals },
  { id: 'transitions', title: 'Transitions', Page: Transitions },
  { id: 'springs', title: 'Springs', Page: Springs },
];


// The index: opening the menu lowers the current page into a slot at the
// bottom and fans the other pages out above it. Choosing one drops it into
// the bottom slot first, then it rises to fill the screen.
function poseFor(i: number, current: number, open: boolean, vh: number): Pose {
  const others = PAGES.map((_, k) => k).filter((k) => k !== current);
  const j = others.indexOf(i);
  const slot = vh * 0.66;
  // Each stacked page shows as much as fits above the slot, never more than 150px.
  const peek = Math.min(150, (slot - 88 - 170) / Math.max(1, others.length - 1));
  const stackY = 88 + j * peek;
  const stackS = 0.86 + j * 0.03;
  if (!open) return i === current ? { y: 0, s: 1, o: 1 } : { y: stackY - 40, s: stackS, o: 0 };
  if (i === current) return { y: slot, s: 0.94, o: 1 };
  return { y: stackY, s: stackS, o: 1 };
}

export default function App() {
  const reduced = useReducedMotion();
  const [current, setCurrent] = useState(0);
  const [open, setOpen] = useState(false);
  const [vh, setVh] = useState(window.innerHeight);
  const pickTimer = useRef(0);

  useEffect(() => {
    const onResize = () => setVh(window.innerHeight);
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('resize', onResize);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('resize', onResize);
      window.removeEventListener('keydown', onKey);
    };
  }, []);

  const pick = (i: number) => {
    clearTimeout(pickTimer.current);
    if (i === current) return setOpen(false);
    setCurrent(i); // the chosen page drops into the bottom slot...
    pickTimer.current = window.setTimeout(() => setOpen(false), reduced ? 0 : 260); // ...then rises
  };

  const others = PAGES.map((_, k) => k).filter((k) => k !== current);

  return (
    <div className={`stage ${open ? 'is-open' : ''} ${reduced ? 'reduce' : ''}`}>
      {PAGES.map(({ id, title, Page }, i) => (
        <Sheet
          key={id}
          title={title}
          pose={poseFor(i, current, open, vh)}
          z={i === current ? 50 : 10 + others.indexOf(i)}
          depth={open && i !== current ? others.length - 1 - others.indexOf(i) : 0}
          active={i === current}
          menuOpen={open}
          onPick={() => pick(i)}
        >
          <Page />
        </Sheet>
      ))}
      <button
        className="index-btn"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-label={open ? 'Close index' : 'Open index'}
      >
        <MenuIcon open={open} />
      </button>
    </div>
  );
}
