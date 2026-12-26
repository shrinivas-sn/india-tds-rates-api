export default function StatusBadge({ tone = 'ok', children }) {
  const cls = tone === 'warn' ? 'badge badge--warn' : tone === 'muted' ? 'badge badge--muted' : 'badge badge--ok';
  return <span className={cls}>{children}</span>;
}
