'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
const vm = require('node:vm');

const base = path.resolve(__dirname, '..');
const source = fs.readFileSync(path.join(base, 'short-link.js'), 'utf8');
const aliases = ['1', 'hi', '228', 'z', 'github', '7', 'rus'];

function visit(pathname, fetchImpl) {
  const redirects = [];
  const requests = [];
  const document = { referrer: 'https://example.test/', title: '', body: {} };
  vm.runInNewContext(source, {
    location: { pathname, hostname: 'portfolio.example.test', replace: (to) => redirects.push(to) },
    navigator: { language: 'ru' },
    screen: { width: 100, height: 200 },
    document,
    fetch: (url, init) => {
      requests.push({ url, init });
      return fetchImpl();
    },
    setTimeout: () => {},
    clearTimeout: () => {},
  });
  return { redirects, requests, document };
}

test('all aliases go home immediately even when analytics hangs', () => {
  for (const alias of aliases) {
    const result = visit('/' + alias + '/', () => new Promise(() => {}));
    assert.deepEqual(result.redirects, ['/']);
    assert.equal(new URL(result.requests[0].url).pathname, '/' + alias);
    assert.equal(result.requests[0].init.method, 'POST');
    assert.equal(result.requests[0].init.keepalive, true);
    assert.deepEqual(JSON.parse(result.requests[0].init.body), {
      domain: 'portfolio.example.test', language: 'ru', screen: '100x200', referrer: 'https://example.test/'
    });
  }
});

test('analytics failures cannot stop navigation', async () => {
  assert.deepEqual(visit('/z', () => { throw new Error('blocked'); }).redirects, ['/']);
  assert.deepEqual(visit('/z', () => Promise.reject(new Error('offline'))).redirects, ['/']);
});

test('unknown paths never send analytics or redirect', () => {
  const result = visit('/unknown', () => { throw new Error('unexpected analytics'); });
  assert.deepEqual(result.requests, []);
  assert.deepEqual(result.redirects, []);
  assert.equal(result.document.title, '404');
});

test('short-link pages include a visible home link without JavaScript', () => {
  for (const alias of aliases) {
    const html = fs.readFileSync(path.join(base, alias, 'index.html'), 'utf8');
    assert.match(html, /<noscript>.*<a href="\/">/);
  }
});
