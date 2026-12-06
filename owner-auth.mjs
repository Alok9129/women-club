import { randomBytes, scryptSync, createHash } from 'node:crypto';
export const passwordRecord = (password) => {
  const salt = randomBytes(16).toString('hex');
  return { salt, hash: scryptSync(password, salt, 32).toString('hex') };
};
const escape = (s) =>
  String(s).replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );
export function resetFlow({ email, sendEmail, commit, now = Date.now }) {
  const tokens = new Map(),
    attempts = new Map();
  const page = (body) =>
    `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Reset owner password</title><link rel="stylesheet" href="/style.css"><main class="section" style="max-width:500px"><h2>Reset owner password</h2>${body}<p><a href="/owner">Back to sign in</a></p></main></html>`;
  const form = () =>
    page(
      '<form method="post" action="/owner/forgot"><label class="field">Owner email<input type="email" name="email" required autocomplete="email"></label><button class="primary full">Send reset link</button></form>',
    );
  return async (req, url, data) => {
    const key = (value) => createHash('sha256').update(value).digest('hex');
    for (const [k, v] of tokens) if (v.expires <= now()) tokens.delete(k);
    if (url.pathname === '/owner/forgot') {
      if (req.method === 'GET') return [200, form()];
      const ip = req.socket.remoteAddress;
      const recent = (attempts.get(ip) || []).filter((t) => t > now() - 900000);
      if (recent.length >= 3)
        return [429, page('<p>Too many requests. Try again in 15 minutes.</p>')];
      recent.push(now());
      attempts.set(ip, recent);
      if (!sendEmail)
        return [
          503,
          page(
            '<p>Email recovery is not configured yet. The website owner must connect the email service.</p>',
          ),
        ];
      if (data.get('email')?.trim().toLowerCase() === email.toLowerCase()) {
        const token = randomBytes(32).toString('hex');
        const digest = key(token);
        tokens.set(digest, { expires: now() + 900000 });
        try {
          await sendEmail({ email, token });
        } catch {
          tokens.delete(digest);
          return [503, page('<p>Unable to send reset email. Please try again later.</p>')];
        }
      }
      return [
        200,
        page(
          '<p>If the email matches the owner account, a reset link has been sent. It expires in 15 minutes.</p>',
        ),
      ];
    }
    const token = req.method === 'GET' ? url.searchParams.get('token') : data.get('token');
    const digest = key(token || '');
    const record = tokens.get(digest);
    if (!record || record.expires <= now() || record.used)
      return [400, page('<p>This reset link is invalid or expired. Request a new link.</p>')];
    if (req.method === 'GET')
      return [
        200,
        page(
          `<form method="post" action="/owner/reset"><input type="hidden" name="token" value="${escape(token)}"><label class="field">New password<input type="password" name="password" minlength="8" maxlength="256" required autocomplete="new-password"></label><label class="field">Confirm password<input type="password" name="confirm" minlength="8" maxlength="256" required autocomplete="new-password"></label><button class="primary full">Update password</button></form>`,
        ),
      ];
    const password = data.get('password') || '';
    if (password.length < 8 || password.length > 256 || password !== data.get('confirm'))
      return [
        400,
        page(
          '<p>Use at least 8 characters and matching passwords. Reopen the reset link to try again.</p>',
        ),
      ];
    record.used = true;
    try {
      await commit(password);
    } catch {
      record.used = false;
      return [500, page('<p>Password could not be saved. Please try again.</p>')];
    }
    tokens.clear();
    return [200, page('<p>Password updated. Sign in with your new password.</p>')];
  };
}
export function resendMailer(config) {
  if (!config.apiKey || !config.from || !config.baseUrl) return null;
  return async ({ email, token }) => {
    const url = new URL('/owner/reset', config.baseUrl);
    url.searchParams.set('token', token);
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${config.apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: config.from,
        to: [email],
        subject: 'Reset your Women Club owner password',
        text: `Use this link within 15 minutes to reset your password: ${url}\nIf you did not request this, ignore this email.`,
      }),
      signal: AbortSignal.timeout(10000),
    });
    if (!response.ok) throw new Error('Email delivery failed');
  };
}
