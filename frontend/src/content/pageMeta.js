import { GUIDES } from './guidesData.js';
import { SITE_NAME } from './site.js';

const PAGES = {
  '/': {
    title: `${SITE_NAME} — Keyless Indian Port Data`,
    description: "Free, keyless REST API for cargo traffic, turnaround time, pre-berthing detention, and workforce across India's 12 major ports.",
  },
  '/docs': {
    title: `API Docs | ${SITE_NAME}`,
    description: 'Endpoint reference, query parameters, error codes, response envelope, and live curl examples for India TDS and TCS Rates API.',
  },
  '/playground': {
    title: `API Playground | ${SITE_NAME}`,
    description: 'Try live GET requests against India TDS and TCS Rates API for traffic, rankings, turnaround time, and employment.',
  },
  '/guides': {
    title: `Guides | ${SITE_NAME}`,
    description: 'Practical guides for ranking India major ports, querying legacy aliases, and interpreting turnaround and detention metrics.',
  },
  '/status': {
    title: `Status & Coverage | ${SITE_NAME}`,
    description: 'Per-port dataset coverage, data.gov.in resource UUIDs, update dates, and reconciliation caveats for all 12 major ports.',
  },
  '/about': {
    title: `About & Contact | ${SITE_NAME}`,
    description: 'Why India TDS and TCS Rates API exists, its official MoPSW source licence, maintainer details, and contact options.',
  },
  '/404': {
    title: `Page Not Found | ${SITE_NAME}`,
    description: 'The requested page does not exist on India TDS and TCS Rates API.',
  },
};

export function metaForPath(route) {
  if (PAGES[route]) return PAGES[route];
  if (route.startsWith('/guides/')) {
    const id = route.slice('/guides/'.length);
    const guide = GUIDES.find((g) => g.id === id);
    if (guide) {
      const shortTitles = {
        'india-major-ports-rankings-2024-25': 'Rank India Major Ports (FY 2024-25) | Major Ports API',
        'compare-overseas-coastal-cargo': 'Overseas vs Coastal Cargo (1950-2025) | Major Ports API',
        'turnaround-and-pre-berthing-metrics': 'Port Turnaround & Detention Metrics | Major Ports API',
      };
      return {
        title: shortTitles[id] || `${guide.title.slice(0, 42)} | Major Ports API`,
        description: guide.summary,
        guide,
      };
    }
  }
  return PAGES['/404'];
}
