import { randomBytes, createHash, scryptSync } from 'node:crypto';
const digest = (value) => createHash('sha256').update(value).digest('hex');
function fail(condition, message, status = 400) {
  if (!condition) throw Object.assign(new Error(message), { status });
}
export function accountMailer(env = process.env) {
  if (!env.ACCOUNT_EMAIL_API_KEY || !env.ACCOUNT_EMAIL_FROM || !env.PUBLIC_BASE_URL) return null;
  const base = new URL(env.PUBLIC_BASE_URL);
  fail(
    base.protocol === 'https:' || ['localhost', '127.0.0.1'].includes(base.hostname),
    'Email links require HTTPS',
  );
  return async ({ email, token, purpose }) => {
    const url = new URL('/', base);
    url.hash = new URLSearchParams({ accountAction: purpose, token }).toString();
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.ACCOUNT_EMAIL_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: env.ACCOUNT_EMAIL_FROM,
        to: [email],
        subject:
          purpose === 'reset' ? 'Reset your Women Club password' : 'Verify your Women Club email',
        text: `Open this single-use link within 15 minutes: ${url}\nIf you did not request this, ignore this email.`,
      }),
      signal: AbortSignal.timeout(10000),
    });
    if (!response.ok) throw new Error('Email delivery unavailable');
  };
}
export async function requestAccountToken(m, { email, purpose = 'reset' }, send) {
  fail(['reset', 'verify'].includes(purpose), 'Invalid account action');
  fail(send, 'Email delivery is not configured. Contact support for account help.', 503);
  fail(typeof email === 'string' && email.length <= 160, 'Enter your email');
  const user = m.get(
    "SELECT id,email FROM users WHERE email=? AND active=1 AND role IN ('customer','artist','owner')",
    email.trim().toLowerCase(),
  );
  const result = {
    message:
      'If an eligible account matches, delivery has been requested. If no link arrives, try again later or contact support.',
  };
  m.run('DELETE FROM account_tokens WHERE expires<=?', m.now());
  if (user) {
    const token = randomBytes(32).toString('hex'),
      key = digest(token);
    m.run(
      'INSERT INTO account_tokens VALUES(?,?,?,?)',
      key,
      user.id,
      purpose,
      m.now() + 15 * 60000,
    );
    try {
      await send({ email: user.email, token, purpose });
    } catch {
      m.run('DELETE FROM account_tokens WHERE token_hash=?', key);
    }
  }
  return result;
}
export function consumeAccountToken(m, { token, purpose = 'reset', password }) {
  fail(typeof token === 'string' && /^[a-f0-9]{64}$/.test(token), 'Link is invalid or expired');
  return m.transaction(() => {
    const row = m.get(
      'SELECT t.* FROM account_tokens t JOIN users u ON u.id=t.user_id WHERE token_hash=? AND purpose=? AND expires>? AND u.active=1',
      digest(token),
      purpose,
      m.now(),
    );
    fail(row, 'Link is invalid or expired');
    if (purpose === 'reset') {
      fail(
        typeof password === 'string' && password.length >= 10 && password.length <= 256,
        'Use a password with 10–256 characters',
      );
      const salt = randomBytes(16).toString('hex');
      m.run(
        'UPDATE users SET password=? WHERE id=?',
        salt + ':' + scryptSync(password, salt, 32).toString('hex'),
        row.user_id,
      );
      m.run('DELETE FROM sessions WHERE user_id=?', row.user_id);
    } else if (purpose === 'verify')
      m.run(
        'INSERT INTO account_verifications VALUES(?,?) ON CONFLICT(user_id) DO UPDATE SET email_verified_at=excluded.email_verified_at',
        row.user_id,
        m.now(),
      );
    else fail(false, 'Invalid account action');
    m.run('DELETE FROM account_tokens WHERE user_id=? AND purpose=?', row.user_id, purpose);
    m.audit({ id: row.user_id }, 'account.' + purpose, row.user_id);
    return {
      message:
        purpose === 'reset'
          ? 'Password updated. Sign in with your new password.'
          : 'Email verified.',
    };
  });
}
