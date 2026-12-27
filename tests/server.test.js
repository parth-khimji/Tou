'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const crypto = require('node:crypto');
const { createApp, hashPassword } = require('../server');

test('booking persistence, validation and administrator security', async t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'oman-test-'));
  const dataDir = path.join(dir, 'data');
  const password = crypto.randomBytes(20).toString('hex');
  const bootstrapPath = path.join(dir, 'bootstrap.json');
  fs.writeFileSync(bootstrapPath, JSON.stringify({ username: 'owner', passwordHash: hashPassword(password) }));
  let app, base;

  async function start() {
    app = createApp({ dataDir, bootstrapPath, quiet: true });
    await new Promise(resolve => app.server.listen(0, '127.0.0.1', resolve));
    base = `http://127.0.0.1:${app.server.address().port}`;
  }
  async function stop() {
    app.server.closeAllConnections();
    await new Promise(resolve => app.server.close(resolve));
  }
  await start();
  t.after(async () => {
    await stop();
    fs.rmSync(dir, { recursive: true, force: true });
  });

  let cookie = '', csrf = '';
  async function req(route, method = 'GET', body, extra = {}) {
    const res = await fetch(base + route, {
      method,
      headers: {
        'X-Requested-With': 'OmanJourneys',
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(cookie ? { Cookie: cookie } : {}),
        ...(csrf ? { 'X-CSRF-Token': csrf } : {}),
        ...extra
      },
      ...(body !== undefined ? { body: JSON.stringify(body) } : {})
    });
    const type = res.headers.get('content-type') || '';
    return { status: res.status, headers: res.headers, data: type.includes('application/json') ? await res.json() : await res.text() };
  }

  const date = new Date(Date.now() + 5 * 86400000).toISOString().slice(0, 10);
  const payload = {
    tourId: 'damaniyat-snorkel', date, guests: 3, name: 'Test Customer',
    email: 'customer@example.com', phone: '+96891234567', notes: '',
    consent: true, currency: 'USD', language: 'ar', requestKey: crypto.randomUUID(),
    total: 1
  };

  assert.equal((await req('/api/admin/bookings')).status, 401);
  assert.equal((await req('/api/admin/export')).status, 401);
  assert.equal((await req('/api/admin/bookings/1', 'PATCH', { status: 'confirmed' })).status, 401);
  assert.equal((await req('/api/admin/password', 'POST', {})).status, 401);

  for (const file of ['/server.js', '/bootstrap-admin.json', '/data/tourism.sqlite', '/..%2fserver.js']) {
    assert.equal((await req(file)).status, 404);
  }

  assert.equal((await req('/api/bookings', 'POST', { ...payload, date: '2020-01-01' })).status, 400);
  assert.equal((await req('/api/bookings', 'POST', { ...payload, date: '2027-02-30' })).status, 400);
  assert.equal((await req('/api/bookings', 'POST', { ...payload, guests: 0 })).status, 400);
  assert.equal((await req('/api/bookings', 'POST', { ...payload, guests: 1.5 })).status, 400);
  assert.equal((await req('/api/bookings', 'POST', { ...payload, email: 'invalid' })).status, 400);
  assert.equal((await req('/api/bookings', 'POST', payload, { Origin: 'https://example.org' })).status, 403);

  const created = await req('/api/bookings', 'POST', payload);
  assert.equal(created.status, 201);
  assert.equal(created.data.booking.total, 114);
  assert.equal(created.data.booking.status, 'pending');
  assert.equal(created.data.booking.payment, 'pay_on_arrival');
  assert.equal(created.data.booking.email, undefined);

  const repeated = await req('/api/bookings', 'POST', payload);
  assert.equal(repeated.status, 200);
  assert.equal(repeated.data.booking.reference, created.data.booking.reference);

  await stop();
  await start();

  const login = await req('/api/admin/login', 'POST', { username: 'owner', password });
  assert.equal(login.status, 200);
  const setCookie = login.headers.get('set-cookie');
  assert.match(setCookie, /HttpOnly/);
  assert.match(setCookie, /SameSite=Strict/);
  cookie = setCookie.split(';')[0];
  csrf = login.data.csrf;

  const stored = app.db.prepare('SELECT password_hash FROM admins').get().password_hash;
  assert.match(stored, /^scrypt\$/);
  assert(!stored.includes(password));

  const list = await req('/api/admin/bookings');
  assert.equal(list.data.bookings.length, 1);
  const id = list.data.bookings[0].id;
  assert.equal((await req('/api/admin/bookings?q=nobody')).data.bookings.length, 0);
  assert.equal((await req('/api/admin/bookings?region=damaniyat')).data.bookings.length, 1);

  assert.equal((await req(`/api/admin/bookings/${id}`, 'PATCH', { status: 'confirmed' }, { 'X-CSRF-Token': 'bad' })).status, 403);
  assert.equal((await req(`/api/admin/bookings/${id}`, 'PATCH', { status: 'unknown' })).status, 400);
  const updated = await req(`/api/admin/bookings/${id}`, 'PATCH', { status: 'confirmed' });
  assert.equal(updated.data.booking.status, 'confirmed');

  const exported = await req('/api/admin/export');
  assert.equal(exported.status, 200);
  assert(exported.data.includes(created.data.booking.reference));

  assert.equal((await req('/api/admin/logout', 'POST', {})).status, 200);
  assert.equal((await req('/api/admin/bookings')).status, 401);
  cookie = ''; csrf = '';

  const second = await req('/api/admin/login', 'POST', { username: 'owner', password });
  cookie = second.headers.get('set-cookie').split(';')[0];
  csrf = second.data.csrf;
  const newPassword = crypto.randomBytes(20).toString('hex');
  assert.equal((await req('/api/admin/password', 'POST', { currentPassword: 'wrong', newPassword })).status, 400);
  assert.equal((await req('/api/admin/password', 'POST', { currentPassword: password, newPassword })).status, 200);
  assert.equal((await req('/api/admin/bookings')).status, 401);
  cookie = ''; csrf = '';

  for (let i = 0; i < 8; i++) {
    assert.equal((await req('/api/admin/login', 'POST', { username: 'owner', password: 'incorrect' })).status, 401);
  }
  const limited = await req('/api/admin/login', 'POST', { username: 'owner', password: newPassword });
  assert.equal(limited.status, 429);
  assert(limited.headers.get('retry-after'));
});
