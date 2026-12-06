import http from 'node:http';
import { passwordRecord, resetFlow, resendMailer } from './owner-auth.mjs';
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { Marketplace, marketplaceApi } from './marketplace.mjs';
const root = path.dirname(fileURLToPath(import.meta.url));
const contentTypes = {
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.json': 'application/json; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
};
export function createServer(password, options = {}) {
  const market = options.market || new Marketplace(options.database || ':memory:');
  const api = marketplaceApi(market);
  const credential = options.credential || passwordRecord(password);
  let salt = credential.salt,
    hash = Buffer.from(credential.hash, 'hex');
  const sessions = new Map(),
    attempts = new Map();
  const reset = resetFlow({
    email: options.email || '',
    sendEmail: options.sendEmail,
    now: options.now,
    commit: async (password) => {
      const next = passwordRecord(password);
      if (options.persist) await options.persist(next);
      salt = next.salt;
      hash = Buffer.from(next.hash, 'hex');
      sessions.clear();
      attempts.clear();
      market.run('DELETE FROM sessions WHERE user_id=?', 'platform-owner');
    },
  });
  const login = (error = '') =>
    `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Owner sign in | Women Club</title><link rel="stylesheet" href="/style.css"><main class="section" style="max-width:500px"><h1 style="font-size:38px">Owner sign in</h1><p>Private administration for the website owner.</p><p role="alert">${error}</p><form method="post" action="/owner/login"><label class="field">Owner password<input name="password" type="password" required autocomplete="current-password" maxlength="256"></label><button class="primary full">Sign in</button></form><p><a href="/owner/forgot">Forgot password?</a></p><p><a href="/">Return to website</a></p></main></html>`;
  const server = http.createServer(async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'same-origin');
    const send = (status, body, type = 'text/html; charset=utf-8') => {
      res.writeHead(status, { 'Content-Type': type });
      res.end(body);
    };
    try {
      const url = new URL(req.url, 'http://localhost');
      const pathname = url.pathname;
      if (await api(req, res, url)) return;
      const token = (req.headers.cookie || '')
        .split(';')
        .map((s) => s.trim())
        .find((s) => s.startsWith('wc_owner='))
        ?.slice(9);
      const authenticated = token && sessions.get(token) > Date.now();
      for (const [key, expiry] of sessions) if (expiry <= Date.now()) sessions.delete(key);
      if (req.method === 'POST' && pathname.startsWith('/owner/')) {
        if (
          req.headers.origin &&
          req.headers.origin !== `http://${req.headers.host}` &&
          req.headers.origin !== `https://${req.headers.host}`
        )
          return send(403, 'Forbidden');
        if (req.headers['sec-fetch-site'] === 'cross-site') return send(403, 'Forbidden');
        if (['/owner/forgot', '/owner/reset'].includes(pathname)) {
          let body = '';
          for await (const chunk of req) {
            body += chunk;
            if (body.length > 4096) return send(413, 'Request too large');
          }
          const [status, html] = await reset(req, url, new URLSearchParams(body));
          return send(status, html);
        }
        if (pathname === '/owner/logout') {
          if (!authenticated) return send(403, 'Owner login required');
          sessions.delete(token);
          market.run('DELETE FROM sessions WHERE user_id=?', 'platform-owner');
          res.setHeader(
            'Set-Cookie',
            'wc_owner=; HttpOnly; SameSite=Strict; Path=/owner; Max-Age=0',
          );
          return send(200, 'Signed out');
        }
        if (pathname === '/owner/login') {
          const ip = req.socket.remoteAddress;
          const recent = (attempts.get(ip) || []).filter((t) => t > Date.now() - 900000);
          attempts.set(ip, recent);
          if (recent.length >= 5)
            return send(429, login('Too many attempts. Try again in 15 minutes.'));
          let body = '';
          for await (const chunk of req) {
            body += chunk;
            if (body.length > 4096) return send(413, 'Request too large');
          }
          const supplied = new URLSearchParams(body).get('password') || '';
          if (!timingSafeEqual(hash, scryptSync(supplied, salt, 32))) {
            recent.push(Date.now());
            return send(401, login('Incorrect owner password.'));
          }
          attempts.delete(ip);
          const session = randomBytes(32).toString('hex');
          sessions.set(session, Date.now() + 3600000);
          const bridge = 'platform-owner';
          market.run(
            'INSERT INTO users(id,name,email,phone,password,role) VALUES(?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET password=excluded.password,active=1',
            bridge,
            'Platform owner',
            'platform-owner@internal.invalid',
            '',
            salt + ':' + hash.toString('hex'),
            'admin',
          );
          const platformSession = market.login('platform-owner@internal.invalid', supplied);
          market.run(
            'UPDATE sessions SET expires=? WHERE user_id=?',
            market.now() + 3600000,
            bridge,
          );
          res.setHeader('Set-Cookie', [
            `wc_owner=${session}; HttpOnly; SameSite=Strict; Path=/owner; Max-Age=3600${process.env.NODE_ENV === 'production' ? '; Secure' : ''}`,
            `wc_session=${platformSession.token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=3600${process.env.NODE_ENV === 'production' ? '; Secure' : ''}`,
          ]);
          res.writeHead(303, { Location: '/owner' });
          return res.end();
        }
        return send(404, 'Not found');
      }
      if (req.method !== 'GET') return send(405, 'Method not allowed');
      if (['/owner/forgot', '/owner/reset'].includes(pathname)) {
        const [status, html] = await reset(req, url);
        return send(status, html);
      }
      if (pathname === '/owner' || pathname === '/owner/')
        return send(200, authenticated ? await readFile(path.join(root, 'admin.html')) : login());
      if (pathname === '/owner/admin.js')
        return authenticated
          ? send(200, await readFile(path.join(root, 'admin.js')), 'text/javascript; charset=utf-8')
          : send(401, 'Owner login required', 'text/plain');
      const files = {
        '/assets/beauty-ritual.svg': 'assets/beauty-ritual.svg',
        '/assets/favicon.svg': 'assets/favicon.svg',
        '/assets/women-club-mark.svg': 'assets/women-club-mark.svg',
        '/beauty-home.js': 'beauty-home.js',
        '/beauty-menu.json': 'beauty-menu.json',
        '/': 'index.html',
        '/index.html': 'index.html',
        '/style.css': 'style.css',
        '/app.js': 'app.js',
        '/marketplace.js': 'marketplace.js',
        '/marketplace.css': 'marketplace.css',
        '/legacy-preview': 'legacy-preview.html',
        '/book': 'index.html',
        '/dashboard': 'index.html',
        '/parlours': 'index.html',
      };
      const serviceImage = pathname.match(
        /^\/assets\/images\/services\/([a-z0-9-]+\.(?:svg|png|jpe?g|webp|avif))$/i,
      );
      const file =
        files[pathname] ||
        (serviceImage ? `assets/images/services/${serviceImage[1]}` : null) ||
        (/^\/(?:parlours|services|designs)\/[a-zA-Z0-9-]+$/.test(pathname) ? 'index.html' : null);
      if (!file) return send(404, 'Not found');
      if (file === 'index.html' && pathname === '/dashboard')
        return send(
          200,
          (await readFile(path.join(root, file), 'utf8')).replace(
            '<body>',
            '<body class="dashboard-page">',
          ),
        );
      const type = contentTypes[path.extname(file).toLowerCase()] || 'text/html; charset=utf-8';
      return send(200, await readFile(path.join(root, file)), type);
    } catch {
      return send(500, 'Unable to complete request');
    }
  });
  const timer = setInterval(() => {
    try {
      market.tick();
    } catch {
      console.error('Booking dispatch retry needed');
    }
  }, 5000);
  timer.unref();
  server.on('close', () => {
    clearInterval(timer);
    if (!options.market) market.close();
  });
  return server;
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const accountPath = path.join(root, '.owner-account.json');
  let account;
  try {
    account = JSON.parse(await readFile(accountPath, 'utf8'));
  } catch (e) {
    if (e.code !== 'ENOENT') throw e;
    if (!process.env.OWNER_PASSWORD) throw new Error('Set OWNER_PASSWORD for first startup');
    account = {
      ...passwordRecord(process.env.OWNER_PASSWORD),
      email: process.env.OWNER_EMAIL || '',
    };
  }
  let config = {};
  try {
    config = JSON.parse(await readFile(path.join(root, '.owner-mail.json'), 'utf8'));
  } catch (e) {
    if (e.code !== 'ENOENT') throw e;
  }
  config = {
    ...config,
    apiKey: process.env.OWNER_MAIL_API_KEY || config.apiKey,
    from: process.env.OWNER_MAIL_FROM || config.from,
    baseUrl: process.env.OWNER_MAIL_BASE_URL || config.baseUrl,
  };
  const port = Number(process.env.PORT) || 5173;
  const market = new Marketplace(
    process.env.DATABASE_PATH || path.join(root, 'data', 'marketplace.sqlite'),
  );
  if (
    process.env.ADMIN_EMAIL &&
    process.env.ADMIN_PASSWORD &&
    !market.get('SELECT id FROM users WHERE role=?', 'admin')
  )
    market.register(
      {
        name: 'Platform administrator',
        email: process.env.ADMIN_EMAIL,
        password: process.env.ADMIN_PASSWORD,
        phone: process.env.ADMIN_PHONE,
        role: 'admin',
      },
      true,
    );
  createServer(null, {
    market,
    credential: account,
    email: account.email,
    sendEmail: resendMailer(config),
    persist: async (credential) => {
      await writeFile(accountPath, JSON.stringify({ ...credential, email: account.email }), {
        mode: 0o600,
      });
    },
  }).listen(port, process.env.HOST || '127.0.0.1', () =>
    console.log('Women Club running on port ' + port),
  );
}
