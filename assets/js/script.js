(function () {
  'use strict';

  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const HEADER_OFFSET = 84;

  $('#year').textContent = new Date().getFullYear();

  function scrollToEl(el) {
    const top = el === document.body ? 0 : el.getBoundingClientRect().top + window.scrollY - HEADER_OFFSET;
    window.scrollTo({ top, behavior: 'smooth' });
  }

  // Destination region switch
  const showRegion = (region) => {
    $$('.seg-btn[data-region]').forEach((t) => {
      const on = t.dataset.region === region;
      t.classList.toggle('is-active', on);
      t.setAttribute('aria-selected', String(on));
    });
    $$('[data-panel]').forEach((p) => { p.hidden = p.dataset.panel !== region; });
  };
  $$('.seg-btn[data-region]').forEach((t) => t.addEventListener('click', () => showRegion(t.dataset.region)));

  // Header shadow on scroll
  const siteHeader = $('.site-header');
  const onScroll = () => siteHeader.classList.toggle('is-scrolled', window.scrollY > 8);
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // Category navigation
  $$('.cat').forEach((btn) => {
    btn.addEventListener('click', () => {
      $$('.cat').forEach((b) => { const on = b === btn; b.classList.toggle('is-active', on); b.setAttribute('aria-pressed', String(on)); });
      if (btn.dataset.region) showRegion(btn.dataset.region);
      scrollToEl($('#destinations'));
    });
  });
  $$('.cat-arrow').forEach((btn) => {
    btn.addEventListener('click', () => {
      $('.quick-row').scrollBy({ left: Number(btn.dataset.scroll) * 220, behavior: 'smooth' });
    });
  });

  // Trip-type search tabs: one active at a time
  $$('.search-tab').forEach((t) => {
    t.addEventListener('click', () => {
      $$('.search-tab').forEach((b) => { const on = b === t; b.classList.toggle('is-active', on); b.setAttribute('aria-selected', String(on)); });
    });
  });

  // Package filter
  const applyFilter = (f) => {
    $$('[data-filter]').forEach((b) => {
      if (!b.classList.contains('chip-filter') && !b.closest('.chip-filter')) return;
      const on = b.dataset.filter === f;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-pressed', String(on));
    });
    $$('#pkgGrid .pkg-card').forEach((card) => {
      card.hidden = !(f === 'all' || card.dataset.cat === f);
    });
  };
  $$('.chip-filter [data-filter]').forEach((b) => b.addEventListener('click', () => applyFilter(b.dataset.filter)));

  // Search trip-type tabs and menu shortcuts
  $$('[data-filter-link]').filter((l) => !l.closest('#mainNav')).forEach((link) => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      const f = link.dataset.filterLink;
      applyFilter(f);
      const target = document.getElementById('packages');
      scrollToEl(target);
    });
  });
  $$('[data-region-link]').filter((l) => !l.closest('#mainNav')).forEach((link) => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      showRegion(link.dataset.regionLink);
      scrollToEl(document.getElementById('destinations'));
    });
  });

  // Search & assistance lead capture (frontend only; no backend configured)
  const searchForm = $('#searchForm');
  const hint = $('#searchHint');
  const mobileInput = $('#searchMobile');
  const setHint = (msg, ok) => { hint.textContent = msg; hint.classList.toggle('is-error', !ok); };
  searchForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const dest = $('#searchDest').value.trim();
    const mobile = mobileInput.value.replace(/\s/g, '');
    if (!dest) { setHint('Please enter a destination.', false); $('#searchDest').focus(); return; }
    if (!mobile) { setHint('Please enter your mobile number.', false); mobileInput.focus(); return; }
    if (!/^[6-9]\d{9}$/.test(mobile)) { setHint('Please enter a valid 10-digit Indian mobile number.', false); mobileInput.focus(); return; }
    const lead = {
      destination: dest,
      travelDate: $('#searchDate').value || null,
      travellers: $('#searchTravellers').value,
      category: $('#searchCategory').value,
      mobile: '+91 ' + mobile,
      source: 'search-form',
      submittedAt: new Date().toISOString()
    };
    document.dispatchEvent(new CustomEvent('safarnama:enquiry', { detail: lead }));
    setHint('Thank you. A travel expert will call you on +91 ' + mobile + ' shortly.', true);
    searchForm.reset();
  });
  mobileInput.addEventListener('input', () => { mobileInput.value = mobileInput.value.replace(/\D/g, ''); });

  // Enquiry validation
  const form = $('#enquiryForm');
  const success = $('#formSuccess');
  const fields = $$('input, select, textarea', form);
  const check = (el) => {
    const ok = el.checkValidity() && (el.id !== 'fPhone' || el.value.trim() !== '');
    el.classList.toggle('is-invalid', !ok);
    const msg = el.parentElement.querySelector('.invalid-msg');
    if (msg) msg.classList.toggle('show', !ok);
    return ok;
  };
  fields.forEach((el) => el.addEventListener('blur', () => check(el)));
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    success.hidden = true;
    let valid = true;
    fields.forEach((el) => { if (!check(el)) valid = false; });
    if (valid) {
      success.hidden = false;
      form.reset();
      fields.forEach((el) => el.classList.remove('is-invalid'));
      $$('.invalid-msg', form).forEach((m) => m.classList.remove('show'));
    }
  });

  // Reviews carousel
  const rvTrack = $('#rvTrack');
  const rvDots = $('#rvDots');
  const rvCards = $$('.rv-card', rvTrack);
  const rvStep = () => (rvCards[1] ? rvCards[1].offsetLeft - rvCards[0].offsetLeft : rvTrack.clientWidth);
  const rvPerView = () => Math.max(1, Math.round((rvTrack.clientWidth + 24) / rvStep()));
  const rvPages = () => Math.max(1, rvCards.length - rvPerView() + 1);
  const rvRenderDots = () => {
    rvDots.innerHTML = '';
    for (let i = 0; i < rvPages(); i++) {
      const b = document.createElement('button');
      b.type = 'button';
      b.setAttribute('aria-label', 'Show reviews ' + (i + 1));
      b.addEventListener('click', () => rvTrack.scrollTo({ left: i * rvStep(), behavior: 'smooth' }));
      rvDots.appendChild(b);
    }
    rvMark();
  };
  const rvMark = () => {
    const i = Math.min(Math.round(rvTrack.scrollLeft / rvStep()), rvPages() - 1);
    $$('button', rvDots).forEach((d, idx) => d.classList.toggle('is-active', idx === i));
  };
  $$('.rv-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const dir = Number(btn.dataset.rv);
      const max = (rvPages() - 1) * rvStep();
      const next = Math.min(Math.max(rvTrack.scrollLeft + dir * rvStep(), 0), max);
      rvTrack.scrollTo({ left: next, behavior: 'smooth' });
    });
  });
  rvTrack.addEventListener('scroll', rvMark, { passive: true });
  window.addEventListener('resize', rvRenderDots);
  rvRenderDots();

  // Mobile menu: close first, then scroll once the menu has collapsed
  const nav = $('#mainNav');
  const navCollapse = bootstrap.Collapse.getOrCreateInstance(nav, { toggle: false });
  let pendingTarget = null;
  nav.addEventListener('hidden.bs.collapse', () => {
    if (pendingTarget) { scrollToEl(pendingTarget); pendingTarget = null; }
  });
  $$('a.nav-link:not(.dropdown-toggle), a.dropdown-item, .nav-cta a', nav).forEach((a) => {
    a.addEventListener('click', (e) => {
      const href = a.getAttribute('href') || '';
      if (!href.startsWith('#')) {
        if (nav.classList.contains('show')) navCollapse.hide();
        return;
      }
      e.preventDefault();
      const id = href.slice(1);
      if (a.dataset.regionLink) showRegion(a.dataset.regionLink);
      if (a.dataset.filterLink) applyFilter(a.dataset.filterLink);
      const target = id === 'top' ? document.body : document.getElementById(id);
      history.replaceState(null, '', '#' + id);
      if (nav.classList.contains('show')) {
        pendingTarget = target;
        navCollapse.hide();
      } else if (target) {
        scrollToEl(target);
      }
    });
  });

  // Mobile menu: icon swap, outside-click close, background scroll lock
  const menuIcon = $('.navbar-toggler i');
  nav.addEventListener('show.bs.collapse', () => { menuIcon.className = 'bi bi-x-lg'; document.body.classList.add('menu-open'); });
  nav.addEventListener('hidden.bs.collapse', () => { menuIcon.className = 'bi bi-list'; document.body.classList.remove('menu-open'); });
  document.addEventListener('click', (e) => {
    if (nav.classList.contains('show') && !e.target.closest('.site-header')) navCollapse.hide();
  });

  // In-page links
  $$('a[href^="#"]').forEach((a) => {
    if (a.hasAttribute('data-filter-link') || a.hasAttribute('data-region-link') || a.closest('#mainNav')) return;
    a.addEventListener('click', (e) => {
      const id = a.getAttribute('href').slice(1);
      if (!id) return;
      const target = id === 'top' ? document.body : document.getElementById(id);
      if (!target) return;
      e.preventDefault();
      scrollToEl(target);
      history.replaceState(null, '', '#' + id);
    });
  });
})();
