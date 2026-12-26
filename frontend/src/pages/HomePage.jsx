import { Link } from 'react-router-dom';
import CodeSnippet from '../components/CodeSnippet';
import StatusBadge from '../components/StatusBadge';
import snapshot from '../generated/snapshot.json';

function fmt(n) {
  return Number(n).toLocaleString('en-IN');
}

export default function HomePage({ origin }) {
  const { meta, latest2024 } = snapshot;
  const maxTraffic = latest2024[0]?.total_traffic || 1;
  const lagging = meta.availability.ports_lagging || [];

  return (
    <>
      <section className="hero">
        <div className="wrap hero-grid">
          <div>
            <span className="eyebrow">Keyless REST API · CORS * · GODL</span>
            <h1>Cargo traffic across India&rsquo;s 12 major ports</h1>
            <p className="lede">
              Annual overseas and coastal tonnage since 1950&ndash;51, vessel turnaround time, pre-berthing detention,
              and port workforce from official Ministry of Ports, Shipping and Waterways (MoPSW) tables.
            </p>
            <div className="cta-row">
              <Link to="/playground" className="button">Try live playground</Link>
              <Link to="/docs">Read API docs</Link>
            </div>
          </div>

          <dl className="kpi-strip">
            <div className="kpi-card">
              <dt>Major ports</dt>
              <dd>{meta.counts.ports}</dd>
            </div>
            <div className="kpi-card">
              <dt>Port-year rows</dt>
              <dd>{fmt(meta.counts.traffic_rows)}</dd>
            </div>
            <div className="kpi-card">
              <dt>Top 2024&ndash;25</dt>
              <dd>150.4 MMT</dd>
            </div>
            <div className="kpi-card kpi-card--buoy">
              <dt>Lagging OGD</dt>
              <dd>{lagging.length} ports</dd>
            </div>
          </dl>
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <h2>FY 2024&ndash;25 cargo leaderboard (9 updated ports)</h2>
          <p className="measure muted">
            Figures are in thousand metric tonnes (<code className="unit-code">&apos;000 MT</code>); divide by 1,000 for
            million metric tonnes (MMT). {lagging.map((p) => `${p.slug} (${p.last_year})`).join(', ')} lag behind
            2024&ndash;25 on data.gov.in and appear in <Link to="/status">Status &amp; coverage</Link>.
          </p>

          <div className="table-scroll" role="region" aria-label="FY 2024-25 major ports ranking" tabIndex={0}>
            <table className="data-table">
              <thead>
                <tr>
                  <th scope="col">#</th>
                  <th scope="col">Port</th>
                  <th scope="col">Coast</th>
                  <th scope="col" className="num">Overseas</th>
                  <th scope="col" className="num">Coastal</th>
                  <th scope="col" className="num">Total (&apos;000 MT)</th>
                  <th scope="col">Share vs top</th>
                </tr>
              </thead>
              <tbody>
                {latest2024.map((row, idx) => (
                  <tr key={row.port}>
                    <td>{idx + 1}</td>
                    <td>
                      <strong>{row.short_name}</strong>
                      <div className="muted" style={{ fontSize: '0.82rem' }}>{row.state}</div>
                    </td>
                    <td>
                      <StatusBadge tone={row.coast === 'east' ? 'ok' : 'warn'}>{row.coast}</StatusBadge>
                    </td>
                    <td className="num">{fmt(row.overseas_total)}</td>
                    <td className="num">{fmt(row.coastal_total)}</td>
                    <td className="num"><strong>{fmt(row.total_traffic)}</strong></td>
                    <td>
                      <div className="rank-bar-track" aria-hidden="true">
                        <div
                          className={row.coast === 'west' ? 'rank-bar-fill rank-bar-fill--west' : 'rank-bar-fill'}
                          style={{ width: `${Math.round((row.total_traffic / maxTraffic) * 100)}%` }}
                        />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="wrap measure">
          <h2>Quick start</h2>
          <p>No API key, signup, or cookie needed. Every response returns JSON with CORS enabled for all origins.</p>
          <CodeSnippet label="Ranking (default 2024-25)" text={`curl "${origin}/v1/ranking?year=2024-25"`} />
          <CodeSnippet label="Alias lookup (Kandla -> Deendayal)" text={`curl "${origin}/v1/traffic?port=kandla&from=2020&to=2025"`} />
          <p>
            Next steps: inspect every parameter in <Link to="/docs">API docs</Link> or read how to handle lagging OGD
            tables in <Link to="/guides">Guides</Link>.
          </p>
        </div>
      </section>
    </>
  );
}
