import CodeSnippet from '../components/CodeSnippet';
import { API_ENDPOINTS, ERROR_CODES } from '../content/apiReference';

export default function DocsPage({ origin }) {
  return (
    <div className="wrap section">
      <div className="measure">
        <h1>API documentation</h1>
        <p>
          Base URL: <code>{origin}</code>. All endpoints accept <code>GET</code> without authentication, allow cross-origin
          requests (<code>Access-Control-Allow-Origin: *</code>), and limit callers to 100 requests per 15 minutes per IP
          on each server instance.
        </p>
        <p>
          Success responses wrap rows in <code>{'{ "success": true, "data": [...], "meta": { "count": N, ... } }'}</code>.
          Error responses return <code>{'{ "success": false, "error": { "code": "...", "message": "..." } }'}</code>.
        </p>
      </div>

      {API_ENDPOINTS.map((ep) => (
        <section key={ep.id} id={ep.id} className="endpoint-card measure">
          <h2>
            <span className="verb">{ep.method}</span> <code>{ep.path}</code>
          </h2>
          <p>{ep.summary}</p>
          <p>
            <strong>Parameters:</strong> {ep.query}
          </p>
          <CodeSnippet label="Example" text={`curl "${origin}${ep.example}"`} />
        </section>
      ))}

      <section className="endpoint-card measure">
        <h2>Error codes</h2>
        <div className="table-scroll" role="region" aria-label="Error codes" tabIndex={0}>
          <table className="data-table">
            <thead>
              <tr>
                <th scope="col">HTTP</th>
                <th scope="col">Code</th>
                <th scope="col">Meaning</th>
              </tr>
            </thead>
            <tbody>
              {ERROR_CODES.map(([status, code, meaning]) => (
                <tr key={code}>
                  <td className="num">{status}</td>
                  <td><code>{code}</code></td>
                  <td>{meaning}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
