import { useState } from 'react';
import CodeSnippet from '../components/CodeSnippet';
import CustomSelect from '../components/CustomSelect';
import JsonViewer from '../components/JsonViewer';
import { API_ENDPOINTS } from '../content/apiReference';

const PRESETS = [
  ['Contractors', '/v1/tds/393-1-6-i'],
  ['Business perquisites', '/v1/tds/393-1-8-iv'],
  ['Payments to non-residents', '/v1/tds?payee=non-resident'],
  ['No-deduction cases', '/v1/tds?section=393(4)'],
  ['Overseas tour TCS', '/v1/tcs?serial=8'],
  ['2026 changes', '/v1/changes'],
];
const STARTING_VALUES = { 'tds-id': { id: '393-1-2-ii' }, search: { q: 'rent' } };

export default function PlaygroundPage({ origin }) {
  const [endpointId, setEndpointId] = useState('search');
  const [values, setValues] = useState(STARTING_VALUES.search);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [response, setResponse] = useState(null);
  const [lastPath, setLastPath] = useState('/v1/search?q=rent');

  const endpoint = API_ENDPOINTS.find((ep) => ep.id === endpointId);

  function buildPath() {
    const query = new URLSearchParams();
    let path = endpoint.path;
    for (const p of endpoint.params) {
      const value = (values[p.name] ?? '').trim();
      if (p.in === 'path') path = path.replace(`{${p.name}}`, encodeURIComponent(value || p.sample));
      else if (value) query.set(p.name, value);
    }
    return query.size ? `${path}?${query}` : path;
  }

  async function run(path) {
    setLoading(true);
    setError(null);
    setLastPath(path);
    try {
      const res = await fetch(path, { headers: { Accept: 'application/json' } });
      const body = await res.json();
      setResponse(body);
      if (!res.ok) setError(`HTTP ${res.status}: ${body?.error?.message || 'Request failed'}`);
    } catch (err) {
      setError(`Network error: ${err.message}`);
      setResponse(null);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="wrap section">
      <h1>API playground</h1>
      <p className="measure">Send a real request to this site and read the reply. Pick a ready one, or build your own.</p>

      <div className="tabs tabs--wrap" role="group" aria-label="Ready requests">
        {PRESETS.map(([label, path]) => (
          <button key={path} type="button" onClick={() => run(path)} disabled={loading}>{label}</button>
        ))}
      </div>

      <form className="form-grid" onSubmit={(e) => { e.preventDefault(); run(buildPath()); }}>
        <CustomSelect
          id="pg-endpoint"
          label="Route"
          value={endpointId}
          onChange={(id) => { setEndpointId(id); setValues(STARTING_VALUES[id] ?? {}); }}
          options={API_ENDPOINTS.map((ep) => ({ value: ep.id, label: ep.path }))}
        />
        {endpoint.params.map((p) => (
          <label key={p.name} className="field" htmlFor={`pg-${p.name}`}>
            <span>{p.name}{p.required ? ' (required)' : ''}</span>
            <input
              id={`pg-${p.name}`}
              value={values[p.name] ?? ''}
              onChange={(e) => setValues({ ...values, [p.name]: e.target.value })}
              title={p.about}
            />
          </label>
        ))}
        <button type="submit" className="button" disabled={loading}>{loading ? 'Loading' : 'Send request'}</button>
      </form>

      <CodeSnippet label="curl" text={`curl "${origin}${lastPath}"`} />
      {error && <p className="notice notice--error" role="alert">{error}</p>}
      {response && <JsonViewer label={`Response: ${lastPath}`} data={response} />}
    </div>
  );
}
