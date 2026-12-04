import { useEffect, useRef, useState } from 'react';
import { PageHead, Specimen } from '../components/Specimen';
import { useSpring, useSpringEffect } from '../motion/SpringValue';

const TOOLS = [
  { label: 'Bold', glyph: 'B', style: { fontWeight: 700 } },
  { label: 'Italic', glyph: 'I', style: { fontStyle: 'italic' } },
  { label: 'Link', glyph: '⌁' },
  { label: 'Comment', glyph: '“' },
  { label: 'Share', glyph: '↗' },
];

const DELAY = 450; // before the first tooltip
const WARM = 700; // how long the toolbar stays "warm" after leaving

function Toolbar({ warm }: { warm: boolean }) {
  const [text, setText] = useState('');
  const btns = useRef<(HTMLButtonElement | null)[]>([]);
  const tip = useRef<HTMLDivElement>(null);
  const x = useSpring(0, 'snappy', 0.1);
  const o = useSpring(0, 'settle');
  const showT = useRef(0);
  const hideT = useRef(0);
  const warmUntil = useRef(0);
  const visible = useRef(false);

  useEffect(
    () => () => {
      clearTimeout(showT.current);
      clearTimeout(hideT.current);
    },
    [],
  );

  const centerOf = (i: number) => {
    const b = btns.current[i];
    return b ? b.offsetLeft + b.offsetWidth / 2 : 0;
  };

  const show = (i: number) => {
    setText(TOOLS[i].label);
    // Already showing: slide over to the new button instead of blinking out and back.
    if (visible.current && warm) x.set(centerOf(i));
    else x.jump(centerOf(i));
    if (!warm) o.jump(0);
    o.set(1);
    visible.current = true;
  };

  const enter = (i: number) => {
    clearTimeout(showT.current);
    clearTimeout(hideT.current);
    const isWarm = warm && (visible.current || performance.now() < warmUntil.current);
    if (isWarm) show(i);
    else showT.current = window.setTimeout(() => show(i), DELAY);
  };

  const leave = () => {
    clearTimeout(showT.current);
    hideT.current = window.setTimeout(() => {
      o.set(0);
      visible.current = false;
      warmUntil.current = performance.now() + WARM;
    }, 60);
  };

  const apply = () => {
    if (!tip.current) return;
    const v = Math.max(0, Math.min(1, o.x));
    tip.current.style.opacity = String(v);
    tip.current.style.transform = `translateX(${x.x}px) translateX(-50%) translateY(${(1 - v) * 4}px) scale(${0.96 + 0.04 * v})`;
  };
  useSpringEffect(x, apply);
  useSpringEffect(o, apply);

  return (
    <div className="toolbar" onPointerLeave={leave}>
      <div ref={tip} className="tip" role="tooltip" aria-hidden>
        {text}
        <i className="tip-arrow" />
      </div>
      {TOOLS.map((t, i) => (
        <button
          key={t.label}
          ref={(el) => {
            btns.current[i] = el;
          }}
          className="tool"
          aria-label={t.label}
          style={t.style}
          onPointerEnter={() => enter(i)}
          onFocus={() => {
            clearTimeout(hideT.current);
            show(i);
          }}
          onBlur={leave}
        >
          {t.glyph}
        </button>
      ))}
    </div>
  );
}

export function Tooltips() {
  return (
    <div className="page">
      <PageHead title="Tooltips" line="A tooltip should wait for you once, and then keep up." />
      <div className="grid">
        <Specimen
          name="Cold every time"
          why="The usual version, for comparison. Every button makes you wait again, and the tip blinks out and back between neighbors. Run the cursor along the row."
          tokens={['settle']}
        >
          <Toolbar warm={false} />
        </Specimen>
        <Specimen
          name="Warm after the first"
          why="The first tip waits, so passing over the toolbar doesn't spray labels. Once one is showing, the toolbar is warm: the tip slides to each neighbor with no delay, and stays warm briefly after you leave. It grows out of its arrow at 96%, never from nothing."
          tokens={['settle', 'snappy']}
        >
          <Toolbar warm />
        </Specimen>
      </div>
    </div>
  );
}
