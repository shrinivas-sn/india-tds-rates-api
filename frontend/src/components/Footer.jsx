import { Link } from 'react-router-dom';
import identity from '../content/identity.json';
import { ACT_URL, FINANCE_ACT_URL } from '../content/site';

export default function Footer() {
  const { person, project } = identity;
  return (
    <footer className="site-footer">
      <div className="wrap footer-grid">
        <div className="footer-meta">
          <p className="footer-byline">
            Built by <a href={person.url} rel="noopener noreferrer">{person.name}</a>
          </p>
          <p>
            {'Source: Gazette of India, '}
            <a href={ACT_URL} target="_blank" rel="noopener noreferrer">Income-tax Act 2025</a>
            {' and '}
            <a href={FINANCE_ACT_URL} target="_blank" rel="noopener noreferrer">Finance Act 2026</a>
            . Not tax advice.
          </p>
        </div>
        <nav className="footer-links" aria-label="Footer">
          <Link to="/about">About &amp; contact</Link>
          <a href={project.repo} target="_blank" rel="noopener noreferrer">GitHub</a>
        </nav>
      </div>
    </footer>
  );
}
