import { PageHead } from '../components/Specimen';

// Context, what it tested, the decisions, what it taught. Same spec-sheet
// rows as the Changes page.
const ROWS = [
  {
    what: 'Context',
    text: 'A set of common interface motions (menus, tooltips, modals, sheets, page transitions) built on one small spring engine, with no animation library, to see how far a shared set of springs can go.',
  },
  {
    what: 'Tested',
    text: 'Can one small spring engine drive menus, modals, sheets and page transitions with no animation library?',
  },
  {
    what: 'Decisions',
    list: [
      ['Springs, not durations.', 'A spring keeps its speed when it is interrupted, so a menu reversed halfway turns around smoothly instead of restarting.'],
      ['Five named springs.', 'Every element uses one of snappy, settle, gentle, exact or alert. Retuning one retunes everything that uses it.'],
      ['Release speed carries over.', 'A flicked sheet closes at the speed it was thrown. A click is not read as a flick.'],
      ['Reduce motion everywhere.', 'It follows the OS setting and can be switched from any page.'],
    ],
  },
  {
    what: 'Learned',
    text: 'Velocity is the detail people feel: a flick only reads as natural when the release speed carries into the close.',
  },
];

export function About() {
  return (
    <div className="page">
      <PageHead title="About" line="What this tested, the decisions, and what it taught." />
      <ul className="changes">
        {ROWS.map((r) => (
          <li key={r.what} className="change about-row">
            <h2>{r.what}</h2>
            {r.text && <p className="about-text">{r.text}</p>}
            {r.list && (
              <div className="about-text">
                {r.list.map(([t, b]) => (
                  <p key={t}><strong>{t}</strong> {b}</p>
                ))}
              </div>
            )}
          </li>
        ))}
      </ul>
      <p className="about-foot"><a href="https://github.com/ckaren28/motion-library">Code on GitHub</a> · <a href="/projects/tech">← Lab</a></p>
    </div>
  );
}
