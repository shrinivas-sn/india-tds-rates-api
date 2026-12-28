import { withMoreApis } from './more-apis.mjs';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { API_ENDPOINTS } from '../src/content/apiReference.js';
import { ATTRIBUTION, SITE_NAME } from '../src/content/site.js';

const CONTENT_DIR = join(dirname(fileURLToPath(import.meta.url)), '..', 'src', 'content');
const IDENTITY = JSON.parse(readFileSync(join(CONTENT_DIR, 'identity.json'), 'utf8'));
const MANIFEST = JSON.parse(readFileSync(join(CONTENT_DIR, '..', '..', '..', 'api.json'), 'utf8'));
const DATA_DATE = JSON.parse(readFileSync(join(CONTENT_DIR, '..', '..', '..', 'data', 'meta.json'), 'utf8')).latest_fetched_at.slice(0, 10);

export function buildLlmsTxt(...args) {
  return withMoreApis(baseLlmsTxt(...args));
}

function baseLlmsTxt(siteUrl) {
  const lines = [
    `# ${SITE_NAME}`,
    '',
    '> Free, keyless JSON REST API for TDS and TCS rates, limits and payers under India\'s Income-tax Act 2025, with the Finance Act 2026 changes applied. Not tax advice; later notifications may exist.',
    '',
    `Base URL: ${siteUrl}`,
    `Attribution: ${ATTRIBUTION}`,
    '',
    '## Endpoints',
    ...API_ENDPOINTS.map((ep) => `- \`${ep.method} ${ep.path}\` — ${ep.summary}`),
    '',
    '## Example requests',
    ...MANIFEST.routes.filter((r) => r.kind === 'api').map((r) => `- ${siteUrl}${r.path}`),
    '',
    '## Not provided',
    ...MANIFEST.not_provided.map((item) => `- ${item}`),
    '',
    '## Machine-Readable Specs',
    `- OpenAPI 3.1: ${siteUrl}/openapi.json`,
    `- Full Agent Reference: ${siteUrl}/llms-full.txt`,
    `- Sitemap: ${siteUrl}/sitemap.xml`,
    '',
    '## About',
    `- About and contact: ${siteUrl}/about`,
    `- Maintainer: ${IDENTITY.person.name} (${IDENTITY.person.url})`,
    `- Source code: ${IDENTITY.project.repo}`,
    '',
  ];
  return lines.join('\n');
}

export function buildLlmsFullTxt(siteUrl) {
  const sections = API_ENDPOINTS.map(
    (ep) =>
      `### ${ep.method} ${ep.path}\n${ep.summary}\nParameters: ${ep.params.map((p) => `${p.name}${p.required ? ' (required)' : ''}: ${p.about}`).join('; ') || 'none'}\n\n\`\`\`bash\ncurl -s "${siteUrl}${ep.example}"\n\`\`\``,
  );
  return [buildLlmsTxt(siteUrl), '## Detailed Reference', ...sections, ''].join('\n\n');
}

export function buildOpenApiSpec(siteUrl) {
  const paths = {};
  for (const ep of API_ENDPOINTS) {
    paths[ep.path] = {
      get: {
        summary: ep.summary,
        ...(ep.params?.length
          ? {
              parameters: ep.params.map((p) => ({ name: p.name, in: p.in, required: p.required, description: p.about, schema: { type: 'string' }, ...(p.sample ? { example: p.sample } : {}) })),
            }
          : {}),
        responses: {
          200: { description: 'Successful JSON envelope `{ success: true, data, meta }`' },
          400: { description: 'Validation error (`INVALID_PARAM` / `MISSING_PARAM` / `UNKNOWN_PARAM`)' },
          404: { description: 'Unknown row, section, payee or serial; the reply names valid or closest values' },
          429: { description: 'Rate limit exceeded (`RATE_LIMITED`)' },
        },
      },
    };
  }
  return {
    openapi: '3.1.0',
    info: {
      title: SITE_NAME,
      version: '1.0.0',
      description: 'TDS and TCS rates and thresholds from sections 393 and 394 of the Income-tax Act 2025, as amended by the Finance Act 2026. Not tax advice.',
      contact: {
        name: IDENTITY.person.name,
        url: `${siteUrl}/about#contact`,
        email: IDENTITY.contact.primaryEmail,
      },
    },
    servers: [{ url: siteUrl }],
    paths,
  };
}

export function buildSitemapXml(siteUrl, routes) {
  const urls = routes
    .map(
      (r) =>
        `  <url>\n    <loc>${siteUrl}${r === '/' ? '/' : r}</loc>\n    <lastmod>${DATA_DATE}</lastmod>\n    <changefreq>monthly</changefreq>\n    <priority>${r === '/' ? '1.0' : '0.8'}</priority>\n  </url>`,
    )
    .join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
}

export function writeSeoAndGeoFiles(distDir, siteUrl, routes) {
  writeFileSync(join(distDir, 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${siteUrl}/sitemap.xml\n`, 'utf8');
  writeFileSync(join(distDir, 'sitemap.xml'), buildSitemapXml(siteUrl, routes), 'utf8');
  writeFileSync(join(distDir, 'llms.txt'), buildLlmsTxt(siteUrl), 'utf8');
  writeFileSync(join(distDir, 'llms-full.txt'), buildLlmsFullTxt(siteUrl), 'utf8');
  writeFileSync(join(distDir, 'openapi.json'), `${JSON.stringify(buildOpenApiSpec(siteUrl), null, 2)}\n`, 'utf8');
}
