import CodeSnippet from '../components/CodeSnippet';
import { API_ENDPOINTS, ERROR_CODES } from '../content/apiReference';

const FIELDS = [
  ['rates', 'A list. Each item has type, percent and applies_to. When type is rates_in_force, percent is null.'],
  ['thresholds', 'A list of rupee limits, each with what it applies to. Empty when the row has none.'],
  ['threshold_rule', 'How to test the limit: exceeds, equal_or_exceeds, excess_only, none, as_applicable, see_note, not_specified or none_printed.'],
  ['plain_note', 'Our own explanation. Every other text field is from the Act.'],
  ['no_deduction_cases', 'Cases in section 393(4) where the row does not apply.'],
  ['rates_as_first_enacted', 'TCS only: the rate printed in August 2025, before the Finance Act 2026.'],
];

export default function DocsPage({ origin }) {
  return (
    <div className="wrap section docs">
      <nav className="docs__nav" aria-label="Routes">
        <ul>
          {API_ENDPOINTS.map((ep) => <li key={ep.id}><a href={`#${ep.id}`}>{ep.path}</a></li>)}
          <li><a href="#fields">Fields</a></li>
          <li><a href="#errors">Errors</a></li>
        </ul>
      </nav>
      <div className="docs__main">
        <h1>API documentation</h1>
        <p>
          Base URL: <code>{origin}</code>. Every route answers <code>GET</code> with no key and allows any origin. The
          limit is 100 requests per 15 minutes per IP address on each server instance.
        </p>
        <p>
          A good reply is <code>{'{ "success": true, "data": ..., "meta": { ... } }'}</code>. An error is{' '}
          <code>{'{ "success": false, "error": { "code", "message" } }'}</code>.
        </p>

        {API_ENDPOINTS.map((ep) => (
          <section key={ep.id} id={ep.id} className="endpoint">
            <h2><code>{`${ep.method} ${ep.path}`}</code></h2>
            <p>{ep.summary}</p>
            {ep.params.length > 0 && (
              <dl className="facts">
                {ep.params.map((p) => (
                  <div key={p.name}><dt><code>{p.name}</code>{p.required ? ' required' : ''}</dt><dd>{p.about}</dd></div>
                ))}
              </dl>
            )}
            <CodeSnippet label="Example" text={`curl "${origin}${ep.example}"`} />
          </section>
        ))}

        <section id="fields" className="endpoint">
          <h2>Fields to know</h2>
          <dl className="facts">
            {FIELDS.map(([name, about]) => <div key={name}><dt><code>{name}</code></dt><dd>{about}</dd></div>)}
          </dl>
        </section>

        <section id="errors" className="endpoint">
          <h2>Errors</h2>
          <dl className="facts">
            {ERROR_CODES.map(([status, code, about]) => <div key={code}><dt>{status} <code>{code}</code></dt><dd>{about}</dd></div>)}
          </dl>
        </section>
      </div>
    </div>
  );
}
