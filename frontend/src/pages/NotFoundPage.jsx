import { Link } from 'react-router-dom';

export default function NotFoundPage() {
  return (
    <div className="wrap section">
      <h1>Page not found</h1>
      <p>That URL does not exist on India TDS and TCS Rates API.</p>
      <p>
        <Link to="/">Return home</Link>
      </p>
    </div>
  );
}
