import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createApp } from '../src/app.js';
import pool from '../src/config/db.js';

let server;
let baseUrl;

test.before(async () => {
  const app = createApp();
  server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address();
  baseUrl = `http://127.0.0.1:${addr.port}`;
});

test.after(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  await pool.end().catch(() => {});
});

test('HTTP Security Headers: CSP Level 3, X-Frame-Options, nosniff, COOP, CORP, no X-Powered-By', async () => {
  const res = await fetch(`${baseUrl}/api/not-found-check`);
  assert.equal(res.status, 404);
  assert.equal(res.headers.get('x-powered-by'), null);
  assert.equal(res.headers.get('x-frame-options'), 'DENY');
  assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
  assert.equal(res.headers.get('cross-origin-opener-policy'), 'same-origin');
  assert.equal(res.headers.get('cross-origin-resource-policy'), 'same-origin');

  const csp = res.headers.get('content-security-policy') || '';
  assert.ok(csp.includes("script-src 'self'"));
  assert.ok(csp.includes("style-src-elem 'self' https://fonts.googleapis.com"));
  assert.ok(csp.includes("frame-ancestors 'none'"));
  assert.ok(csp.includes("object-src 'none'"));
});

test('Sensitive path probing (/.env, /package.json, /wp-admin, /dump.sql) blocked with 404', async () => {
  for (const probe of ['/.env', '/.git/config', '/package.json', '/wp-admin', '/backup.sql']) {
    const res = await fetch(`${baseUrl}${probe}`);
    assert.equal(res.status, 404, `Expected 404 for ${probe}`);
  }
});

test('CSRF protection rejects POST without X-Requested-With or with cross-site Sec-Fetch-Site', async () => {
  const resNoHeader = await fetch(`${baseUrl}/api/kelola-pwk/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: 'admin', password: 'wrong' }),
  });
  assert.equal(resNoHeader.status, 403);

  const resCrossSite = await fetch(`${baseUrl}/api/kelola-pwk/auth/login`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Requested-With': 'XMLHttpRequest',
      'Sec-Fetch-Site': 'cross-site',
    },
    body: JSON.stringify({ username: 'admin', password: 'wrong' }),
  });
  assert.equal(resCrossSite.status, 403);
});

test('Admin endpoints reject unauthenticated access with 401 and no-store headers', async () => {
  for (const path of ['/api/kelola-pwk/opd', '/api/kelola-pwk/backup/list', '/api/kelola-pwk/admins']) {
    const res = await fetch(`${baseUrl}${path}`);
    assert.equal(res.status, 401, `Expected 401 for ${path}`);
    assert.ok((res.headers.get('cache-control') || '').includes('no-store'));
    assert.ok((res.headers.get('x-robots-tag') || '').includes('noindex'));
  }

  const dlRes = await fetch(`${baseUrl}/api/kelola-pwk/backup/download`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Requested-With': 'XMLHttpRequest',
    },
    body: JSON.stringify({}),
  });
  assert.equal(dlRes.status, 401);
  assert.ok((dlRes.headers.get('cache-control') || '').includes('no-store'));

  const regRes = await fetch(`${baseUrl}/api/kelola-pwk/auth/register`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Requested-With': 'XMLHttpRequest',
    },
    body: JSON.stringify({
      namaLengkap: 'Tester',
      username: 'tester@purwakartakab.go.id',
      password: 'PasswordKuat#2026',
      inviteCode: 'invalid',
    }),
  });
  assert.equal(regRes.status, 403);
});

test('Malformed JSON returns clean 400 without leaking stack trace', async () => {
  const res = await fetch(`${baseUrl}/api/kelola-pwk/auth/login`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Requested-With': 'XMLHttpRequest',
    },
    body: '{bad-json',
  });
  assert.equal(res.status, 400);
  const body = await res.json();
  assert.equal(body.ok, false);
  assert.equal(typeof body.stack, 'undefined');
});
