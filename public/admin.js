'use strict';

(() => {
  const $ = s => document.querySelector(s);
  const $$ = s => [...document.querySelectorAll(s)];
  let session = null;
  let catalog = null;
  let bookings = [];
  let stats = null;
  let page = 1;
  let sequence = 0;
  let dialogMode = null;
  let selectedId = null;
  let searchTimer;
  const pageSize = 10;
  const statuses = ['pending', 'confirmed', 'completed', 'cancelled'];

  function setError(selector, code) {
    const el = $(selector);
    if (!el) return;
    el.hidden = !code;
    el.dataset.error = code || '';
    el.textContent = code ? t(code) : '';
  }

  function translateCurrency() {
    $$('[data-currency]').forEach(el => {
      el.textContent = preferences.lang === 'ar'
        ? (el.dataset.currency === 'OMR' ? 'ر.ع.' : 'دولار')
        : el.dataset.currency;
    });
  }

  function options(select, entries) {
    const value = select.value;
    select.innerHTML = entries.map(([v, label]) => `<option value="${esc(v)}">${esc(label)}</option>`).join('');
    select.value = value;
  }

  function showLogin(message = null) {
    sequence++;
    session = null;
    bookings = [];
    stats = null;
    $('#bookingRows').innerHTML = '';
    $('#stats').innerHTML = '';
    $('#adminResults').textContent = '';
    $('#pagination').innerHTML = '';
    $('#adminDialog').close();
    $('#adminDialog').innerHTML = '';
    dialogMode = null;
    $('#dashboard').hidden = true;
    $('#adminLoading').hidden = true;
    $('#loginView').hidden = false;
    setError('#loginError', message);
  }

  async function adminApi(path, opts = {}) {
    try {
      return await api(path, {
        ...opts,
        headers: { ...(session ? { 'X-CSRF-Token': session.csrf } : {}), ...(opts.headers || {}) }
      });
    } catch (err) {
      if (err.status === 401) showLogin('unauthorized');
      throw err;
    }
  }

  function query() {
    const p = new URLSearchParams();
    const values = {
      q: $('#adminSearch').value.trim(),
      status: $('#adminStatus').value,
      region: $('#adminRegion').value,
      date: $('#adminDate').value
    };
    for (const [k, v] of Object.entries(values)) if (v) p.set(k, v);
    return p.toString();
  }

  async function loadBookings() {
    if (!session) return;
    const current = ++sequence;
    try {
      const data = await adminApi('/api/admin/bookings?' + query());
      if (current !== sequence || !session) return;
      bookings = data.bookings;
      stats = data.stats;
      setError('#adminError', null);
      render();
    } catch (err) {
      if (session) setError('#adminError', err.code || 'server_error');
    }
  }

  function statusOptions(value) {
    return statuses.map(s => `<option value="${s}" ${s === value ? 'selected' : ''}>${esc(t(s))}</option>`).join('');
  }

  function render() {
    options($('#adminStatus'), [['', t('allStatuses')], ...statuses.map(s => [s, t(s)])]);
    options($('#adminRegion'), [['', t('allDestinations')], ...Object.entries(catalog?.regions || {}).map(([k, r]) => [k, local(r.name)])]);
    if (!session || !stats) return;
    $('#adminUsername').textContent = session.username;
    const cards = [
      ['totalBookings', num(stats.total)],
      ['pendingBookings', num(stats.pending)],
      ['activeGuests', num(stats.guests)],
      ['bookingValue', money(stats.value)]
    ];
    $('#stats').innerHTML = cards.map(([key, value]) =>
      `<article class="stat-card"><span>${esc(t(key))}</span><strong>${esc(value)}</strong></article>`
    ).join('');
    const pages = Math.max(1, Math.ceil(bookings.length / pageSize));
    page = Math.min(page, pages);
    const visible = bookings.slice((page - 1) * pageSize, page * pageSize);
    $('#adminResults').textContent = t('showing', { n: bookings.length, total: stats.total });
    $('#bookingRows').innerHTML = visible.map(b => `
      <tr data-booking="${b.id}">
        <td data-label="${esc(t('customer'))}">
          <strong dir="auto">${esc(b.name)}</strong>
          <a href="mailto:${esc(b.email)}" dir="ltr">${esc(b.email)}</a>
          <a href="tel:${esc(b.phone.replace(/[^+\d]/g, ''))}" dir="ltr">${esc(b.phone)}</a>
        </td>
        <td data-label="${esc(t('tour'))}">
          <strong>${esc(local(b.tourTitle))}</strong>
          <span class="table-sub">${esc(local(catalog.regions[b.region]?.name))}</span>
          <span class="table-sub reference" dir="ltr">${esc(b.reference)}</span>
        </td>
        <td data-label="${esc(t('travelDate'))}">${esc(formatDate(b.date))}</td>
        <td data-label="${esc(t('guests'))}">${num(b.guests)}</td>
        <td data-label="${esc(t('total'))}"><strong>${esc(money(b.total))}</strong></td>
        <td data-label="${esc(t('status'))}">
          <select class="status-select status-${esc(b.status)}" data-status="${b.id}" aria-label="${esc(t('statusFor') + ' ' + b.reference)}">${statusOptions(b.status)}</select>
        </td>
        <td data-label="${esc(t('actions'))}"><button type="button" class="text-button" data-view="${b.id}">${esc(t('actions'))}</button></td>
      </tr>`).join('');
    $('.table-wrap').hidden = bookings.length === 0;
    $('#adminEmpty').hidden = bookings.length !== 0;
    $('#adminEmpty').innerHTML = `<span class="empty-symbol" aria-hidden="true">✧</span>
      <h3>${esc(t(stats.total ? 'noMatches' : 'noBookings'))}</h3>
      <p>${esc(t(stats.total ? 'noMatchesText' : 'noBookingsText'))}</p>`;
    $('#pagination').innerHTML = pages > 1 ? `
      <button type="button" class="button button-outline small" data-page-step="-1" ${page === 1 ? 'disabled' : ''}>${esc(t('previous'))}</button>
      <span>${esc(t('page', { n: page, total: pages }))}</span>
      <button type="button" class="button button-outline small" data-page-step="1" ${page === pages ? 'disabled' : ''}>${esc(t('next'))}</button>` : '';
  }

  function closeButton() {
    return `<button type="button" class="modal-close" data-admin-close aria-label="${esc(t('closeDialog'))}">×</button>`;
  }

  function dateTime(value) {
    return new Intl.DateTimeFormat(preferences.lang === 'ar' ? 'ar-OM' : 'en-GB', {
      dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Muscat'
    }).format(new Date(value)) + (preferences.lang === 'ar' ? ' (توقيت عُمان)' : ' (Oman time)');
  }

  function renderDetails() {
    const b = bookings.find(x => x.id === selectedId);
    if (!b) { $('#adminDialog').close(); return; }
    const rows = [
      ['reference', `<bdi dir="ltr">${esc(b.reference)}</bdi>`],
      ['customer', `<bdi>${esc(b.name)}</bdi>`],
      ['email', `<a href="mailto:${esc(b.email)}" dir="ltr">${esc(b.email)}</a>`],
      ['phone', `<a href="tel:${esc(b.phone.replace(/[^+\d]/g, ''))}" dir="ltr">${esc(b.phone)}</a>`],
      ['tour', esc(local(b.tourTitle))],
      ['destination', esc(local(catalog.regions[b.region]?.name))],
      ['travelDate', esc(formatDate(b.date))],
      ['guests', num(b.guests)],
      ['total', esc(money(b.total))],
      ['payment', esc(t('payArrival'))],
      ['preferredLanguage', esc(t(b.language === 'ar' ? 'arabic' : 'english'))],
      ['notes', b.notes ? `<span class="preserve-lines" dir="auto">${esc(b.notes)}</span>` : esc(t('none'))],
      ['createdAt', esc(dateTime(b.createdAt))],
      ['updatedAt', esc(dateTime(b.updatedAt))],
      ['status', `<select class="status-select status-${esc(b.status)}" data-status="${b.id}" aria-label="${esc(t('status'))}">${statusOptions(b.status)}</select>`]
    ];
    $('#adminDialog').innerHTML = `${closeButton()}<div class="modal-content">
      <h2 id="adminDialogTitle">${esc(t('bookingDetails'))}</h2>
      <dl class="success-details admin-details">${rows.map(([k, v]) => `<div><dt>${esc(t(k))}</dt><dd>${v}</dd></div>`).join('')}</dl>
      <p class="form-error" id="dialogError" role="alert" hidden></p>
    </div>`;
  }

  function openPassword() {
    dialogMode = 'password';
    $('#adminDialog').innerHTML = `${closeButton()}<div class="modal-content">
      <h2 id="adminDialogTitle" data-i18n="changePassword"></h2>
      <p class="muted" data-i18n="passwordHelp"></p>
      <form id="passwordForm" class="stack-form">
        <label><span data-i18n="currentPassword"></span><input type="password" name="currentPassword" autocomplete="current-password" required maxlength="128" dir="ltr"></label>
        <label><span data-i18n="newPassword"></span><input type="password" name="newPassword" autocomplete="new-password" required minlength="12" maxlength="128" dir="ltr"></label>
        <p class="form-error" id="dialogError" role="alert" hidden></p>
        <button type="submit" class="button button-dark full" data-i18n="changePassword"></button>
      </form>
    </div>`;
    applyLanguage();
    $('#passwordForm').noValidate = true;
    $('#passwordForm').addEventListener('submit', async e => {
      e.preventDefault();
      const form = e.currentTarget;
      const currentPassword = form.elements.currentPassword.value;
      const newPassword = form.elements.newPassword.value;
      if (newPassword.length < 12 || newPassword.length > 128) {
        setError('#dialogError', 'invalid_new_password');
        return;
      }
      const button = form.querySelector('button[type="submit"]');
      button.disabled = true;
      try {
        await adminApi('/api/admin/password', { method: 'POST', body: { currentPassword, newPassword } });
        showLogin();
        toast('passwordChanged');
      } catch (err) {
        setError('#dialogError', err.code || 'server_error');
        button.disabled = false;
      }
    });
    openDialog();
  }

  function openDialog() {
    if (!$('#adminDialog').open) $('#adminDialog').showModal();
    document.body.classList.add('modal-open');
  }

  async function enterDashboard(data) {
    session = data;
    $('#loginView').hidden = true;
    $('#dashboard').hidden = false;
    $('#adminLoading').hidden = true;
    if (!catalog) {
      try { catalog = await api('/api/catalog'); }
      catch (err) { setError('#adminError', err.code || 'server_error'); return; }
    }
    await loadBookings();
  }

  $('#loginForm').addEventListener('submit', async e => {
    e.preventDefault();
    const button = $('#loginButton');
    if (button.disabled) return;
    setError('#loginError', null);
    button.disabled = true;
    button.dataset.i18n = 'signingIn';
    button.textContent = t('signingIn');
    try {
      const data = await api('/api/admin/login', {
        method: 'POST',
        body: { username: $('#username').value, password: $('#password').value }
      });
      $('#password').value = '';
      await enterDashboard(data);
    } catch (err) {
      setError('#loginError', err.code || 'server_error');
    } finally {
      button.disabled = false;
      button.dataset.i18n = 'signIn';
      button.textContent = t('signIn');
    }
  });

  $('#togglePassword').addEventListener('click', () => {
    const input = $('#password');
    const show = input.type === 'password';
    input.type = show ? 'text' : 'password';
    $('#togglePassword').dataset.i18n = show ? 'hidePassword' : 'showPassword';
    $('#togglePassword').textContent = t(show ? 'hidePassword' : 'showPassword');
  });

  $('#logout').addEventListener('click', async () => {
    try {
      await adminApi('/api/admin/logout', { method: 'POST', body: {} });
      showLogin();
    } catch (err) {
      if (session) setError('#adminError', err.code || 'server_error');
    }
  });

  $('#changePassword').addEventListener('click', openPassword);
  $('#refresh').addEventListener('click', async () => {
    if (!catalog && session) await enterDashboard(session);
    else await loadBookings();
  });
  $('#export').addEventListener('click', async () => {
    try {
      await adminApi('/api/admin/session');
      const a = document.createElement('a');
      a.href = '/api/admin/export?' + query();
      a.download = 'oman-bookings.csv';
      a.click();
    } catch (err) {
      if (session) setError('#adminError', err.code || 'server_error');
    }
  });

  $('#adminSearch').addEventListener('input', () => {
    clearTimeout(searchTimer);
    page = 1;
    searchTimer = setTimeout(loadBookings, 200);
  });
  for (const id of ['adminStatus', 'adminRegion', 'adminDate']) {
    $('#' + id).addEventListener('change', () => { page = 1; loadBookings(); });
  }
  $('#adminClear').addEventListener('click', () => {
    clearTimeout(searchTimer);
    for (const id of ['adminSearch', 'adminStatus', 'adminRegion', 'adminDate']) $('#' + id).value = '';
    page = 1;
    loadBookings();
  });

  document.addEventListener('change', async e => {
    const select = e.target.closest('[data-status]');
    if (!select) return;
    const id = Number(select.dataset.status);
    const previous = bookings.find(b => b.id === id)?.status;
    select.disabled = true;
    try {
      await adminApi('/api/admin/bookings/' + id, { method: 'PATCH', body: { status: select.value } });
      await loadBookings();
      if (dialogMode === 'details' && $('#adminDialog').open) {
        if (bookings.some(b => b.id === id)) renderDetails();
        else $('#adminDialog').close();
      }
      toast('statusUpdated');
    } catch (err) {
      if (previous) select.value = previous;
      select.disabled = false;
      setError($('#adminDialog').open ? '#dialogError' : '#adminError', err.code || 'server_error');
    }
  });

  document.addEventListener('click', e => {
    const view = e.target.closest('[data-view]');
    if (view) {
      selectedId = Number(view.dataset.view);
      dialogMode = 'details';
      renderDetails();
      openDialog();
    }
    if (e.target.closest('[data-admin-close]')) $('#adminDialog').close();
    const step = e.target.closest('[data-page-step]');
    if (step) {
      page += Number(step.dataset.pageStep);
      render();
      $('.admin-panel').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    }
  });

  $('#adminDialog').addEventListener('close', () => {
    document.body.classList.remove('modal-open');
    dialogMode = null;
  });
  $('#adminDialog').addEventListener('click', e => {
    if (e.target !== $('#adminDialog')) return;
    const r = e.target.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) e.target.close();
  });

  initPreferences(() => {
    translateCurrency();
    render();
    if ($('#adminDialog').open && dialogMode === 'details') renderDetails();
    $$('[data-error]').forEach(el => { if (el.dataset.error) el.textContent = t(el.dataset.error); });
    refreshToast();
  });
  translateCurrency();

  async function init() {
    try {
      const data = await api('/api/admin/session');
      await enterDashboard(data);
    } catch (err) {
      showLogin(err.status === 401 ? null : (err.code || 'server_error'));
    }
  }

  window.addEventListener('pageshow', async e => {
    if (e.persisted) {
      try {
        const data = await api('/api/admin/session');
        await enterDashboard(data);
      } catch { showLogin(); }
    }
  });

  setInterval(() => {
    if (session && !document.hidden && !$('#adminDialog').open && !document.activeElement?.matches('select')) {
      loadBookings();
    }
  }, 30000);

  init();
})();
