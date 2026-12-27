'use strict';

(() => {
  const $ = (s, root = document) => root.querySelector(s);
  const $$ = (s, root = document) => [...root.querySelectorAll(s)];
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  let catalog = null;
  let credits = null;
  const state = {
    region: '', category: '', search: '', sort: 'featured', savedOnly: false,
    date: '', slide: 0, paused: reduced.matches
  };
  let saved = new Set();
  try {
    const value = JSON.parse(localStorage.getItem('oman-saved') || '[]');
    if (Array.isArray(value)) saved = new Set(value);
  } catch {}

  let detailId = null;
  let booking = null;
  let infoType = null;
  let galleryIndex = 0;
  const gallery = [
    ['wahiba-camels.jpg', 'wahiba'],
    ['damaniyat.jpg', 'damaniyat'],
    ['salalah-waterfall.jpg', 'salalah'],
    ['wahiba-sands.jpg', 'wahiba'],
    ['salalah-mughsail.jpg', 'salalah'],
    ['damaniyat-beach.jpg', 'damaniyat']
  ];
  const regionKeys = ['wahiba', 'damaniyat', 'salalah'];
  const tourById = id => catalog?.tours.find(t => t.id === id);
  const imgPath = name => '/images/' + name;

  function today() {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Muscat', year: 'numeric', month: '2-digit', day: '2-digit'
    }).format(new Date());
  }
  function dateRange() {
    const now = today();
    const min = new Date(now + 'T00:00:00Z');
    min.setUTCDate(min.getUTCDate() + 1);
    const max = new Date(now + 'T00:00:00Z');
    max.setUTCFullYear(max.getUTCFullYear() + 2);
    return { min: min.toISOString().slice(0, 10), max: max.toISOString().slice(0, 10) };
  }
  function validDate(value) {
    const { min, max } = dateRange();
    return Boolean(value && value >= min && value <= max);
  }
  function scrollTo(id) {
    $('#' + id)?.scrollIntoView({ behavior: reduced.matches ? 'auto' : 'smooth', block: 'start' });
  }
  function options(select, entries, value) {
    select.innerHTML = entries.map(([v, label]) => `<option value="${esc(v)}">${esc(label)}</option>`).join('');
    select.value = value;
  }
  function closeButton() {
    return `<button type="button" class="modal-close" data-close aria-label="${esc(t('closeDialog'))}">×</button>`;
  }
  function openDialog(dialog) {
    if (!dialog.open) dialog.showModal();
    document.body.classList.add('modal-open');
  }
  function photo(name, region, alt = '', extra = '') {
    const alternate = catalog?.regions[region]?.image;
    return `<img src="${esc(imgPath(name))}" alt="${esc(alt)}" loading="lazy" decoding="async" ${alternate ? `data-alternate="${esc(imgPath(alternate))}"` : ''} ${extra}>`;
  }

  function renderHero() {
    $$('.hero-slide').forEach((slide, i) => slide.classList.toggle('active', i === state.slide));
    if (!catalog) return;
    $('#heroLocation').textContent = local(catalog.regions[regionKeys[state.slide]].name) + ' · ' + t('heroLocation');
    $('#slideControls').innerHTML = regionKeys.map((r, i) => `
      <button type="button" class="slide-dot ${i === state.slide ? 'active' : ''}" data-slide="${i}"
        aria-label="${esc(t('showSlide') + ': ' + local(catalog.regions[r].name))}"
        aria-pressed="${i === state.slide}"><span></span></button>
    `).join('') + `<button type="button" class="slide-pause" id="slidePause" aria-label="${esc(t(state.paused ? 'play' : 'pause'))}">${state.paused ? '▶' : 'Ⅱ'}</button>`;
  }

  function renderDestinations() {
    $('#destinationGrid').innerHTML = regionKeys.map((key, i) => {
      const r = catalog.regions[key];
      return `<button type="button" class="destination-card tilt" data-destination="${key}">
        ${photo(r.image, key, local(r.name))}
        <span class="destination-shade"></span>
        <span class="destination-number">0${i + 1}</span>
        <span class="destination-content">
          <span class="destination-tag">${esc(local(r.tag))}</span>
          <span class="destination-title">${esc(local(r.name))}</span>
          <span class="destination-description">${esc(local(r.description))}</span>
          <span class="destination-link">${esc(t('explore'))}<span class="arrow" aria-hidden="true">↗</span></span>
        </span>
      </button>`;
    }).join('');
  }

  function renderFilters() {
    const regions = [['', t('allDestinations')], ...regionKeys.map(k => [k, local(catalog.regions[k].name)])];
    const categories = [['', t('allActivities')], ...['adventure', 'nature', 'culture'].map(k => [k, t(k)])];
    options($('#finderRegion'), regions, state.region);
    options($('#finderCategory'), categories, state.category);
    options($('#categoryFilter'), categories, state.category);
    options($('#sortTours'), [['featured', t('sortFeatured')], ['low', t('sortLow')], ['high', t('sortHigh')]], state.sort);
    $('#filterTabs').innerHTML = regions.map(([key, label]) =>
      `<button type="button" class="filter-tab ${state.region === key ? 'active' : ''}" data-filter="${key}" aria-pressed="${state.region === key}">${esc(label)}</button>`
    ).join('');
    $('#savedFilter').setAttribute('aria-pressed', String(state.savedOnly));
    $('#savedFilter').classList.toggle('active', state.savedOnly);
    $('#savedCount').textContent = num([...saved].filter(id => tourById(id)).length);
    const range = dateRange();
    Object.assign($('#finderDate'), range);
  }

  function renderTours(animate = false) {
    if (!catalog) return;
    const q = state.search.trim().toLocaleLowerCase();
    let tours = catalog.tours.filter(tour => {
      if (state.region && tour.region !== state.region) return false;
      if (state.category && tour.category !== state.category) return false;
      if (state.savedOnly && !saved.has(tour.id)) return false;
      if (q) {
        const hay = [...tour.title, ...tour.description, ...catalog.regions[tour.region].name].join(' ').toLocaleLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
    if (state.sort === 'low') tours.sort((a, b) => a.price - b.price);
    if (state.sort === 'high') tours.sort((a, b) => b.price - a.price);
    $('#tourResults').textContent = t('results', { n: tours.length });
    if (!tours.length) {
      $('#tourGrid').innerHTML = `<div class="empty-state"><span class="empty-symbol" aria-hidden="true">✧</span><h3>${esc(t('noTours'))}</h3><p>${esc(t('noToursText'))}</p><button type="button" class="button button-dark" data-clear>${esc(t('clearFilters'))}</button></div>`;
      return;
    }
    $('#tourGrid').innerHTML = tours.map((tour, i) => `
      <article class="tour-card ${animate ? 'enter' : ''}" style="--delay:${Math.min(i, 8) * 45}ms">
        <div class="tour-image">
          <button type="button" class="image-button" data-detail="${tour.id}" aria-label="${esc(t('viewDetails') + ': ' + local(tour.title))}">
            ${photo(tour.image, tour.region, local(tour.title))}
          </button>
          <span class="tour-region">${esc(local(catalog.regions[tour.region].name))}</span>
          <button type="button" class="save-button ${saved.has(tour.id) ? 'saved' : ''}" data-save="${tour.id}"
            aria-pressed="${saved.has(tour.id)}" aria-label="${esc(t(saved.has(tour.id) ? 'unsave' : 'save') + ': ' + local(tour.title))}">${saved.has(tour.id) ? '♥' : '♡'}</button>
        </div>
        <div class="tour-body">
          <div class="tour-meta"><span>◷ ${esc(local(tour.duration))}</span><span>${esc(local(tour.level))}</span></div>
          <h3><button type="button" data-detail="${tour.id}">${esc(local(tour.title))}</button></h3>
          <p>${esc(local(tour.description))}</p>
          <div class="tour-bottom">
            <div class="price"><strong>${esc(money(tour.price))}</strong><span>${esc(t('perPerson'))}</span></div>
            <button type="button" class="button button-dark small" data-book="${tour.id}">${esc(t('bookNow'))}<span class="arrow" aria-hidden="true">↗</span></button>
          </div>
        </div>
      </article>`).join('');
  }

  function syncFilters(animate = true) {
    renderFilters();
    renderTours(animate);
  }

  function clearFilters() {
    Object.assign(state, { region: '', category: '', search: '', sort: 'featured', savedOnly: false });
    $('#tourSearch').value = '';
    syncFilters();
  }

  function renderGallery() {
    $('#galleryGrid').innerHTML = gallery.map(([name, region], i) => `
      <button type="button" class="gallery-item" data-gallery="${i}" aria-label="${esc(t('openPhoto') + ': ' + local(catalog.regions[region].name))}">
        ${photo(name, region, local(catalog.regions[region].name))}
        <span class="gallery-caption"><span>${esc(local(catalog.regions[region].name))}</span><span aria-hidden="true">↗</span></span>
      </button>`).join('');
  }

  function renderMarquee() {
    const items = ['marquee1', 'marquee2', 'marquee3', 'marquee4'];
    const group = items.map(k => `<span>${esc(t(k))}</span><i>✧</i>`).join('');
    $('#marquee').innerHTML = `<div>${group}${group}</div><div>${group}${group}</div>`;
  }

  function renderDetail() {
    const tour = tourById(detailId);
    if (!tour) return;
    $('#detailDialog').innerHTML = `
      ${closeButton()}
      <div class="detail-image">${photo(tour.image, tour.region, local(tour.title))}</div>
      <div class="modal-content">
        <p class="eyebrow">${esc(local(catalog.regions[tour.region].name))}</p>
        <h2 id="detailTitle">${esc(local(tour.title))}</h2>
        <p class="muted">${esc(local(tour.description))}</p>
        <dl class="detail-facts">
          <div><dt>${esc(t('duration'))}</dt><dd>${esc(local(tour.duration))}</dd></div>
          <div><dt>${esc(t('difficulty'))}</dt><dd>${esc(local(tour.level))}</dd></div>
          <div><dt>${esc(t('groupSize'))}</dt><dd>${num(tour.maxGuests)}</dd></div>
          <div><dt>${esc(t('meeting'))}</dt><dd>${esc(local(tour.meeting))}</dd></div>
        </dl>
        <h3>${esc(t('included'))}</h3>
        <ul class="included">${tour.includes.map(x => `<li>${esc(local(x))}</li>`).join('')}</ul>
        <p class="fine-print">${esc(t('seasonal'))}</p>
        <div class="modal-footer">
          <div class="price"><strong>${esc(money(tour.price))}</strong><span>${esc(t('perPerson'))}</span></div>
          <button type="button" class="button button-dark" data-book="${tour.id}">${esc(t('bookNow'))}<span class="arrow" aria-hidden="true">↗</span></button>
        </div>
      </div>`;
  }

  function requestKey() {
    if (window.crypto.randomUUID) return window.crypto.randomUUID();
    return [...crypto.getRandomValues(new Uint8Array(24))].map(b => b.toString(16).padStart(2, '0')).join('');
  }

  function openBooking(id) {
    const tour = tourById(id);
    if (!tour) return;
    if ($('#detailDialog').open) $('#detailDialog').close();
    booking = { tourId: id, key: requestKey(), submitting: false, result: null, error: null, lastPayload: null };
    const range = dateRange();
    $('#bookingDialog').innerHTML = `
      ${closeButton()}
      <div class="booking-layout">
        <aside class="booking-aside">
          <div id="bookingImage"></div>
          <div class="booking-summary">
            <p class="eyebrow light" id="bookingRegion"></p>
            <h3 id="bookingTour"></h3>
            <p id="bookingDuration"></p>
            <div class="summary-line"><span data-i18n="perPerson"></span><strong id="bookingUnit"></strong></div>
            <div class="summary-total"><span data-i18n="total"></span><strong id="bookingTotal" aria-live="polite"></strong></div>
            <p class="summary-payment" data-i18n="payArrival"></p>
          </div>
        </aside>
        <div class="booking-main">
          <h2 id="bookingTitle" data-i18n="bookingTitle"></h2>
          <p class="muted" data-i18n="bookingSubtitle"></p>
          <form id="bookingForm" novalidate>
            <label><span data-i18n="chooseTour"></span><select name="tourId" id="bookingSelect" required></select></label>
            <div class="form-row">
              <label><span data-i18n="travelDate"></span><input type="date" name="date" required min="${range.min}" max="${range.max}" value="${esc(validDate(state.date) ? state.date : '')}"></label>
              <div class="field"><label for="guestInput" data-i18n="guests"></label>
                <div class="guest-control">
                  <button type="button" data-guest="-1" data-i18n-aria-label="decrease">−</button>
                  <input id="guestInput" type="number" name="guests" min="1" max="${tour.maxGuests}" step="1" value="2" required>
                  <button type="button" data-guest="1" data-i18n-aria-label="increase">+</button>
                </div>
              </div>
            </div>
            <label><span data-i18n="fullName"></span><input name="name" autocomplete="name" required minlength="2" maxlength="100" dir="auto" data-i18n-placeholder="namePlaceholder"></label>
            <div class="form-row">
              <label><span data-i18n="email"></span><input type="email" name="email" autocomplete="email" required maxlength="160" dir="ltr" placeholder="name@example.com"></label>
              <label><span data-i18n="phone"></span><input type="tel" name="phone" autocomplete="tel" required minlength="7" maxlength="30" dir="ltr" placeholder="+968 9123 4567"></label>
            </div>
            <label><span data-i18n="notes"></span><textarea name="notes" rows="2" maxlength="1000" dir="auto" data-i18n-placeholder="notesPlaceholder"></textarea></label>
            <label class="checkbox"><input type="checkbox" name="consent" required><span data-i18n="consent"></span></label>
            <p class="form-error" id="bookingError" role="alert" hidden></p>
            <button class="button button-dark full" type="submit" id="submitBooking"></button>
          </form>
        </div>
      </div>`;
    translateBooking();
    $('#bookingForm').addEventListener('submit', submitBooking);
    $('#bookingForm').addEventListener('input', e => {
      e.target.removeAttribute('aria-invalid');
      booking.error = null;
      showError($('#bookingError'), null);
      updateBookingSummary();
    });
    $('#bookingSelect').addEventListener('change', e => {
      booking.tourId = e.target.value;
      const selected = tourById(booking.tourId);
      const input = $('#guestInput');
      input.max = selected.maxGuests;
      if (Number(input.value) > selected.maxGuests) input.value = selected.maxGuests;
      renderBookingImage();
      updateBookingSummary();
    });
    openDialog($('#bookingDialog'));
  }

  function renderBookingImage() {
    const tour = tourById(booking.tourId);
    $('#bookingImage').innerHTML = photo(tour.image, tour.region, local(tour.title));
  }

  function updateBookingSummary() {
    if (!booking || booking.result) return;
    const tour = tourById(booking.tourId);
    const guests = Number($('#guestInput').value);
    $('#bookingRegion').textContent = local(catalog.regions[tour.region].name);
    $('#bookingTour').textContent = local(tour.title);
    $('#bookingDuration').textContent = local(tour.duration);
    $('#bookingUnit').textContent = money(tour.price);
    $('#bookingTotal').textContent = money(tour.price * (Number.isInteger(guests) && guests > 0 ? guests : 0));
    $('[data-guest="-1"]').disabled = guests <= 1;
    $('[data-guest="1"]').disabled = guests >= tour.maxGuests;
  }

  function showError(el, code) {
    if (!el) return;
    el.hidden = !code;
    el.dataset.error = code || '';
    el.textContent = code ? t(code) : '';
  }

  function translateBooking() {
    if (!booking) return;
    if (booking.result) {
      renderSuccess();
      return;
    }
    applyLanguage();
    options($('#bookingSelect'), catalog.tours.map(tour => [
      tour.id, local(catalog.regions[tour.region].name) + ' — ' + local(tour.title)
    ]), booking.tourId);
    const image = $('#bookingImage img');
    if (!image) renderBookingImage();
    else image.alt = local(tourById(booking.tourId).title);
    $('#submitBooking').textContent = t(booking.submitting ? 'submitting' : 'submitBooking');
    $('#submitBooking').disabled = booking.submitting;
    showError($('#bookingError'), booking.error);
    updateBookingSummary();
  }

  function normalizeDigits(value) {
    return value.replace(/[٠-٩]/g, c => String(c.charCodeAt(0) - 1632))
      .replace(/[۰-۹]/g, c => String(c.charCodeAt(0) - 1776));
  }

  async function submitBooking(e) {
    e.preventDefault();
    if (!booking || booking.submitting) return;
    const form = e.currentTarget;
    const data = new FormData(form);
    const tour = tourById(booking.tourId);
    const payload = {
      tourId: booking.tourId,
      date: data.get('date'),
      guests: Number(data.get('guests')),
      name: String(data.get('name') || '').trim(),
      email: String(data.get('email') || '').trim(),
      phone: normalizeDigits(String(data.get('phone') || '').trim()),
      notes: String(data.get('notes') || '').trim(),
      consent: form.elements.consent.checked,
      currency: preferences.currency,
      language: preferences.lang
    };
    let error = null;
    let field = null;
    const fail = (code, name) => { if (!error) { error = code; field = name; } };
    if (!validDate(payload.date)) fail('invalid_date', 'date');
    if (!Number.isInteger(payload.guests) || payload.guests < 1 || payload.guests > tour.maxGuests) fail('invalid_guests', 'guests');
    if (payload.name.length < 2 || payload.name.length > 100) fail('invalid_name', 'name');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payload.email)) fail('invalid_email', 'email');
    const digits = payload.phone.replace(/\D/g, '');
    if (!/^\+?[0-9 ()-]+$/.test(payload.phone) || digits.length < 7 || digits.length > 15) fail('invalid_phone', 'phone');
    if (!payload.consent) fail('invalid_consent', 'consent');
    $$('[aria-invalid]', form).forEach(el => el.removeAttribute('aria-invalid'));
    if (error) {
      booking.error = error;
      showError($('#bookingError'), error);
      const input = form.elements[field];
      input.setAttribute('aria-invalid', 'true');
      input.focus();
      return;
    }

    // Keep the same key when retrying an unchanged request after a network failure.
    const fingerprint = JSON.stringify([payload.tourId, payload.date, payload.guests, payload.name, payload.email, payload.phone, payload.notes]);
    if (booking.lastPayload && booking.lastPayload !== fingerprint) booking.key = requestKey();
    booking.lastPayload = fingerprint;
    payload.requestKey = booking.key;
    booking.submitting = true;
    booking.error = null;
    const controls = $$('input, select, textarea, button', form);
    controls.forEach(el => { el.disabled = true; });
    translateBooking();
    try {
      const response = await api('/api/bookings', { method: 'POST', body: payload });
      booking.result = response.booking;
      booking.submitting = false;
      renderSuccess();
    } catch (err) {
      booking.submitting = false;
      booking.error = err.code || 'server_error';
      controls.forEach(el => { el.disabled = false; });
      translateBooking();
    }
  }

  function renderSuccess() {
    const b = booking.result;
    $('#bookingDialog').innerHTML = `
      ${closeButton()}
      <div class="success-content">
        <div class="success-icon" aria-hidden="true">✓</div>
        <p class="eyebrow">${esc(t(b.status))}</p>
        <h2 id="bookingTitle">${esc(t('successTitle'))}</h2>
        <p class="muted">${esc(t('successText'))}</p>
        <div class="reference-box">
          <span>${esc(t('reference'))}</span>
          <strong dir="ltr">${esc(b.reference)}</strong>
          <button type="button" class="text-button" id="copyReference">${esc(t('copy'))}</button>
        </div>
        <dl class="success-details">
          <div><dt>${esc(t('tour'))}</dt><dd>${esc(local(b.tourTitle))}</dd></div>
          <div><dt>${esc(t('travelDate'))}</dt><dd>${esc(formatDate(b.date))}</dd></div>
          <div><dt>${esc(t('guests'))}</dt><dd>${num(b.guests)}</dd></div>
          <div><dt>${esc(t('total'))}</dt><dd>${esc(money(b.total))}</dd></div>
          <div><dt>${esc(t('payment'))}</dt><dd>${esc(t('payArrival'))}</dd></div>
        </dl>
        <div class="success-actions">
          <button type="button" class="button button-outline" id="calendarButton">${esc(t('addCalendar'))}</button>
          <button type="button" class="button button-dark" data-close>${esc(t('done'))}</button>
        </div>
      </div>`;
  }

  function downloadCalendar() {
    const b = booking.result;
    const start = b.date.replaceAll('-', '');
    const endDate = new Date(b.date + 'T00:00:00Z');
    endDate.setUTCDate(endDate.getUTCDate() + (b.tourId === 'wahiba-overnight' ? 2 : 1));
    const end = endDate.toISOString().slice(0, 10).replaceAll('-', '');
    const clean = s => String(s).replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/[,;]/g, '\\$&');
    const tour = tourById(b.tourId);
    const content = [
      'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Oman Journeys//Booking//EN',
      'BEGIN:VEVENT', `UID:${b.reference}@omanjourneys`,
      `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')}`,
      `DTSTART;VALUE=DATE:${start}`, `DTEND;VALUE=DATE:${end}`,
      `SUMMARY:${clean(local(b.tourTitle))}`,
      `LOCATION:${clean(local(tour.meeting))}`,
      `DESCRIPTION:${clean(t('reference') + ': ' + b.reference + '. ' + t(b.status))}`,
      'STATUS:TENTATIVE', 'END:VEVENT', 'END:VCALENDAR'
    ].join('\r\n');
    const url = URL.createObjectURL(new Blob([content], { type: 'text/calendar;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = b.reference + '.ics';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  async function renderInfo() {
    if (infoType === 'privacy') {
      $('#infoDialog').innerHTML = `${closeButton()}<div class="modal-content"><h2 id="infoTitle">${esc(t('privacy'))}</h2><p>${esc(t('privacyText'))}</p></div>`;
      return;
    }
    $('#infoDialog').innerHTML = `${closeButton()}<div class="modal-content"><h2 id="infoTitle">${esc(t('photoCredits'))}</h2><p>${esc(t('creditsText'))}</p><div id="creditList">${esc(t('loading'))}</div></div>`;
    try {
      if (!credits) credits = await api('/credits.json');
      if (infoType !== 'privacy') {
        $('#creditList').innerHTML = '<ul class="credits">' + Object.entries(credits).map(([file, c], i) => {
          const region = regionKeys.find(r => file.startsWith(r)) || 'wahiba';
          const label = catalog ? local(catalog.regions[region].name) : c.title;
          return `<li><a href="${esc(c.source)}" target="_blank" rel="noopener noreferrer">${esc(label)} ${num(i + 1)}</a><span dir="auto">${esc(c.author)}</span><a href="${esc(c.licenseUrl)}" target="_blank" rel="noopener noreferrer" dir="ltr">${esc(c.license)}</a></li>`;
        }).join('') + '</ul>';
      }
    } catch {
      const el = $('#creditList');
      if (el) el.textContent = t('network_error');
    }
  }

  function renderLightbox() {
    const [name, region] = gallery[galleryIndex];
    $('#lightbox').innerHTML = `
      ${closeButton()}
      <figure>
        ${photo(name, region, local(catalog.regions[region].name))}
        <figcaption><span id="lightboxTitle">${esc(local(catalog.regions[region].name))}</span><span>${num(galleryIndex + 1)} / ${num(gallery.length)}</span></figcaption>
      </figure>
      <div class="lightbox-controls">
        <button type="button" class="button button-outline" data-lightbox="-1">${esc(t('previous'))}</button>
        <button type="button" class="button button-outline" data-lightbox="1">${esc(t('next'))}</button>
      </div>`;
  }

  function renderAll() {
    if (!catalog) return;
    renderHero();
    renderDestinations();
    renderFilters();
    renderTours();
    renderGallery();
    renderMarquee();
    if ($('#detailDialog').open) renderDetail();
    if ($('#bookingDialog').open) translateBooking();
    if ($('#infoDialog').open) renderInfo();
    if ($('#lightbox').open) renderLightbox();
    $$('[data-error]').forEach(el => { if (el.dataset.error) el.textContent = t(el.dataset.error); });
    refreshToast();
  }

  function setMenu(open) {
    $('#mainNav').classList.toggle('open', open);
    $('#menuToggle').setAttribute('aria-expanded', String(open));
    $('#header').classList.toggle('menu-open', open);
  }

  document.addEventListener('click', async e => {
    const target = e.target;
    if (target.closest('[data-close]')) {
      const dialog = target.closest('dialog');
      if (dialog?.id === 'bookingDialog' && booking?.submitting) return;
      dialog?.close();
      return;
    }
    const nav = target.closest('.main-nav a');
    if (nav) setMenu(false);

    const destination = target.closest('[data-destination]');
    if (destination) {
      state.region = destination.dataset.destination;
      state.category = '';
      state.search = '';
      state.savedOnly = false;
      $('#tourSearch').value = '';
      syncFilters();
      scrollTo('tours');
      return;
    }
    const filter = target.closest('[data-filter]');
    if (filter) {
      state.region = filter.dataset.filter;
      syncFilters();
      $(`[data-filter="${state.region}"]`)?.focus({ preventScroll: true });
      return;
    }
    if (target.closest('[data-clear]')) { clearFilters(); return; }

    const save = target.closest('[data-save]');
    if (save) {
      const id = save.dataset.save;
      const had = saved.has(id);
      if (had) saved.delete(id); else saved.add(id);
      try { localStorage.setItem('oman-saved', JSON.stringify([...saved])); } catch {}
      renderFilters();
      renderTours();
      ($(`[data-save="${id}"]`) || $('#savedFilter')).focus({ preventScroll: true });
      toast(had ? 'removedToast' : 'savedToast');
      return;
    }
    const detail = target.closest('[data-detail]');
    if (detail) {
      detailId = detail.dataset.detail;
      renderDetail();
      openDialog($('#detailDialog'));
      return;
    }
    const book = target.closest('[data-book]');
    if (book) { openBooking(book.dataset.book); return; }

    const guest = target.closest('[data-guest]');
    if (guest && booking) {
      const input = $('#guestInput');
      const max = tourById(booking.tourId).maxGuests;
      input.value = Math.min(max, Math.max(1, (Number(input.value) || 1) + Number(guest.dataset.guest)));
      updateBookingSummary();
      return;
    }
    const slide = target.closest('[data-slide]');
    if (slide) {
      state.slide = Number(slide.dataset.slide);
      renderHero();
      $(`[data-slide="${state.slide}"]`)?.focus({ preventScroll: true });
      return;
    }
    if (target.closest('#slidePause')) {
      state.paused = !state.paused;
      renderHero();
      $('#slidePause').focus({ preventScroll: true });
      return;
    }
    const gal = target.closest('[data-gallery]');
    if (gal) {
      galleryIndex = Number(gal.dataset.gallery);
      renderLightbox();
      openDialog($('#lightbox'));
      return;
    }
    const lb = target.closest('[data-lightbox]');
    if (lb) {
      const dir = Number(lb.dataset.lightbox);
      galleryIndex = (galleryIndex + dir + gallery.length) % gallery.length;
      renderLightbox();
      $(`[data-lightbox="${dir}"]`).focus();
      return;
    }
    const info = target.closest('[data-info]');
    if (info) {
      infoType = info.dataset.info;
      openDialog($('#infoDialog'));
      renderInfo();
      return;
    }
    if (target.closest('#copyReference') && booking?.result) {
      try {
        await navigator.clipboard.writeText(booking.result.reference);
        toast('copied');
      } catch { toast('copyFailed'); }
      return;
    }
    if (target.closest('#calendarButton')) downloadCalendar();
    if (target.closest('#retryCatalog')) loadCatalog();
  });

  $$('dialog').forEach(dialog => {
    dialog.addEventListener('close', () => {
      if (!$$('dialog').some(d => d.open)) document.body.classList.remove('modal-open');
    });
    dialog.addEventListener('cancel', e => {
      if (dialog.id === 'bookingDialog' && booking?.submitting) e.preventDefault();
    });
    dialog.addEventListener('click', e => {
      if (e.target !== dialog) return;
      const r = dialog.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) {
        if (dialog.id === 'bookingDialog' && booking?.submitting) return;
        dialog.close();
      }
    });
  });

  $('#lightbox').addEventListener('keydown', e => {
    if (!['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
    e.preventDefault();
    let dir = e.key === 'ArrowRight' ? 1 : -1;
    if (preferences.lang === 'ar') dir *= -1;
    galleryIndex = (galleryIndex + dir + gallery.length) % gallery.length;
    renderLightbox();
  });

  $('#menuToggle').addEventListener('click', () => setMenu(!$('#mainNav').classList.contains('open')));
  document.addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false); });
  document.addEventListener('click', e => {
    if (!e.target.closest('#header')) setMenu(false);
  });
  window.addEventListener('resize', () => { if (innerWidth > 1050) setMenu(false); });

  $('#tourSearch').addEventListener('input', e => { state.search = e.target.value; renderTours(); });
  $('#categoryFilter').addEventListener('change', e => { state.category = e.target.value; syncFilters(); });
  $('#finderRegion').addEventListener('change', e => { state.region = e.target.value; syncFilters(false); });
  $('#finderCategory').addEventListener('change', e => { state.category = e.target.value; syncFilters(false); });
  $('#sortTours').addEventListener('change', e => { state.sort = e.target.value; renderTours(true); });
  $('#savedFilter').addEventListener('click', () => { state.savedOnly = !state.savedOnly; syncFilters(); });
  $('#finderDate').addEventListener('change', e => {
    const value = e.target.value;
    if (value && !validDate(value)) {
      state.date = '';
      showError($('#finderError'), 'invalid_date');
    } else {
      state.date = value;
      showError($('#finderError'), null);
    }
  });
  $('#finder').addEventListener('submit', e => {
    e.preventDefault();
    const value = $('#finderDate').value;
    if (value && !validDate(value)) {
      showError($('#finderError'), 'invalid_date');
      $('#finderDate').focus();
      return;
    }
    state.date = value;
    state.region = $('#finderRegion').value;
    state.category = $('#finderCategory').value;
    showError($('#finderError'), null);
    syncFilters();
    scrollTo('tours');
  });

  window.addEventListener('storage', e => {
    if (e.key !== 'oman-saved' || !catalog) return;
    try {
      const value = JSON.parse(e.newValue || '[]');
      saved = new Set(Array.isArray(value) ? value : []);
      syncFilters(false);
    } catch {}
  });

  async function loadCatalog() {
    try {
      catalog = await api('/api/catalog');
      renderAll();
    } catch {
      $('#tourGrid').innerHTML = `<div class="empty-state"><p>${esc(t('loadCatalogError'))}</p><button type="button" class="button button-dark" id="retryCatalog">${esc(t('retry'))}</button></div>`;
    }
  }

  // Translate currency abbreviations as well as the rest of the interface.
  function translateCurrency() {
    $$('[data-currency]').forEach(el => {
      el.textContent = preferences.lang === 'ar'
        ? (el.dataset.currency === 'OMR' ? 'ر.ع.' : 'دولار')
        : el.dataset.currency;
      el.title = preferences.lang === 'ar'
        ? (el.dataset.currency === 'OMR' ? 'الريال العُماني' : 'الدولار الأمريكي')
        : (el.dataset.currency === 'OMR' ? 'Omani rial' : 'US dollar');
    });
  }

  initPreferences(() => {
    translateCurrency();
    if (!catalog) loadCatalog(); else renderAll();
  });
  translateCurrency();
  $('#year').textContent = new Date().getFullYear();

  let ticking = false;
  function onScroll() {
    const y = window.scrollY;
    const max = document.documentElement.scrollHeight - innerHeight;
    $('#header').classList.toggle('scrolled', y > 40);
    $('#scrollProgress').style.transform = `scaleX(${max > 0 ? y / max : 0})`;
    $('#backTop').classList.toggle('visible', y > 650);
    if (!reduced.matches && y < innerHeight * 1.3) {
      $('#heroSlides').style.transform = `translateY(${y * 0.18}px)`;
    }
    const sections = ['destinations', 'tours', 'gallery', 'plan'];
    let current = '';
    for (const id of sections) {
      if ($('#' + id).getBoundingClientRect().top < 180) current = id;
    }
    $$('.main-nav a').forEach(a => {
      const active = a.getAttribute('href') === '#' + current;
      a.classList.toggle('active', active);
      if (active) a.setAttribute('aria-current', 'location');
      else a.removeAttribute('aria-current');
    });
    ticking = false;
  }
  window.addEventListener('scroll', () => {
    if (!ticking) { ticking = true; requestAnimationFrame(onScroll); }
  }, { passive: true });
  $('#backTop').addEventListener('click', () => window.scrollTo({ top: 0, behavior: reduced.matches ? 'auto' : 'smooth' }));

  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.08 });
    $$('.reveal').forEach(el => observer.observe(el));
  } else {
    $$('.reveal').forEach(el => el.classList.add('visible'));
  }

  document.addEventListener('pointermove', e => {
    if (reduced.matches || e.pointerType !== 'mouse') return;
    const card = e.target.closest('.tilt');
    if (!card) return;
    const r = card.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    card.style.transform = `perspective(1000px) rotateX(${-y * 4}deg) rotateY(${x * 4}deg)`;
  });
  document.addEventListener('pointerout', e => {
    const card = e.target.closest('.tilt');
    if (card && !card.contains(e.relatedTarget)) card.style.transform = '';
  });

  setInterval(() => {
    if (state.paused || reduced.matches || document.hidden || $$('dialog[open]').length || !catalog) return;
    state.slide = (state.slide + 1) % regionKeys.length;
    renderHero();
  }, 7000);

  const canvas = $('#particles');
  const ctx = canvas.getContext('2d');
  let particles = [];
  let frame = null;
  function resizeParticles() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = canvas.clientWidth * dpr;
    canvas.height = canvas.clientHeight * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    particles = Array.from({ length: innerWidth < 700 ? 22 : 48 }, () => ({
      x: Math.random() * canvas.clientWidth,
      y: Math.random() * canvas.clientHeight,
      r: Math.random() * 1.6 + 0.4,
      vx: Math.random() * 0.25 + 0.05,
      vy: -Math.random() * 0.2 - 0.03,
      a: Math.random() * 0.5 + 0.15
    }));
  }
  function animateParticles() {
    ctx.clearRect(0, 0, canvas.clientWidth, canvas.clientHeight);
    if (reduced.matches) { frame = null; return; }
    for (const p of particles) {
      p.x += p.vx;
      p.y += p.vy;
      if (p.x > canvas.clientWidth) p.x = 0;
      if (p.y < 0) p.y = canvas.clientHeight;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255,235,200,${p.a})`;
      ctx.fill();
    }
    frame = requestAnimationFrame(animateParticles);
  }
  function resetMotion() {
    if (frame) cancelAnimationFrame(frame);
    frame = null;
    ctx.clearRect(0, 0, canvas.clientWidth, canvas.clientHeight);
    if (reduced.matches) {
      state.paused = true;
      $('#heroSlides').style.transform = '';
      renderHero();
    } else {
      frame = requestAnimationFrame(animateParticles);
    }
  }
  window.addEventListener('resize', resizeParticles);
  reduced.addEventListener('change', resetMotion);
  resizeParticles();
  resetMotion();
  onScroll();
  loadCatalog();
})();
