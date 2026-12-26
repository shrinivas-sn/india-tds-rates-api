import { NavLink } from 'react-router-dom';

const LINKS = [
  ['/', 'Home'],
  ['/docs', 'Docs'],
  ['/playground', 'Playground'],
  ['/guides', 'Guides'],
  ['/status', 'Status'],
  ['/about', 'About'],
];

export default function Header() {
  return (
    <header className="site-header">
      <div className="wrap site-header__row">
        <NavLink to="/" className="brand">
          <span className="brand-dot" aria-hidden="true" />
          India TDS and TCS Rates API
        </NavLink>
        <nav aria-label="Primary">
          <ul className="site-nav">
            {LINKS.map(([to, label]) => (
              <li key={to}>
                <NavLink to={to} end={to === '/'}>
                  {label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </header>
  );
}
