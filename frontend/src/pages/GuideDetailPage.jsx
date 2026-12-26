import { Link, useParams } from 'react-router-dom';
import CodeSnippet from '../components/CodeSnippet';
import { GUIDES } from '../content/guidesData';
import NotFoundPage from './NotFoundPage';

export default function GuideDetailPage({ origin }) {
  const { slug } = useParams();
  const guide = GUIDES.find((g) => g.id === slug);
  if (!guide) return <NotFoundPage />;

  return (
    <article className="wrap section">
      <div className="measure">
        <p><Link to="/guides">All guides</Link></p>
        <h1>{guide.title}</h1>
        <p className="lede">{guide.summary}</p>
        {guide.sections.map((s) => (
          <section key={s.heading} className="guide-section">
            <h2>{s.heading}</h2>
            <p>{s.body}</p>
            {s.code && (
              <>
                <CodeSnippet label="JavaScript" text={s.code.text.replaceAll('{origin}', origin)} />
                <CodeSnippet label="Output" text={s.code.output} />
              </>
            )}
          </section>
        ))}
        <section className="guide-section">
          <h2>Try it</h2>
          <CodeSnippet label="curl" text={`curl "${origin}${guide.sample}"`} />
          <p className="muted">{`Updated ${guide.modified}. Not tax advice; check for later notifications.`}</p>
        </section>
      </div>
    </article>
  );
}
