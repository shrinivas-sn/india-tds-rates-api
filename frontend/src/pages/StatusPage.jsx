import StatusBadge from '../components/StatusBadge';
import snapshot from '../generated/snapshot.json';

function fmt(n) {
  return Number(n).toLocaleString('en-IN');
}

export default function StatusPage() {
  const { meta, ports } = snapshot;
  return (
    <div className="wrap section">
      <div className="measure">
        <h1>Status &amp; coverage</h1>
        <p>
          Snapshot fetched on <strong>{meta.latest_fetched_at.slice(0, 10)}</strong> from MoPSW resources on
          data.gov.in. Traffic spans <code>{meta.availability.traffic_first_year}</code> to{' '}
          <code>{meta.availability.traffic_last_year}</code> across {meta.counts.ports} major ports.
        </p>
      </div>

      <div className="table-scroll" role="region" aria-label="Per-port dataset coverage" tabIndex={0}>
        <table className="data-table">
          <thead>
            <tr>
              <th scope="col">Port</th>
              <th scope="col">Status</th>
              <th scope="col">Range</th>
              <th scope="col" className="num">Rows</th>
              <th scope="col" className="num">Latest (&apos;000 MT)</th>
              <th scope="col">OGD Updated</th>
            </tr>
          </thead>
          <tbody>
            {ports.map((p) => {
              const current = p.last_year === '2024-25';
              return (
                <tr key={p.slug}>
                  <td>
                    <strong>{p.short_name}</strong>
                    <div className="muted" style={{ fontSize: '0.8rem' }}><code>{p.slug}</code></div>
                  </td>
                  <td>
                    <StatusBadge tone={current ? 'ok' : 'warn'}>{current ? '2024-25' : `stops ${p.last_year}`}</StatusBadge>
                  </td>
                  <td>{p.first_year} &ndash; {p.last_year}</td>
                  <td className="num">{p.years_count}</td>
                  <td className="num">{fmt(p.latest_total_traffic)}</td>
                  <td>{p.updated_date ? p.updated_date.slice(0, 10) : '—'}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <section className="measure" style={{ marginTop: '1.5rem' }}>
        <h2>Additional tables</h2>
        <ul className="plain">
          <li>Turnaround time (days): <code>{meta.availability.turnaround}</code> ({meta.counts.turnaround_rows} rows)</li>
          <li>Pre-berthing detention (hours): <code>{meta.availability.pre_berthing}</code> ({meta.counts.pre_berthing_rows} rows)</li>
          <li>Port workforce: <code>{meta.availability.employment}</code> ({meta.counts.employment_rows} rows)</li>
        </ul>

        <h2>Known caveats</h2>
        <ul className="plain">
          {meta.caveats.map((c) => (
            <li key={c}>{c}</li>
          ))}
        </ul>

        {meta.reconciliation_warnings?.length > 0 && (
          <div className="notice">
            <strong>Official table rounding notes:</strong> {meta.reconciliation_warnings.join('; ')}.
          </div>
        )}
      </section>
    </div>
  );
}
