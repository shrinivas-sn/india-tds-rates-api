import { Link } from 'react-router-dom';
import { GUIDES } from '../content/guidesData';

export default function GuidesPage() {
  return (
    <div className="wrap section">
      <h1>Guides</h1>
      <p>Three questions that come up when moving code from the 1961 Act to the 2025 Act.</p>
      <ul className="guide-list">
        {GUIDES.map((g) => (
          <li key={g.id} className="guide-item">
            <h2><Link to={`/guides/${g.id}`}>{g.title}</Link></h2>
            <p>{g.summary}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
