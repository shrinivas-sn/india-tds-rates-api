'use strict';

const fs = require('node:fs');
const path = require('node:path');
const express = require('express');
const cors = require('cors');
const { rateLimit } = require('express-rate-limit');
const { ApiError, SOURCE_NAME, createPortsService } = require('./ports-service');

const NAME = 'India TDS and TCS Rates API';
const ENDPOINTS = [
  'GET /health',
  'GET /v1/ports[?coast=east|west]',
  'GET /v1/traffic[?port=&from=&to=]',
  'GET /v1/traffic/latest',
  'GET /v1/ranking[?year=2024-25]',
  'GET /v1/turnaround[?port=&from=&to=]',
  'GET /v1/pre-berthing[?port=&from=&to=]',
  'GET /v1/employment[?port=&year=]',
  'GET /v1/meta',
];

const distDir = path.resolve(__dirname, '..', '..', 'frontend', 'dist');
const PAGES = ['/', '/docs', '/playground', '/guides', '/status', '/about'];

function createApp(options = {}) {
  const app = express();
  const service = options.service ?? createPortsService(options);
  const { meta } = service;

  app.set('trust proxy', options.trustProxy ?? 1);
  app.disable('x-powered-by');
  app.use(
    cors({
      origin: '*',
      methods: ['GET', 'HEAD', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Accept'],
    }),
  );

  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  const limiter =
    options.rateLimit !== false
      ? rateLimit({
          windowMs: 15 * 60 * 1000,
          limit: options.rateLimitMax ?? 100,
          standardHeaders: false,
          legacyHeaders: false,
          handler: (req, res) =>
            res.status(429).json({
              success: false,
              error: {
                code: 'RATE_LIMITED',
                message: 'Too many requests. Limit is 100 requests per 15 minutes per IP address on each server instance.',
              },
            }),
        })
      : (req, res, next) => next();

  const sendOk = (res, data, extraMeta = {}) => {
    res.status(200).json({
      success: true,
      data,
      meta: {
        ...extraMeta,
        attribution: meta.attribution,
        source: SOURCE_NAME,
        source_url: meta.source_url,
        license: meta.license,
        latest_fetched_at: meta.latest_fetched_at,
      },
    });
  };

  const handleInfo = (req, res) => {
    if (req.path === '/health') {
      res.setHeader('Cache-Control', 'no-store');
    }
    sendOk(res, {
      name: NAME,
      description: "Free, keyless REST API for annual cargo traffic, vessel turnaround time, pre-berthing detention, and workforce across India's 12 major ports from official MoPSW tables.",
      counts: meta.counts,
      coverage: meta.availability,
      endpoints: ENDPOINTS,
      rate_limit: '100 requests per 15 minutes per IP address on each server instance',
      status: 'operational',
    });
  };

  if (fs.existsSync(distDir)) {
    app.use(express.static(distDir, { index: false }));
    const sendPage = (file) => (req, res, next) =>
      req.accepts(['json', 'html']) === 'html' ? res.sendFile(path.join(distDir, file)) : next();
    for (const page of PAGES) {
      app.get(page, sendPage(page === '/' ? 'index.html' : `${page.slice(1)}/index.html`));
    }
    app.get('/guides/:slug', (req, res, next) =>
      req.accepts(['json', 'html']) === 'html' &&
      /^[a-z0-9-]+$/.test(req.params.slug) &&
      fs.existsSync(path.join(distDir, 'guides', req.params.slug, 'index.html'))
        ? res.sendFile(path.join(distDir, 'guides', req.params.slug, 'index.html'))
        : next(),
    );
  }

  app.get('/', limiter, handleInfo);
  app.get('/health', limiter, handleInfo);

  const v1 = express.Router();
  v1.use(limiter);
  const cached = (res) => res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=3600');

  const routeMap = [
    ['/ports', (q) => service.listPorts(q)],
    ['/traffic/latest', () => service.getLatestTraffic()],
    ['/traffic', (q) => service.getTraffic(q)],
    ['/ranking', (q) => service.getRanking(q)],
    ['/turnaround', (q) => service.getTurnaround(q)],
    ['/pre-berthing', (q) => service.getPreBerthing(q)],
    ['/employment', (q) => service.getEmployment(q)],
  ];

  for (const [route, fn] of routeMap) {
    v1.get(route, (req, res) => {
      const { rows, meta: filters } = fn(req.query);
      cached(res);
      sendOk(res, rows, { count: rows.length, ...filters });
    });
  }

  v1.get('/meta', (req, res) => {
    cached(res);
    sendOk(res, meta, { count: 1 });
  });

  v1.use((req, res) => {
    res.status(404).json({
      success: false,
      error: { code: 'NOT_FOUND', message: `Endpoint not found: ${req.method} /v1${req.path}` },
    });
  });

  app.use('/v1', v1);

  app.use((req, res) => {
    if (req.accepts(['json', 'html']) === 'html' && !req.path.startsWith('/v1/') && fs.existsSync(path.join(distDir, '404.html'))) {
      return res.status(404).sendFile(path.join(distDir, '404.html'));
    }
    return res.status(404).json({
      success: false,
      error: { code: 'NOT_FOUND', message: `Route not found: ${req.method} ${req.path}` },
    });
  });

  app.use((err, req, res, next) => { // eslint-disable-line no-unused-vars
    if (err instanceof ApiError) {
      return res.status(err.status).json({
        success: false,
        error: { code: err.code, message: err.message, ...err.extra },
      });
    }
    if (err instanceof URIError || err?.status === 400) {
      return res.status(400).json({
        success: false,
        error: { code: 'INVALID_PARAM', message: 'Malformed URL parameter encoding.' },
      });
    }
    if (!options.quiet) console.error(err);
    return res.status(500).json({
      success: false,
      error: { code: 'INTERNAL_ERROR', message: 'An unexpected internal server error occurred.' },
    });
  });

  return { app, service };
}

module.exports = { createApp };
