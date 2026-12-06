import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from '../server.mjs';
test('owner dashboard requires a session, rejects bad passwords, and revokes logout', async () => {
  const server = createServer('test-only-owner-password');
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${server.address().port}`;
  try {
    const publicPage = await (await fetch(base)).text();
    assert.doesNotMatch(publicPage, /adminPanel|adminBtn|href="#admin"/);
    assert.doesNotMatch(
      await (await fetch(base + '/app.js')).text(),
      /function adminSetBookingStatus/,
    );
    assert.equal((await fetch(base + '/owner/admin.js')).status, 401);
    assert.match(await (await fetch(base + '/owner')).text(), /Owner sign in/);
    assert.equal((await fetch(base + '/.owner-credentials')).status, 404);
    assert.equal((await fetch(base + '/admin.html')).status, 404);
    const post = (password) =>
      fetch(base + '/owner/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded', Origin: base },
        body: new URLSearchParams({ password }),
        redirect: 'manual',
      });
    assert.equal((await post('wrong')).status, 401);
    const success = await post('test-only-owner-password');
    assert.equal(success.status, 303);
    const cookie = success.headers.get('set-cookie');
    assert.match(cookie, /HttpOnly/);
    assert.match(cookie, /SameSite=Strict/);
    const headers = { Cookie: cookie.split(';')[0] };
    assert.match(await (await fetch(base + '/owner', { headers })).text(), /adminPanel/);
    assert.equal((await fetch(base + '/owner/admin.js', { headers })).status, 200);
    assert.equal(
      (
        await fetch(base + '/owner/logout', {
          method: 'POST',
          headers: { ...headers, Origin: 'https://other.example' },
        })
      ).status,
      403,
    );
    await fetch(base + '/owner/logout', { method: 'POST', headers: { ...headers, Origin: base } });
    assert.equal((await fetch(base + '/owner/admin.js', { headers })).status, 401);
  } finally {
    server.closeAllConnections();
    await new Promise((r) => server.close(r));
  }
});
test('owner login limits failed attempts', async () => {
  const server = createServer('test-only-owner-password');
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${server.address().port}`;
  try {
    for (let i = 0; i < 5; i++)
      assert.equal(
        (await fetch(base + '/owner/login', { method: 'POST', body: 'password=wrong' })).status,
        401,
      );
    assert.equal(
      (await fetch(base + '/owner/login', { method: 'POST', body: 'password=wrong' })).status,
      429,
    );
  } finally {
    server.closeAllConnections();
    await new Promise((r) => server.close(r));
  }
});

test('email reset is owner-only, expires, persists, revokes sessions and is single-use', async () => {
  let sent = [],
    saved,
    currentTime = Date.now();
  const server = createServer('original-password', {
    email: 'owner@example.com',
    sendEmail: async (data) => sent.push(data),
    persist: async (record) => {
      saved = record;
    },
    now: () => currentTime,
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${server.address().port}`;
  const post = (route, data) =>
    fetch(base + route, { method: 'POST', body: new URLSearchParams(data), redirect: 'manual' });
  try {
    const login = await post('/owner/login', { password: 'original-password' });
    const cookie = login.headers.get('set-cookie').split(';')[0];
    await post('/owner/forgot', { email: 'someone@example.com' });
    assert.equal(sent.length, 0);
    const request = await post('/owner/forgot', { email: 'owner@example.com' });
    assert.equal(request.status, 200);
    assert.equal(sent.length, 1);
    assert.doesNotMatch(await request.text(), new RegExp(sent[0].token));
    const token = sent[0].token;
    assert.equal((await fetch(base + '/owner/reset?token=' + token)).status, 200);
    assert.equal(
      (await post('/owner/reset', { token, password: 'New-pass-123', confirm: 'mismatch' })).status,
      400,
    );
    assert.equal(
      (await post('/owner/reset', { token, password: 'New-pass-123', confirm: 'New-pass-123' }))
        .status,
      200,
    );
    assert.ok(saved.hash);
    assert.notEqual(saved.hash, 'New-pass-123');
    assert.equal(
      (await fetch(base + '/owner/admin.js', { headers: { Cookie: cookie } })).status,
      401,
    );
    assert.equal((await post('/owner/login', { password: 'original-password' })).status, 401);
    assert.equal((await post('/owner/login', { password: 'New-pass-123' })).status, 303);
    assert.equal(
      (await post('/owner/reset', { token, password: 'Another-123', confirm: 'Another-123' }))
        .status,
      400,
    );
    await post('/owner/forgot', { email: 'owner@example.com' });
    currentTime += 16 * 60 * 1000;
    assert.equal((await fetch(base + '/owner/reset?token=' + sent[1].token)).status, 400);
  } finally {
    server.closeAllConnections();
    await new Promise((r) => server.close(r));
  }
});
test('missing mail configuration reports unavailable instead of claiming delivery', async () => {
  const server = createServer('original-password', { email: 'owner@example.com' });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  try {
    const response = await fetch(`http://127.0.0.1:${server.address().port}/owner/forgot`, {
      method: 'POST',
      body: 'email=owner%40example.com',
    });
    assert.equal(response.status, 503);
    assert.match(await response.text(), /not configured/);
  } finally {
    server.closeAllConnections();
    await new Promise((r) => server.close(r));
  }
});
