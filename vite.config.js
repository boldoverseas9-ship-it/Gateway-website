import fs from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig } from 'vite';
import { renderHeader, renderFooter } from './src/partials/layout.js';

const PAGES = {
  '/index.html': 'home',
  '/products/index.html': 'products',
  '/business/index.html': 'business',
  '/global-trade/index.html': 'global-trade',
  '/about/index.html': 'about',
  '/partnerships/index.html': 'partnerships',
  '/contact/index.html': 'contact',
  '/404.html': '404',
};

const KNOWN_ROUTES = new Set([
  '/',
  '/products/',
  '/business/',
  '/global-trade/',
  '/about/',
  '/partnerships/',
  '/contact/',
  '/404.html',
  '/index.html',
  ...Object.keys(PAGES),
]);

function normalizeExtensionless(rawUrl) {
  const url = rawUrl || '/';
  const [urlPath, ...rest] = url.split('?');
  if (
    urlPath !== '/' &&
    !urlPath.endsWith('/') &&
    !urlPath.includes('.') &&
    PAGES[`${urlPath}/index.html`]
  ) {
    return `${urlPath}/${rest.length ? '?' + rest.join('?') : ''}`;
  }
  return null;
}

function gatewayPartials() {
  return {
    name: 'gateway-partials',
    transformIndexHtml: {
      order: 'pre',
      handler(html, ctx) {
        const normalized = ctx.path.replaceAll('\\', '/');
        const key = PAGES[normalized]
          ? normalized
          : Object.keys(PAGES).find((p) => normalized.endsWith(p));
        const page = key ? PAGES[key] : '404';
        return html
          .replace('<!-- @header -->', renderHeader(page))
          .replace('<!-- @footer -->', renderFooter(page));
      },
    },
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const rewritten = normalizeExtensionless(req.url);
        if (rewritten) {
          req.url = rewritten;
          return next();
        }
        const urlPath = (req.url || '/').split('?')[0];
        if (
          req.method === 'GET' &&
          !KNOWN_ROUTES.has(urlPath) &&
          !urlPath.startsWith('/@') &&
          !urlPath.startsWith('/src/') &&
          !urlPath.startsWith('/node_modules/') &&
          !urlPath.includes('.')
        ) {
          const raw = fs.readFileSync(resolve(import.meta.dirname, '404.html'), 'utf8');
          const html = await server.transformIndexHtml('/404.html', raw);
          res.statusCode = 404;
          res.setHeader('Content-Type', 'text/html; charset=utf-8');
          res.end(html);
          return;
        }
        next();
      });
    },
    configurePreviewServer(server) {
      server.middlewares.use((req, res, next) => {
        const rewritten = normalizeExtensionless(req.url);
        if (rewritten) {
          req.url = rewritten;
          return next();
        }
        const urlPath = (req.url || '/').split('?')[0];
        if (
          req.method === 'GET' &&
          !KNOWN_ROUTES.has(urlPath) &&
          !urlPath.includes('.')
        ) {
          const notFoundPath = resolve(import.meta.dirname, 'dist/404.html');
          if (fs.existsSync(notFoundPath)) {
            res.statusCode = 404;
            res.setHeader('Content-Type', 'text/html; charset=utf-8');
            res.end(fs.readFileSync(notFoundPath));
            return;
          }
        }
        next();
      });
    },
  };
}

export default defineConfig({
  appType: 'mpa',
  plugins: [gatewayPartials()],
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 900,
    rollupOptions: {
      input: {
        home: resolve(import.meta.dirname, 'index.html'),
        products: resolve(import.meta.dirname, 'products/index.html'),
        business: resolve(import.meta.dirname, 'business/index.html'),
        'global-trade': resolve(import.meta.dirname, 'global-trade/index.html'),
        about: resolve(import.meta.dirname, 'about/index.html'),
        partnerships: resolve(import.meta.dirname, 'partnerships/index.html'),
        contact: resolve(import.meta.dirname, 'contact/index.html'),
        notfound: resolve(import.meta.dirname, '404.html'),
      },
    },
  },
});
