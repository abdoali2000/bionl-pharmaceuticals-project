import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { once } from 'node:events';

async function listen(handler) {
  const server = createServer(handler).listen(0, '127.0.0.1');
  await once(server, 'listening');
  return server;
}

let price = 123;
let unavailable = false;
const calls = [];
const api = await listen((req, res) => {
  calls.push({ path: req.url, cookie: req.headers.cookie });
  res.setHeader('Content-Type', 'application/json');
  if (unavailable) {
    res.writeHead(503).end('{}');
    return;
  }
  const product = { id: 'p', slug: 'probe', nameAr: 'Probe', nameEn: 'Probe',
    images: [], categories: [], relatedProducts: [], price };
  const title = 'Offer-' + price;
  const data = req.url.startsWith('/api/offers')
    ? [{ id: 'o', titleAr: title, titleEn: title }]
    : req.url === '/api/products/probe' ? product : [product];
  res.end(JSON.stringify({ success: true, data }));
});
process.env.SSR_API_BASE = 'http://127.0.0.1:' + api.address().port + '/api';
process.env.NG_ALLOWED_HOSTS = 'localhost,127.0.0.1';
let web;
try {
  const { reqHandler } = await import('./dist/frontend/server/server.mjs');
  web = await listen(reqHandler);
  async function page(path, token = '') {
    const response = await fetch('http://127.0.0.1:' + web.address().port + path, {
      headers: token ? { cookie: 'access_token=' + token } : {},
    });
    assert.equal(response.status, 200, path);
    assert.match(response.headers.get('cache-control') || '', /no-store/, path);
    const html = await response.text();
    if (token) assert.ok(!html.includes(token));
    assert.ok(!html.includes(process.env.SSR_API_BASE));
    return html.split('<body')[1].replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, '');
  }
  for (price of [123, 456]) {
    for (const path of ['/', '/products', '/products/probe', '/offers', '/about', '/contact']) {
      const body = await page(path, 'mock-session-one');
      assert.ok(body.includes('Offer-' + price), path + ' banner');
      if (path === '/offers') assert.ok(/<h2[^>]*>[^<]*Offer-/.test(body));
      if (path.startsWith('/products') || path === '/') {
        assert.ok(body.includes('Probe') && body.includes(String(price)), path + ' product');
        assert.ok(body.replaceAll('Offer-' + price, '').includes(String(price)), path + ' price');
      }
    }
    console.log('Public HTML refreshed at price', price);
  }
  assert.ok(calls.every(call => !call.cookie && !call.path.includes('/auth/')));
  calls.length = 0;
  for (const token of ['', 'mock-session-one', 'mock-session-two']) {
    for (const path of ['/admin/login', '/admin/dashboard', '/admin/orders/1']) {
      const body = await page(path, token);
      assert.ok(!body.includes('app-dashboard') && !body.includes('app-admin-layout'));
    }
  }
  assert.equal(calls.length, 0);
  unavailable = true;
  for (const path of ['/offers', '/products']) {
    const body = await page(path);
    assert.ok(body.includes('role="alert"') && !body.includes('class="offer-marquee"'), path);
  }
  console.log('Guest and two synthetic cookies isolated. API outage checks passed.');
} finally {
  web?.close();
  api.close();
}
