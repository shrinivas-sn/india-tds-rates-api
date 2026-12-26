import { GUIDES } from './guidesData.js';
import { SITE_NAME } from './site.js';

const PAGES = {
  '/': {
    title: 'TDS and TCS Rates API | Income-tax Act 2025',
    description: 'Free, keyless JSON API for TDS and TCS rates, limits and payers under the Income-tax Act 2025, with the Finance Act 2026 changes applied.',
  },
  '/docs': {
    title: `API Docs | ${SITE_NAME}`,
    description: 'Routes, parameters, error codes and curl examples for looking up section 393 TDS rows and section 394 TCS rows as JSON.',
  },
  '/playground': {
    title: `API Playground | ${SITE_NAME}`,
    description: 'Send live requests for TDS and TCS rates in your browser and read the JSON reply. No key or signup is needed.',
  },
  '/guides': {
    title: `Guides | ${SITE_NAME}`,
    description: 'Answers on what replaced section 194C, the TDS rate on rent, and the TCS rates from 1 April 2026, with code you can run.',
  },
  '/status': {
    title: `Status and Coverage | ${SITE_NAME}`,
    description: 'Which tables of sections 393 and 394 are covered, the Gazette files behind them with SHA-256, and each 2026 change with its start date.',
  },
  '/about': {
    title: `About and Contact | ${SITE_NAME}`,
    description: 'Why this TDS and TCS rates API exists, how the Gazette tables become JSON, what it leaves out, and how to report a wrong value.',
  },
  '/404': {
    title: `Page Not Found | ${SITE_NAME}`,
    description: `The requested page does not exist on ${SITE_NAME}.`,
  },
};

export function metaForPath(route) {
  if (PAGES[route]) return PAGES[route];
  const guide = GUIDES.find((g) => `/guides/${g.id}` === route);
  return guide ? { title: `${guide.shortTitle} | TDS Rates API`, description: guide.summary, guide } : PAGES['/404'];
}
