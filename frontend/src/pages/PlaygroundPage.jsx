import { useState } from 'react';
import CodeSnippet from '../components/CodeSnippet';
import CustomSelect from '../components/CustomSelect';
import JsonViewer from '../components/JsonViewer';
import snapshot from '../generated/snapshot.json';

const PRESETS = [
  ['Ranking 2024-25', '/v1/ranking?year=2024-25'],
  ['Paradip 2020-25', '/v1/traffic?port=paradip&from=2020&to=2025'],
  ['Kandla alias', '/v1/traffic?port=kandla&from=2022&to=2025'],
  ['Latest all ports', '/v1/traffic/latest'],
  ['Turnaround Kolkata', '/v1/turnaround?port=kolkata&from=2015'],
  ['Pre-berthing all', '/v1/pre-berthing?port=all-ports'],
  ['Employment 2020', '/v1/employment?year=2020'],
];

const PORT_OPTIONS = [
  { value: '', label: 'All ports' },
  ...snapshot.ports.map((p) => ({ value: p.slug, label: `${p.short_name} (${p.coast})` })),
];

export default function PlaygroundPage({ origin }) {
  const [endpoint, setEndpoint] = useState('/v1/ranking');
  const [port, setPort] = useState('paradip');
  const [year, setYear] = useState('2024-25');
  const [fromYear, setFromYear] = useState('2020');
  const [toYear, setToYear] = useState('2025');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [response, setResponse] = useState(null);
  const [lastPath, setLastPath] = useState('/v1/ranking?year=2024-25');

  function buildPath() {
    const params = new URLSearchParams();
    if (endpoint === '/v1/ranking') {
      if (year) params.set('year', year);
    } else if (endpoint === '/v1/traffic' || endpoint === '/v1/turnaround' || endpoint === '/v1/pre-berthing') {
      if (port) params.set('port', port);
      if (fromYear) params.set('from', fromYear);
      if (toYear) params.set('to', toYear);
    } else if (endpoint === '/v1/employment') {
      if (port) params.set('port', port);
      if (year) params.set('year', year.slice(0, 4));
    }
    const qs = params.toString();
    return qs ? `${endpoint}?${qs}` : endpoint;
  }

  async function runQuery(path) {
    setLoading(true);
    setError(null);
    setLastPath(path);
    try {
      const res = await fetch(path, { headers: { Accept: 'application/json' } });
      const data = await res.json();
      setResponse(data);
      if (!res.ok) setError(`HTTP ${res.status}: ${data?.error?.message || 'Request failed'}`);
    } catch (err) {
      setError(`Network error: ${err.message}`);
      setResponse(null);
    } finally {
      setLoading(false);
    }
  }

  const currentPath = buildPath();

  return (
    <div className="wrap section">
      <div className="measure">
        <h1>API playground</h1>
        <p>Run real GET requests against this deployment and inspect the JSON envelope returned by the backend.</p>
      </div>

      <div className="preset-list" aria-label="Quick presets">
        {PRESETS.map(([label, path]) => (
          <button
            key={path}
            type="button"
            className="button button--secondary"
            onClick={() => runQuery(path)}
            disabled={loading}
          >
            {label}
          </button>
        ))}
      </div>

      <form
        className="form-grid"
        onSubmit={(e) => {
          e.preventDefault();
          runQuery(currentPath);
        }}
      >
        <CustomSelect
          id="pg-endpoint"
          label="Endpoint"
          value={endpoint}
          onChange={setEndpoint}
          options={[
            { value: '/v1/ranking', label: '/v1/ranking' },
            { value: '/v1/traffic', label: '/v1/traffic' },
            { value: '/v1/traffic/latest', label: '/v1/traffic/latest' },
            { value: '/v1/ports', label: '/v1/ports' },
            { value: '/v1/turnaround', label: '/v1/turnaround' },
            { value: '/v1/pre-berthing', label: '/v1/pre-berthing' },
            { value: '/v1/employment', label: '/v1/employment' },
            { value: '/v1/meta', label: '/v1/meta' },
          ]}
        />

        {(endpoint === '/v1/traffic' || endpoint === '/v1/turnaround' || endpoint === '/v1/pre-berthing' || endpoint === '/v1/employment') && (
          <CustomSelect id="pg-port" label="Port" value={port} onChange={setPort} options={PORT_OPTIONS} />
        )}

        {(endpoint === '/v1/ranking' || endpoint === '/v1/employment') && (
          <label className="field" htmlFor="pg-year">
            <span>Year</span>
            <input id="pg-year" value={year} onChange={(e) => setYear(e.target.value)} placeholder="2024-25" />
          </label>
        )}

        {(endpoint === '/v1/traffic' || endpoint === '/v1/turnaround' || endpoint === '/v1/pre-berthing') && (
          <>
            <label className="field" htmlFor="pg-from">
              <span>From year</span>
              <input id="pg-from" value={fromYear} onChange={(e) => setFromYear(e.target.value)} placeholder="2020" />
            </label>
            <label className="field" htmlFor="pg-to">
              <span>To year</span>
              <input id="pg-to" value={toYear} onChange={(e) => setToYear(e.target.value)} placeholder="2025" />
            </label>
          </>
        )}

        <button type="submit" className="button" disabled={loading}>
          {loading ? 'Loading...' : 'Send request'}
        </button>
      </form>

      <CodeSnippet label="curl" text={`curl "${origin}${lastPath}"`} />

      {error && <p className="notice notice--error" role="alert">{error}</p>}
      {response && <JsonViewer label={`Response (${lastPath})`} data={response} />}
    </div>
  );
}
