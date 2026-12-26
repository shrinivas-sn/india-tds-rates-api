import snapshot from '../generated/snapshot.json';

const day = (iso) => new Date(`${iso.slice(0, 10)}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const TABLES = [
  ['393(1)', 'TDS on payments to residents'],
  ['393(2)', 'TDS on payments to non-residents'],
  ['393(3)', 'TDS on payments to any person'],
  ['393(4)', 'Cases where no tax is deducted'],
  ['394(1)', 'TCS'],
];

export default function StatusPage() {
  const { meta, changes } = snapshot;
  return (
    <div className="wrap section">
      <h1>Status and coverage</h1>
      <p className="measure">
        The rows apply from {day(meta.effective_from)}. The law was read up to {day(meta.law_as_of)}; anything notified
        after that is not here. For a live check, call <code>/health</code>.
      </p>

      <h2>Tables covered</h2>
      <dl className="facts measure">
        {TABLES.map(([section, about]) => (
          <div key={section}><dt>{`Section ${section}`}</dt><dd>{`${about}: ${meta.serials[section]} serial numbers`}</dd></div>
        ))}
      </dl>

      <h2>Changes made by the Finance Act 2026</h2>
      <ol className="changes">
        {changes.map((c) => (
          <li key={c.id}>
            <p className="changes__date">{day(c.effective_from)}</p>
            <div>
              <h3>{c.amends}</h3>
              <p>{c.plain_note}</p>
            </div>
          </li>
        ))}
      </ol>

      <h2>Source files</h2>
      <dl className="facts">
        {meta.sources.map((s) => (
          <div key={s.id}>
            <dt><a href={s.url} target="_blank" rel="noopener noreferrer">{s.title}</a></dt>
            <dd>{`Published ${day(s.date)}, fetched ${day(s.fetched_at)}. SHA-256 `}<code>{s.sha256}</code></dd>
          </div>
        ))}
      </dl>

      <h2>Not provided</h2>
      <ul className="plain measure">
        {meta.not_provided.map((item) => <li key={item}>{item}</li>)}
      </ul>
    </div>
  );
}
