import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const DATA = join(ROOT, 'data');
const OUT_DIR = join(ROOT, 'frontend', 'src', 'generated');

const read = (name) => JSON.parse(readFileSync(join(DATA, name), 'utf8'));

const ports = read('ports.json');
const traffic = read('traffic.json');
const meta = read('meta.json');

const latest2024 = traffic
  .filter((r) => r.year === '2024-25')
  .map((r) => {
    const p = ports.find((x) => x.slug === r.port);
    return {
      port: r.port,
      short_name: p?.short_name ?? r.port,
      state: p?.state ?? '',
      coast: p?.coast ?? '',
      year: r.year,
      overseas_total: r.overseas_total,
      coastal_total: r.coastal_total,
      total_traffic: r.total_traffic,
    };
  })
  .sort((a, b) => b.total_traffic - a.total_traffic);

const paradipSeries = traffic
  .filter((r) => r.port === 'paradip' && r.start_year >= 2005)
  .map((r) => ({ year: r.year, total: r.total_traffic, overseas: r.overseas_total, coastal: r.coastal_total }));

mkdirSync(OUT_DIR, { recursive: true });
writeFileSync(
  join(OUT_DIR, 'snapshot.json'),
  `${JSON.stringify({ meta, ports, latest2024, paradipSeries }, null, 2)}\n`,
  'utf8',
);
console.log(`[snapshot] wrote ${ports.length} ports, ${latest2024.length} 2024-25 rows`);
