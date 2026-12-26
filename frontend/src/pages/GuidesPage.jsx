import { Link } from 'react-router-dom';
import { GUIDES } from '../content/guidesData';

export default function GuidesPage() {
  return (
    <div className="wrap section">
      <div className="measure">
        <h1>Guides</h1>
        <p>Short references for interpreting official MoPSW major port data without tripping over lagging tables or legacy names.</p>
      </div>
      <div className="guide-grid">
        {GUIDES.map((g) => (
          <article key={g.id} className="guide-card">
            <div>
              <h2>
                <Link to={`/guides/${g.id}`}>{g.title}</Link>
              </h2>
              <p>{g.summary}</p>
            </div>
            <div className="muted" style={{ fontSize: '0.82rem' }}>Updated {g.modified}</div>
          </article>
        ))}
      </div>
    </div>
  );
}
