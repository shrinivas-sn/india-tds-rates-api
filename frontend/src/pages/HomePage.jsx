import { useState } from 'react';
import { Link } from 'react-router-dom';
import CodeSnippet from '../components/CodeSnippet';
import snapshot from '../generated/snapshot.json';

function Entry({ row, origin }) {
  return (
    <details className="entry">
      <summary>
        <span className="entry__rate">{row.rate}</span>
        <span className="entry__title">
          {row.title}
          {row.before && <span className="entry__before">{`First printed as ${row.before}`}</span>}
        </span>
        <span className="entry__limit">{row.limit}</span>
      </summary>
      <div className="entry__body">
        <p>{row.note}</p>
        <dl className="facts">
          {row.rates.map((r) => (
            <div key={r.on}><dt>{r.label}</dt><dd>{r.on}</dd></div>
          ))}
          <div><dt>Who pays or collects</dt><dd className="act-text">{row.who}</dd></div>
          <div><dt>Act text</dt><dd className="act-text">{row.text}</dd></div>
          <div><dt>Source</dt><dd>{row.ref}</dd></div>
        </dl>
        <CodeSnippet label="Request" text={`curl "${origin}${row.path}"`} />
      </div>
    </details>
  );
}

export default function HomePage({ origin }) {
  const [tab, setTab] = useState('resident');
  const [text, setText] = useState('');
  const words = text.toLowerCase().split(/\s+/).filter(Boolean);
  const table = snapshot.register.find((t) => t.key === tab);
  const matches = (row) => words.every((w) => row.words.includes(w));
  const rows = words.length ? snapshot.register.flatMap((t) => t.rows).filter(matches) : table.rows;

  return (
    <>
      <section className="wrap intro">
        <h1>TDS and TCS rates from the Income-tax Act 2025, as JSON</h1>
        <p className="lede">
          Rate, limit and payer for each payment type in sections 393 and 394, with the Finance Act 2026 changes
          applied. No key, no signup.
        </p>
        <p className="intro__links">
          <Link to="/playground" className="button">Try a request</Link>
          <Link to="/docs">Read the docs</Link>
        </p>
      </section>

      <section className="wrap register" aria-labelledby="register-title">
        <div className="register__head">
          <h2 id="register-title">Rate register</h2>
          <label className="field register__search" htmlFor="register-search">
            <span>Search all rows</span>
            <input id="register-search" type="search" value={text} onChange={(e) => setText(e.target.value)} placeholder="rent, contractor, crypto" />
          </label>
        </div>
        <div className="tabs" role="group" aria-label="Choose a table">
          {snapshot.register.map((t) => (
            <button key={t.key} type="button" aria-pressed={!words.length && tab === t.key} onClick={() => { setTab(t.key); setText(''); }}>
              {t.label}
            </button>
          ))}
        </div>
        <div className="entry-head" aria-hidden="true">
          <span>Rate</span><span>Payment</span><span>Limit</span>
        </div>
        <div className="entries">
          {rows.map((row) => <Entry key={row.id} row={row} origin={origin} />)}
        </div>
        <p className="register__count" role="status">
          {rows.length
            ? `${rows.length} ${rows.length === 1 ? 'row' : 'rows'}. Open one for conditions and the Act text.`
            : 'No row matches these words. That does not mean no tax is due; try other words.'}
        </p>
        <p className="notice">
          &ldquo;In force&rdquo; means the Act prints no percentage in that row and points to the Finance Act of the year.
          No Gazette issue after the Finance Act 2026 and its corrigenda was checked, so later changes may exist. This
          is not tax advice.
        </p>
      </section>

      <section className="wrap section measure">
        <h2>One request</h2>
        <p>Search in plain words, then open a row by its id for the notes, definitions and exceptions.</p>
        <CodeSnippet label="Search" text={`curl "${origin}/v1/search?q=contractor"`} />
        <p>
          Coming from the 1961 Act? Start with <Link to="/guides/section-194c-in-income-tax-act-2025">what replaced section 194C</Link>.
        </p>
      </section>
    </>
  );
}
