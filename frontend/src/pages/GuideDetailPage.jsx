import { Link, useParams } from 'react-router-dom';
import CodeSnippet from '../components/CodeSnippet';
import { GUIDES } from '../content/guidesData';
import NotFoundPage from './NotFoundPage';

export default function GuideDetailPage({ origin }) {
  const { slug } = useParams();
  const guide = GUIDES.find((g) => g.id === slug);
  if (!guide) return <NotFoundPage />;

  return (
    <article className="wrap section measure">
      <p style={{ fontSize: '0.9rem' }}>
        <Link to="/guides">&larr; All guides</Link>
      </p>
      <h1>{guide.title}</h1>
      <p className="muted" style={{ fontSize: '0.9rem' }}>Last updated: {guide.modified}</p>
      <p className="lede">{guide.summary}</p>
      {guide.sections.map((s) => (
        <section key={s.heading} style={{ marginTop: '1.35rem' }}>
          <h2>{s.heading}</h2>
          <p>{s.body}</p>
        </section>
      ))}
      <section style={{ marginTop: '1.35rem' }}>
        <h2>Try this query</h2>
        <CodeSnippet label="curl" text={`curl "${origin}${guide.sample}"`} />
      </section>
    </article>
  );
}
