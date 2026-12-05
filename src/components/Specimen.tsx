import type { ReactNode } from 'react';

export function PageHead({ title, line }: { title: string; line: string }) {
  return (
    <header className="page-head">
      <h1>{title}</h1>
      <p>{line}</p>
    </header>
  );
}

// One entry in the library: the live element, then what it is and why it moves.
export function Specimen({
  name,
  why,
  tokens: _tokens,
  wide,
  children,
}: {
  name: string;
  why: string;
  tokens: string[];
  wide?: boolean;
  children: ReactNode;
}) {
  return (
    <article className={wide ? 'spec wide' : 'spec'}>
      <div className="spec-stage">{children}</div>
      <div className="spec-meta">
        <h2>{name}</h2>
        <p>{why}</p>
        {/* Spring names are kept in the data (tokens) but not shown: as tags they read as generated (her note, Dec 4). */}
      </div>
    </article>
  );
}
