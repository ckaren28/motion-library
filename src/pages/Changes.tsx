import { PageHead } from '../components/Specimen';

// What changed after Karen reviewed the first version (Dec 4, 2026).
// Every entry is one of her own review notes; nothing here is invented.
const CHANGES = [
  {
    what: 'Index',
    before: 'Pages stacked as cards with their titles cut off. It looked cluttered.',
    now: 'The page slides aside and the page names come in from the left.',
  },
  {
    what: 'Reduce motion',
    before: 'The toggle lived on the Springs page but changed every page, out of sight.',
    now: 'Springs and reduce motion are in a panel you can open from any page.',
  },
  {
    what: 'Dropdown',
    before: 'Always opened downward from one fixed spot.',
    now: 'Drag the button anywhere and it opens toward the side with room.',
  },
  {
    what: 'Drawer',
    before: 'Only came from the left.',
    now: 'Pick any edge.',
  },
  {
    what: 'Drawer links',
    before: 'Lit up on hover but did nothing. A fake-out.',
    now: 'They work: choosing one changes the page.',
  },
  {
    what: 'Sheet',
    before: 'After Details opened it, moving the mouse sent it to the bottom.',
    now: 'A click no longer reads as a fast flick, so it stays where you put it.',
  },
  {
    what: 'Copy',
    before: 'A paragraph under every demo.',
    now: 'One line.',
  },
];

export function Changes() {
  return (
    <div className="page">
      <PageHead title="Changes" line="What I changed after using the first version." />
      <ul className="changes">
        {CHANGES.map((c) => (
          <li key={c.what} className="change">
            <h2>{c.what}</h2>
            <p><em>Before</em>{c.before}</p>
            <p><em>Now</em>{c.now}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
