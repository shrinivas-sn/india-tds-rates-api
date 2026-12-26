import { Link, NavLink } from 'react-router-dom';

const LINKS = [['/docs', 'Docs'], ['/playground', 'Playground'], ['/guides', 'Guides'], ['/status', 'Status'], ['/about', 'About']];

export default function Header() {
  return (
    <header className="site-header">
      <div className="wrap site-header__row">
        <Link to="/" className="brand">India TDS and TCS Rates API</Link>
        <nav aria-label="Primary">
          <ul className="site-nav">
            {LINKS.map(([to, label]) => (
              <li key={to}><NavLink to={to}>{label}</NavLink></li>
            ))}
          </ul>
        </nav>
      </div>
    </header>
  );
}
