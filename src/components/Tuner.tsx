import { useEffect, useMemo, useRef, useState } from 'react';
import { dampingRatio, sample, toCSS } from '../motion/spring';
import { useSpring, useSpringEffect } from '../motion/SpringValue';
import {
  reducedMotion,
  TOKEN_INFO,
  tokens,
  useReducedMotion,
  useTokens,
  type TokenName,
} from '../motion/tokens';

const NAMES = Object.keys(TOKEN_INFO) as TokenName[];
const W = 360;
const H = 150;
const PAD = 12;

function Plot({ name }: { name: TokenName }) {
  const all = useTokens();
  const s = all[name];
  const { pts, settle } = useMemo(() => sample(s), [s]);
  const tMax = Math.max(0.4, settle * 1.15);
  const shown = pts.filter((p) => p.t <= tMax);
  const xs = shown.map((p) => p.x);
  const lo = Math.min(0, ...xs);
  const hi = Math.max(1.05, ...xs);
  const sx = (t: number) => PAD + (t / tMax) * (W - PAD * 2);
  const sy = (x: number) => H - PAD - ((x - lo) / (hi - lo)) * (H - PAD * 2);
  const d = shown.map((p, i) => `${i ? 'L' : 'M'}${sx(p.t).toFixed(1)},${sy(p.x).toFixed(1)}`).join('');
  return (
    <svg className="plot" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${name} curve`}>
      <line x1={PAD} x2={W - PAD} y1={sy(1)} y2={sy(1)} className="plot-target" />
      <line x1={PAD} x2={W - PAD} y1={sy(0)} y2={sy(0)} className="plot-base" />
      <line x1={sx(settle)} x2={sx(settle)} y1={PAD} y2={H - PAD} className="plot-settle" />
      <path d={d} className="plot-line" />
    </svg>
  );
}

function Preview({ name }: { name: TokenName }) {
  const spring = useSpring(0, name);
  const track = useRef<HTMLDivElement>(null);
  const ball = useRef<HTMLDivElement>(null);
  const [end, setEnd] = useState(0);
  spring.token = name;
  useSpringEffect(spring, (x) => {
    if (!track.current || !ball.current) return;
    const run = track.current.offsetWidth - ball.current.offsetWidth;
    ball.current.style.transform = `translateX(${x * run}px)`;
  });
  const play = () => {
    const next = end ? 0 : 1;
    setEnd(next);
    spring.set(next);
  };
  return (
    <div className="preview">
      <div ref={track} className="track">
        <div ref={ball} className="ball" />
      </div>
      <button className="ghost" onClick={play}>
        Play
      </button>
    </div>
  );
}

export function Tuner() {
  const all = useTokens();
  const reduced = useReducedMotion();
  const [name, setName] = useState<TokenName>('settle');
  const [copied, setCopied] = useState(false);
  const s = all[name];
  const zeta = dampingRatio(s);
  const css = useMemo(() => toCSS(s), [s]);
  const overshoot = useMemo(() => {
    const peak = Math.max(...sample(s).pts.map((p) => p.x));
    return Math.max(0, (peak - 1) * 100);
  }, [s]);
  const cssText = `transition: transform ${css.duration}ms ${css.easing};`;

  useEffect(() => setCopied(false), [cssText]);

  const slider = (key: 'stiffness' | 'damping' | 'mass', min: number, max: number, step: number) => (
    <label className="slider">
      <span>{key}</span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={s[key]}
        onChange={(e) => tokens.set(name, { [key]: Number(e.target.value) })}
      />
      <output>{s[key]}</output>
    </label>
  );

  return (
    <section className="tuner" aria-label="Motion tokens">
      <div className="tabs" role="tablist">
        {NAMES.map((n) => (
          <button
            key={n}
            role="tab"
            aria-selected={n === name}
            className={n === name ? 'tab active' : 'tab'}
            onClick={() => setName(n)}
          >
            {n}
            {!tokens.isDefault(n) && <i className="dot" aria-label="edited" />}
          </button>
        ))}
      </div>
      <p className="token-info">{TOKEN_INFO[name]}</p>

      <Plot name={name} />
      <dl className="stats">
        <div>
          <dt>Damping ratio</dt>
          <dd>{zeta.toFixed(2)}</dd>
        </div>
        <div>
          <dt>Settles in</dt>
          <dd>{css.duration} ms</dd>
        </div>
        <div>
          <dt>Overshoot</dt>
          <dd>{overshoot.toFixed(1)}%</dd>
        </div>
      </dl>

      {slider('stiffness', 40, 1200, 10)}
      {slider('damping', 1, 80, 1)}
      {slider('mass', 0.2, 4, 0.1)}

      <Preview name={name} />

      <div className="css">
        <code>{cssText}</code>
        <div className="css-actions">
          <button
            className="ghost"
            onClick={() => navigator.clipboard.writeText(cssText).then(() => setCopied(true))}
          >
            {copied ? 'Copied' : 'Copy CSS'}
          </button>
          <button className="ghost" onClick={() => tokens.reset(name)} disabled={tokens.isDefault(name)}>
            Reset
          </button>
        </div>
      </div>

      <label className="toggle">
        <input
          type="checkbox"
          checked={reduced}
          onChange={(e) => reducedMotion.set(e.target.checked ? true : null)}
        />
        Reduce motion
      </label>
    </section>
  );
}
