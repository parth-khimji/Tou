'use strict';

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { DatabaseSync } = require('node:sqlite');

const PUBLIC = path.join(__dirname, 'public');
const STATUSES = ['pending', 'confirmed', 'completed', 'cancelled'];
const SESSION_MS = 8 * 60 * 60 * 1000;
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
  '.ico': 'image/x-icon'
};

class HttpError extends Error {
  constructor(status, code) {
    super(code);
    this.status = status;
    this.code = code;
  }
}

const sha256 = value => crypto.createHash('sha256').update(value).digest('hex');

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `scrypt$${salt}$${hash}`;
}

function verifyPassword(password, stored) {
  const [scheme, salt, hash] = String(stored).split('$');
  if (scheme !== 'scrypt' || !salt || !hash) return false;
  const expected = Buffer.from(hash, 'hex');
  const actual = crypto.scryptSync(password, salt, 64);
  return expected.length === actual.length && crypto.timingSafeEqual(expected, actual);
}

function generatePassword() {
  return crypto.randomBytes(18).toString('base64url') + 'aA7!';
}

function omanToday() {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Muscat', year: 'numeric', month: '2-digit', day: '2-digit'
  }).format(new Date());
}

function validDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const d = new Date(value + 'T00:00:00Z');
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
}

function text(value, min, max, code) {
  if (typeof value !== 'string') throw new HttpError(400, code);
  const v = value.trim();
  if (v.length < min || v.length > max || /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/.test(v)) {
    throw new HttpError(400, code);
  }
  return v;
}

function createApp(options = {}) {
  const dataDir = path.resolve(options.dataDir || process.env.DATA_DIR || path.join(__dirname, 'data'));
  fs.mkdirSync(dataDir, { recursive: true, mode: 0o700 });
  const dbPath = path.join(dataDir, 'tourism.sqlite');
  const db = new DatabaseSync(dbPath);
  try { fs.chmodSync(dbPath, 0o600); } catch {}
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;
    PRAGMA busy_timeout = 5000;
    CREATE TABLE IF NOT EXISTS admins (
      id INTEGER PRIMARY KEY,
      username TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS sessions (
      token_hash TEXT PRIMARY KEY,
      admin_id INTEGER NOT NULL REFERENCES admins(id) ON DELETE CASCADE,
      csrf TEXT NOT NULL,
      expires_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS bookings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      reference TEXT NOT NULL UNIQUE,
      request_key TEXT UNIQUE,
      tour_id TEXT NOT NULL,
      region TEXT NOT NULL,
      tour_title_en TEXT NOT NULL,
      tour_title_ar TEXT NOT NULL,
      date TEXT NOT NULL,
      guests INTEGER NOT NULL,
      unit_price_baisa INTEGER NOT NULL,
      total_baisa INTEGER NOT NULL,
      currency TEXT NOT NULL,
      language TEXT NOT NULL,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      phone TEXT NOT NULL,
      notes TEXT NOT NULL DEFAULT '',
      payment TEXT NOT NULL DEFAULT 'pay_on_arrival',
      status TEXT NOT NULL DEFAULT 'pending',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS rate_limits (
      key TEXT PRIMARY KEY,
      count INTEGER NOT NULL,
      reset_at INTEGER NOT NULL
    );
  `);

  const catalog = JSON.parse(fs.readFileSync(path.join(PUBLIC, 'catalog.json'), 'utf8'));
  const bootstrapPath = options.bootstrapPath || path.join(__dirname, 'bootstrap-admin.json');

  if (!db.prepare('SELECT COUNT(*) AS n FROM admins').get().n) {
    if (fs.existsSync(bootstrapPath)) {
      const boot = JSON.parse(fs.readFileSync(bootstrapPath, 'utf8'));
      if (!boot.username || !/^scrypt\$[a-f0-9]+\$[a-f0-9]+$/.test(boot.passwordHash || '')) {
        throw new Error('Invalid administrator bootstrap file.');
      }
      db.prepare('INSERT INTO admins (username, password_hash) VALUES (?, ?)').run(boot.username, boot.passwordHash);
    } else {
      const username = process.env.ADMIN_USERNAME || 'oman-admin';
      const supplied = process.env.ADMIN_PASSWORD;
      if (supplied !== undefined && (supplied.length < 12 || supplied.length > 128)) {
        throw new Error('ADMIN_PASSWORD must contain between 12 and 128 characters.');
      }
      const password = supplied || generatePassword();
      db.prepare('INSERT INTO admins (username, password_hash) VALUES (?, ?)').run(username, hashPassword(password));
      if (!supplied) {
        const credentialsPath = path.join(dataDir, 'initial-admin-credentials.txt');
        fs.writeFileSync(credentialsPath, `Username: ${username}\nPassword: ${password}\n`, { mode: 0o600 });
        fs.chmodSync(credentialsPath, 0o600);
        if (!options.quiet) {
          console.log(`Initial administrator credentials saved to ${credentialsPath}. Save them securely, then delete this file.`);
        }
      }
    }
  }

  const dummyHash = hashPassword(crypto.randomBytes(24).toString('hex'));

  function limit(key, max, windowMs) {
    const now = Date.now();
    db.prepare('DELETE FROM rate_limits WHERE reset_at <= ?').run(now);
    const row = db.prepare('SELECT * FROM rate_limits WHERE key = ?').get(key);
    if (row && row.count >= max) {
      const err = new HttpError(429, 'rate_limited');
      err.retryAfter = Math.max(1, Math.ceil((row.reset_at - now) / 1000));
      throw err;
    }
    db.prepare(`
      INSERT INTO rate_limits (key, count, reset_at) VALUES (?, 1, ?)
      ON CONFLICT(key) DO UPDATE SET count = count + 1
    `).run(key, now + windowMs);
  }

  function send(res, status, body, headers = {}) {
    const data = Buffer.isBuffer(body) ? body : Buffer.from(typeof body === 'string' ? body : JSON.stringify(body));
    res.writeHead(status, {
      'Content-Type': typeof body === 'object' && !Buffer.isBuffer(body) ? 'application/json; charset=utf-8' : 'text/plain; charset=utf-8',
      'Content-Length': data.length,
      ...headers
    });
    res.end(data);
  }

  function json(res, status, body, headers = {}) {
    send(res, status, JSON.stringify(body), {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      ...headers
    });
  }

  function readBody(req) {
    return new Promise((resolve, reject) => {
      if (!/^application\/json(?:\s*;|$)/i.test(req.headers['content-type'] || '')) {
        reject(new HttpError(415, 'invalid_request'));
        req.resume();
        return;
      }
      let size = 0;
      const chunks = [];
      let failed = false;
      req.on('data', chunk => {
        size += chunk.length;
        if (size > 16384) {
          if (!failed) reject(new HttpError(413, 'invalid_request'));
          failed = true;
          return;
        }
        chunks.push(chunk);
      });
      req.on('end', () => {
        if (failed) return;
        try {
          const body = JSON.parse(Buffer.concat(chunks).toString('utf8'));
          if (!body || typeof body !== 'object' || Array.isArray(body)) throw new Error();
          resolve(body);
        } catch {
          reject(new HttpError(400, 'invalid_request'));
        }
      });
      req.on('error', reject);
    });
  }

  function cookieToken(req) {
    const cookies = String(req.headers.cookie || '').split(';');
    for (const c of cookies) {
      const i = c.indexOf('=');
      if (i > -1 && c.slice(0, i).trim() === 'oman_session') return c.slice(i + 1).trim();
    }
    return null;
  }

  function getSession(req) {
    const token = cookieToken(req);
    if (!token || token.length > 200) return null;
    const tokenHash = sha256(token);
    const session = db.prepare(`
      SELECT sessions.*, admins.username FROM sessions
      JOIN admins ON admins.id = sessions.admin_id
      WHERE token_hash = ? AND expires_at > ?
    `).get(tokenHash, Date.now());
    return session || null;
  }

  function sessionCookie(req, token, maxAge) {
    const secure = process.env.COOKIE_SECURE === 'true' || Boolean(req.socket.encrypted);
    return `oman_session=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${maxAge}${secure ? '; Secure' : ''}`;
  }

  function checkOrigin(req) {
    const origin = req.headers.origin;
    if (req.headers['sec-fetch-site'] === 'cross-site') throw new HttpError(403, 'forbidden');
    if (origin) {
      let allowed = false;
      try {
        const o = new URL(origin);
        if (process.env.PUBLIC_ORIGIN) allowed = origin === process.env.PUBLIC_ORIGIN;
        else allowed = o.host === req.headers.host && (o.protocol === 'http:' || o.protocol === 'https:');
      } catch {}
      if (!allowed) throw new HttpError(403, 'forbidden');
    }
    if (req.headers['x-requested-with'] !== 'OmanJourneys') throw new HttpError(403, 'forbidden');
  }

  function requireAdmin(req) {
    const session = getSession(req);
    if (!session) throw new HttpError(401, 'unauthorized');
    if (!['GET', 'HEAD'].includes(req.method)) {
      const supplied = String(req.headers['x-csrf-token'] || '');
      const a = Buffer.from(supplied);
      const b = Buffer.from(session.csrf);
      if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) throw new HttpError(403, 'forbidden');
    }
    return session;
  }

  function publicBooking(b) {
    return {
      reference: b.reference,
      tourId: b.tour_id,
      region: b.region,
      tourTitle: [b.tour_title_en, b.tour_title_ar],
      date: b.date,
      guests: b.guests,
      total: b.total_baisa / 1000,
      status: b.status,
      payment: b.payment
    };
  }

  function adminBooking(b) {
    return {
      ...publicBooking(b),
      id: b.id,
      name: b.name,
      email: b.email,
      phone: b.phone,
      notes: b.notes,
      currency: b.currency,
      language: b.language,
      createdAt: b.created_at,
      updatedAt: b.updated_at
    };
  }

  function filteredBookings(params) {
    const q = (params.get('q') || '').trim().toLocaleLowerCase().slice(0, 200);
    const status = params.get('status') || '';
    const region = params.get('region') || '';
    const date = params.get('date') || '';
    if (status && !STATUSES.includes(status)) throw new HttpError(400, 'invalid_request');
    if (region && !Object.hasOwn(catalog.regions, region)) throw new HttpError(400, 'invalid_request');
    if (date && !validDate(date)) throw new HttpError(400, 'invalid_date');
    const rows = db.prepare('SELECT * FROM bookings ORDER BY created_at DESC, id DESC').all();
    return rows.filter(b => {
      if (status && b.status !== status) return false;
      if (region && b.region !== region) return false;
      if (date && b.date !== date) return false;
      if (q) {
        const haystack = [b.reference, b.name, b.email, b.phone, b.tour_title_en, b.tour_title_ar].join(' ').toLocaleLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    }).map(adminBooking);
  }

  function csvCell(value) {
    let s = String(value ?? '');
    if (/^[\s]*[=+\-@]/.test(s) || /^[\t\r\n]/.test(s)) s = "'" + s;
    return '"' + s.replace(/"/g, '""') + '"';
  }

  async function api(req, res, url) {
    const route = url.pathname;
    const method = req.method;
    let ip = req.socket.remoteAddress || 'unknown';
    if (process.env.TRUST_PROXY === 'true' && req.headers['x-forwarded-for']) {
      const parts = String(req.headers['x-forwarded-for']).split(',');
      ip = parts[parts.length - 1].trim();
    }

    if (!['GET', 'HEAD'].includes(method)) checkOrigin(req);

    if (route === '/api/catalog' && method === 'GET') {
      return json(res, 200, { ...catalog, today: omanToday() });
    }

    if (route === '/api/bookings' && method === 'POST') {
      const body = await readBody(req);
      const tour = catalog.tours.find(t => t.id === body.tourId);
      if (!tour) throw new HttpError(400, 'invalid_tour');
      const name = text(body.name, 2, 100, 'invalid_name');
      const email = text(body.email, 3, 160, 'invalid_email');
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new HttpError(400, 'invalid_email');
      const phone = text(body.phone, 7, 30, 'invalid_phone');
      const digits = phone.replace(/\D/g, '');
      if (!/^\+?[0-9 ()-]+$/.test(phone) || digits.length < 7 || digits.length > 15) {
        throw new HttpError(400, 'invalid_phone');
      }
      if (!validDate(body.date)) throw new HttpError(400, 'invalid_date');
      const today = omanToday();
      const maxDate = new Date(today + 'T00:00:00Z');
      maxDate.setUTCFullYear(maxDate.getUTCFullYear() + 2);
      if (body.date <= today || body.date > maxDate.toISOString().slice(0, 10)) {
        throw new HttpError(400, 'invalid_date');
      }
      if (!Number.isInteger(body.guests) || body.guests < 1 || body.guests > tour.maxGuests) {
        throw new HttpError(400, 'invalid_guests');
      }
      const notes = text(body.notes ?? '', 0, 1000, 'invalid_notes');
      if (body.consent !== true) throw new HttpError(400, 'invalid_consent');
      const currency = body.currency === 'USD' ? 'USD' : 'OMR';
      const language = body.language === 'ar' ? 'ar' : 'en';
      const requestKey = text(body.requestKey, 16, 100, 'invalid_request');

      const existing = db.prepare('SELECT * FROM bookings WHERE request_key = ?').get(requestKey);
      if (existing) {
        const same = existing.tour_id === tour.id && existing.date === body.date &&
          existing.guests === body.guests && existing.name === name &&
          existing.email === email && existing.phone === phone && existing.notes === notes;
        if (!same) throw new HttpError(409, 'duplicate_request');
        return json(res, 200, { booking: publicBooking(existing) });
      }

      limit('booking:' + ip, 30, 60 * 60 * 1000);
      const reference = 'OM-' + crypto.randomBytes(5).toString('hex').toUpperCase();
      const now = new Date().toISOString();
      const unit = Math.round(tour.price * 1000);
      db.prepare(`
        INSERT INTO bookings (
          reference, request_key, tour_id, region, tour_title_en, tour_title_ar,
          date, guests, unit_price_baisa, total_baisa, currency, language,
          name, email, phone, notes, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(reference, requestKey, tour.id, tour.region, tour.title[0], tour.title[1],
        body.date, body.guests, unit, unit * body.guests, currency, language,
        name, email, phone, notes, now, now);
      const booking = db.prepare('SELECT * FROM bookings WHERE reference = ?').get(reference);
      return json(res, 201, { booking: publicBooking(booking) });
    }

    if (route === '/api/admin/login' && method === 'POST') {
      const body = await readBody(req);
      limit('login:' + ip, 8, 15 * 60 * 1000);
      limit('login:global', 100, 15 * 60 * 1000);
      const username = typeof body.username === 'string' ? body.username.trim() : '';
      const password = typeof body.password === 'string' ? body.password : '';
      if (!username || !password || username.length > 100 || password.length > 128) {
        throw new HttpError(401, 'invalid_login');
      }
      const admin = db.prepare('SELECT * FROM admins WHERE username = ?').get(username);
      const valid = verifyPassword(password, admin ? admin.password_hash : dummyHash);
      if (!admin || !valid) throw new HttpError(401, 'invalid_login');

      db.prepare('DELETE FROM rate_limits WHERE key = ?').run('login:' + ip);
      const old = cookieToken(req);
      if (old) db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(sha256(old));
      db.prepare('DELETE FROM sessions WHERE expires_at <= ?').run(Date.now());
      const token = crypto.randomBytes(32).toString('base64url');
      const csrf = crypto.randomBytes(32).toString('base64url');
      db.prepare('INSERT INTO sessions (token_hash, admin_id, csrf, expires_at) VALUES (?, ?, ?, ?)')
        .run(sha256(token), admin.id, csrf, Date.now() + SESSION_MS);
      return json(res, 200, { username: admin.username, csrf }, {
        'Set-Cookie': sessionCookie(req, token, SESSION_MS / 1000)
      });
    }

    if (route.startsWith('/api/admin/') || route === '/api/admin') {
      const session = requireAdmin(req);

      if (route === '/api/admin/session' && method === 'GET') {
        return json(res, 200, { username: session.username, csrf: session.csrf });
      }
      if (route === '/api/admin/logout' && method === 'POST') {
        db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(session.token_hash);
        return json(res, 200, { ok: true }, { 'Set-Cookie': sessionCookie(req, '', 0) });
      }
      if (route === '/api/admin/bookings' && method === 'GET') {
        const bookings = filteredBookings(url.searchParams);
        const all = db.prepare('SELECT status, total_baisa, guests FROM bookings').all();
        const active = all.filter(b => b.status !== 'cancelled');
        const stats = {
          total: all.length,
          pending: all.filter(b => b.status === 'pending').length,
          confirmed: all.filter(b => b.status === 'confirmed').length,
          guests: active.reduce((sum, b) => sum + b.guests, 0),
          value: active.reduce((sum, b) => sum + b.total_baisa, 0) / 1000
        };
        return json(res, 200, { bookings, stats });
      }
      if (route === '/api/admin/export' && method === 'GET') {
        const rows = filteredBookings(url.searchParams);
        const header = ['Reference', 'Customer', 'Email', 'Phone', 'Tour', 'Region', 'Tour date', 'Guests', 'Total OMR', 'Status', 'Payment', 'Notes', 'Created at'];
        const lines = [header, ...rows.map(b => [
          b.reference, b.name, b.email, b.phone, b.tourTitle[0], b.region,
          b.date, b.guests, b.total.toFixed(3), b.status, b.payment, b.notes, b.createdAt
        ])];
        return send(res, 200, '\uFEFF' + lines.map(r => r.map(csvCell).join(',')).join('\r\n'), {
          'Content-Type': 'text/csv; charset=utf-8',
          'Content-Disposition': 'attachment; filename="oman-bookings.csv"',
          'Cache-Control': 'no-store'
        });
      }
      const match = route.match(/^\/api\/admin\/bookings\/(\d+)$/);
      if (match && method === 'PATCH') {
        const body = await readBody(req);
        if (!STATUSES.includes(body.status)) throw new HttpError(400, 'invalid_status');
        const id = Number(match[1]);
        const result = db.prepare('UPDATE bookings SET status = ?, updated_at = ? WHERE id = ?')
          .run(body.status, new Date().toISOString(), id);
        if (!result.changes) throw new HttpError(404, 'not_found');
        return json(res, 200, { booking: adminBooking(db.prepare('SELECT * FROM bookings WHERE id = ?').get(id)) });
      }
      if (route === '/api/admin/password' && method === 'POST') {
        const body = await readBody(req);
        limit('password:' + session.admin_id, 8, 15 * 60 * 1000);
        const admin = db.prepare('SELECT * FROM admins WHERE id = ?').get(session.admin_id);
        if (typeof body.currentPassword !== 'string' || body.currentPassword.length > 128 ||
            !verifyPassword(body.currentPassword, admin.password_hash)) {
          throw new HttpError(400, 'invalid_current_password');
        }
        if (typeof body.newPassword !== 'string' || body.newPassword.length < 12 || body.newPassword.length > 128) {
          throw new HttpError(400, 'invalid_new_password');
        }
        db.exec('BEGIN');
        try {
          db.prepare('UPDATE admins SET password_hash = ? WHERE id = ?').run(hashPassword(body.newPassword), admin.id);
          db.prepare('DELETE FROM sessions WHERE admin_id = ?').run(admin.id);
          db.exec('COMMIT');
        } catch (e) {
          db.exec('ROLLBACK');
          throw e;
        }
        return json(res, 200, { ok: true }, { 'Set-Cookie': sessionCookie(req, '', 0) });
      }
      throw new HttpError(404, 'not_found');
    }
    throw new HttpError(404, 'not_found');
  }

  const server = http.createServer(async (req, res) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    res.setHeader('Content-Security-Policy',
      "default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; script-src 'self'; font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'");
    try {
      const url = new URL(req.url, 'http://localhost');
      if (url.pathname === '/api' || url.pathname.startsWith('/api/')) {
        await api(req, res, url);
        return;
      }
      if (!['GET', 'HEAD'].includes(req.method)) throw new HttpError(405, 'invalid_request');
      let decoded;
      try { decoded = decodeURIComponent(url.pathname); } catch { throw new HttpError(400, 'invalid_request'); }
      if (decoded.includes('\0')) throw new HttpError(400, 'invalid_request');
      if (decoded === '/') decoded = '/index.html';
      if (decoded === '/admin' || decoded === '/admin/') decoded = '/admin.html';
      const file = path.resolve(PUBLIC, '.' + decoded);
      if (!file.startsWith(PUBLIC + path.sep)) throw new HttpError(404, 'not_found');
      if (decoded.split('/').some(part => part.startsWith('.'))) throw new HttpError(404, 'not_found');
      let stat;
      try { stat = fs.statSync(file); } catch { throw new HttpError(404, 'not_found'); }
      if (!stat.isFile()) throw new HttpError(404, 'not_found');
      res.writeHead(200, {
        'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream',
        'Content-Length': stat.size,
        'Cache-Control': 'no-cache'
      });
      if (req.method === 'HEAD') return res.end();
      const stream = fs.createReadStream(file);
      stream.on('error', () => res.destroy());
      stream.pipe(res);
    } catch (err) {
      if (res.headersSent) return res.destroy();
      if (err instanceof HttpError) {
        return json(res, err.status, { error: err.code }, err.retryAfter ? { 'Retry-After': String(err.retryAfter) } : {});
      }
      console.error(err);
      return json(res, 500, { error: 'server_error' });
    }
  });
  server.requestTimeout = 30000;
  server.headersTimeout = 15000;
  server.on('close', () => {
    try { db.close(); } catch {}
  });
  return { server, db };
}

if (require.main === module) {
  const { server } = createApp();
  const port = Number(process.env.PORT || 3000);
  const host = process.env.HOST || '127.0.0.1';
  server.listen(port, host, () => {
    console.log(`Oman Journeys is running at http://${host === '0.0.0.0' ? 'localhost' : host}:${port}`);
    console.log(`Admin portal: http://localhost:${port}/admin`);
  });
  for (const signal of ['SIGINT', 'SIGTERM']) {
    process.on(signal, () => server.close(() => process.exit(0)));
  }
}

module.exports = { createApp, hashPassword, verifyPassword, generatePassword, omanToday };
