import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Marketplace } from '../marketplace.mjs';
import { requestAccountToken, consumeAccountToken } from '../account-recovery.mjs';
test('registration preserves password whitespace and rejects rather than truncates oversized passwords', () => {
  const m = new Marketplace();
  try {
    const password = '  literal password  ';
    const u = m.register({
      name: 'Space user',
      email: 'spaces@example.test',
      phone: '9876543210',
      password,
    });
    assert.ok(m.login(u.email, password));
    assert.throws(() => m.login(u.email, password.trim()));
    assert.throws(
      () =>
        m.register({
          name: 'Long user',
          email: 'long@example.test',
          phone: '9876543210',
          password: 'a'.repeat(257),
        }),
      /256/,
    );
  } finally {
    m.close();
  }
});
test('recovery tokens are hashed, expire, are single-use and revoke sessions', async () => {
  let time = Date.now();
  const m = new Marketplace(':memory:', { now: () => time });
  try {
    const user = m.register({
      name: 'Test customer',
      email: 'recovery@example.test',
      phone: '9876543210',
      password: 'original-password',
    });
    const session = m.login(user.email, 'original-password');
    let delivered;
    const send = async (data) => {
      delivered = data;
    };
    await requestAccountToken(m, { email: user.email }, send);
    const token = delivered.token;
    assert.notEqual(m.get('SELECT token_hash FROM account_tokens').token_hash, token);
    const password = 'a'.repeat(200);
    consumeAccountToken(m, { token, password });
    assert.ok(m.login(user.email, password));
    assert.throws(() => m.login(user.email, password.slice(0, 128)));
    assert.equal(m.session(session.token), undefined);
    assert.throws(() => consumeAccountToken(m, { token, password }));
    await requestAccountToken(m, { email: user.email }, send);
    time += 16 * 60000;
    assert.throws(() => consumeAccountToken(m, { token: delivered.token, password }), /expired/);
  } finally {
    m.close();
  }
});
test('missing delivery is truthful; unknown, known and failed delivery responses are generic', async () => {
  const m = new Marketplace();
  try {
    const email = 'exists@example.test';
    m.register({ name: 'Test user', email, phone: '9876543210', password: 'test-password' });
    await assert.rejects(requestAccountToken(m, { email }, null), /not configured/);
    const a = await requestAccountToken(m, { email }, async () => {}),
      b = await requestAccountToken(m, { email: 'absent@example.test' }, async () => {}),
      c = await requestAccountToken(m, { email }, async () => {
        throw Error('offline');
      });
    assert.deepEqual(a, b);
    assert.deepEqual(a, c);
  } finally {
    m.close();
  }
});
test('email verification requires a valid single-use verification token', async () => {
  const m = new Marketplace();
  try {
    const u = m.register({
      name: 'Artist user',
      email: 'artist@example.test',
      phone: '9876543210',
      password: 'test-password',
      role: 'artist',
    });
    let sent;
    await requestAccountToken(m, { email: u.email, purpose: 'verify' }, async (d) => (sent = d));
    assert.throws(() =>
      consumeAccountToken(m, {
        token: sent.token,
        purpose: 'reset',
        password: 'test-new-password',
      }),
    );
    consumeAccountToken(m, { token: sent.token, purpose: 'verify' });
    assert.ok(m.get('SELECT email_verified_at FROM account_verifications WHERE user_id=?', u.id));
    assert.throws(() => consumeAccountToken(m, { token: sent.token, purpose: 'verify' }));
  } finally {
    m.close();
  }
});
