/* ==========================================================================
   TAYRONA CAPITAL — ENQUIRE
   Two dependent dropdowns (division -> specific), multi-select topics with a
   free-text "Other", deep-link preselection, and submit by email.
   Runs after homepage.js (which owns nav + reveal).
   ========================================================================== */
(function () {
  'use strict';

  var ENQUIRY_EMAIL = 'contactus@tayronacapital.com';

  var form = document.getElementById('enq-form');
  if (!form) return;

  var ctxKicker  = document.getElementById('enq-context-kicker');
  var ctxName    = document.getElementById('enq-context-name');
  var divisionEl = document.getElementById('enq-division');
  var interestEl = document.getElementById('enq-interest');
  var topicBtns  = Array.prototype.slice.call(form.querySelectorAll('[data-topic]'));
  var otherWrap  = document.getElementById('enq-other');
  var otherInput = document.getElementById('enq-other-input');

  /* ---- Data ------------------------------------------------------------- */
  var DIVISIONS = {
    group:    { label: 'The Group',                       prompt: 'Select an area to begin' },
    maisons:  { label: 'Tayrona Maisons',                 prompt: 'Select a Maison below' },
    gfd:      { label: 'Global Finance \u0026 Development', prompt: 'Select a program below' },
    ventures: { label: 'Tayrona Ventures',                prompt: 'Select a platform below' }
  };

  var INTERESTS = {
    group: [
      { v: 'general',    l: 'General Enquiry',         d: 'The Group' },
      { v: 'governance', l: 'Governance \u0026 Compliance', d: 'The Group' },
      { v: 'media',      l: 'Media \u0026 Press',      d: 'The Group' },
      { v: 'careers',    l: 'Careers',                 d: 'The Group' }
    ],
    maisons: [
      { v: 'qvinto',        l: 'Qvinto',         d: 'High Jewellery Maison' },
      { v: 'ameria-riva',   l: 'Ameria Riva',    d: 'Haute Textile Maison' },
      { v: 'tayrona-cacao', l: 'Tayrona Cacao',  d: 'Cacao Maison' },
      { v: 'rudis-sylva',   l: 'Rudis Sylva',    d: 'Haute Horlogerie Maison' },
      { v: 'sagana',        l: 'Sagana',         d: 'Ultra-Luxury Hospitality Maison' }
    ],
    gfd: [
      { v: 'project-finance',      l: 'Project Finance',      d: 'Program' },
      { v: 'sovereign-finance',    l: 'Sovereign Finance',    d: 'Program' },
      { v: 'joint-ventures',       l: 'Joint Ventures',       d: 'Program' },
      { v: 'capital-enhancement',  l: 'Capital Enhancement',  d: 'Program' },
      { v: 'strategic-investment', l: 'Strategic Investment', d: 'Program' }
    ],
    ventures: [
      { v: 'tayrona-emeralds',      l: 'Tayrona Emeralds',            d: 'Origin' },
      { v: 'tayrona-entertainment', l: 'Tayrona Entertainment Group', d: 'Cultural' },
      { v: 'tayrona-mgo',           l: 'Tayrona MgO',                 d: 'Industrial' }
    ]
  };

  /* Reverse lookup: interest slug -> division key (for deep-links) */
  var INTEREST_DIVISION = {};
  Object.keys(INTERESTS).forEach(function (div) {
    INTERESTS[div].forEach(function (it) { INTEREST_DIVISION[it.v] = div; });
  });

  function setContext(kicker, name) {
    if (ctxKicker) ctxKicker.textContent = kicker;
    if (ctxName) ctxName.textContent = name;
  }

  function findInterest(div, v) {
    var list = INTERESTS[div] || [];
    for (var i = 0; i < list.length; i++) { if (list[i].v === v) return list[i]; }
    return null;
  }

  /* ---- Populate the second dropdown from the first ----------------------- */
  function populateInterest(div, preselectValue) {
    interestEl.innerHTML = '';
    var ph = document.createElement('option');
    ph.value = '';
    ph.disabled = true;
    ph.selected = true;
    ph.textContent = 'Select \u2026';
    interestEl.appendChild(ph);

    (INTERESTS[div] || []).forEach(function (it) {
      var opt = document.createElement('option');
      opt.value = it.v;
      opt.textContent = it.l;
      interestEl.appendChild(opt);
    });
    interestEl.disabled = false;

    if (preselectValue && findInterest(div, preselectValue)) {
      interestEl.value = preselectValue;
    }
  }

  /* ---- Division change --------------------------------------------------- */
  divisionEl.addEventListener('change', function () {
    var div = divisionEl.value;
    var meta = DIVISIONS[div];
    populateInterest(div);
    if (interestEl.value) {
      var it = findInterest(div, interestEl.value);
      setContext(it ? it.d : meta.label, it ? it.l : meta.prompt);
    } else {
      setContext(meta ? meta.label : 'Your enquiry', meta ? meta.prompt : '');
    }
    var f = divisionEl.closest('.enq-field');
    if (f) f.classList.remove('is-error');
  });

  /* ---- Interest change --------------------------------------------------- */
  interestEl.addEventListener('change', function () {
    var div = divisionEl.value;
    var it = findInterest(div, interestEl.value);
    if (it) setContext(it.d, it.l);
  });

  /* ---- Topics: multi-select + Other free text ---------------------------- */
  topicBtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      var on = btn.getAttribute('aria-pressed') === 'true';
      btn.setAttribute('aria-pressed', on ? 'false' : 'true');
      if (btn.getAttribute('data-other') === 'true' && otherWrap) {
        var nowOn = !on;
        otherWrap.hidden = !nowOn;
        if (nowOn && otherInput) { otherInput.focus(); }
      }
      var te = document.getElementById('enq-topic-error');
      if (te) te.hidden = true;
    });
  });

  /* ---- Telephone: searchable country-code picker ------------------------- */
  var ccWrap    = document.getElementById('enq-cc');
  var ccBtn     = document.getElementById('enq-cc-btn');
  var ccFlag    = document.getElementById('enq-cc-flag');
  var ccCode    = document.getElementById('enq-cc-code');
  var ccPanel   = document.getElementById('enq-cc-panel');
  var ccSearch  = document.getElementById('enq-cc-search');
  var ccList    = document.getElementById('enq-cc-list');
  var ccEmpty   = document.getElementById('enq-cc-empty');
  var areaEl    = document.getElementById('enq-area');
  var phoneEl   = document.getElementById('enq-phone');
  var previewEl = document.getElementById('enq-tel-preview');
  var COUNTRIES = window.TC_COUNTRIES || [];
  var selectedCountry = null;
  var activeIndex = -1;

  function flagHtml(iso) {
    if (!iso) return '';
    return '<span class="fi fi-' + iso.toLowerCase() + '"></span>';
  }

  function clearRow(label, handler) {
    var li = document.createElement('li');
    li.className = 'enq-cc__opt enq-cc__opt--clear';
    li.textContent = label;
    li.addEventListener('click', handler);
    return li;
  }

  function clearDial() {
    selectedCountry = null;
    if (ccFlag) ccFlag.innerHTML = '';
    if (ccCode) ccCode.textContent = 'Country code';
    if (ccWrap) ccWrap.classList.remove('is-set');
    updatePreview();
    closePanel();
  }

  function renderList(filter) {
    if (!ccList) return;
    var q = (filter || '').toLowerCase().trim();
    var qDigits = q.replace(/[^0-9]/g, '');
    ccList.innerHTML = '';
    if (!q) ccList.appendChild(clearRow('Clear / leave blank', clearDial));
    var matches = COUNTRIES.filter(function (c) {
      if (!q) return true;
      var byName = c.n.toLowerCase().indexOf(q) !== -1;
      var byDial = qDigits && c.d.indexOf(qDigits) === 0;
      return byName || byDial;
    });
    activeIndex = -1;
    if (!matches.length) { if (ccEmpty) ccEmpty.hidden = false; return; }
    if (ccEmpty) ccEmpty.hidden = true;
    matches.forEach(function (c) {
      var li = document.createElement('li');
      li.className = 'enq-cc__opt';
      li.setAttribute('role', 'option');
      li.innerHTML = '<span class="enq-cc__opt-flag">' + flagHtml(c.c) +
        '</span><span class="enq-cc__opt-name">' + c.n +
        '</span><span class="enq-cc__opt-dial">+' + c.d + '</span>';
      li.addEventListener('click', function () { choose(c); });
      ccList.appendChild(li);
    });
  }

  function choose(c) {
    selectedCountry = c;
    if (ccFlag) ccFlag.innerHTML = flagHtml(c.c);
    if (ccCode) ccCode.textContent = '+' + c.d;
    if (ccWrap) ccWrap.classList.add('is-set');
    closePanel();
    updatePreview();
    (areaEl || phoneEl).focus();
  }

  function openPanel() {
    if (!COUNTRIES.length || !ccPanel) return;
    ccPanel.hidden = false;
    ccWrap.classList.add('is-open');
    ccBtn.setAttribute('aria-expanded', 'true');
    ccSearch.value = '';
    renderList('');
    setTimeout(function () { ccSearch.focus(); }, 0);
  }
  function closePanel() {
    if (!ccPanel) return;
    ccPanel.hidden = true;
    ccWrap.classList.remove('is-open');
    ccBtn.setAttribute('aria-expanded', 'false');
  }

  if (ccBtn) {
    ccBtn.addEventListener('click', function () {
      if (ccPanel.hidden) openPanel(); else closePanel();
    });
    ccSearch.addEventListener('input', function () { renderList(ccSearch.value); });
    ccSearch.addEventListener('keydown', function (e) {
      var opts = Array.prototype.slice.call(ccList.querySelectorAll('.enq-cc__opt'));
      if (e.key === 'ArrowDown') { e.preventDefault(); activeIndex = Math.min(activeIndex + 1, opts.length - 1); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); activeIndex = Math.max(activeIndex - 1, 0); }
      else if (e.key === 'Enter') { e.preventDefault(); if (opts[activeIndex]) opts[activeIndex].click(); return; }
      else if (e.key === 'Escape') { closePanel(); ccBtn.focus(); return; }
      else return;
      opts.forEach(function (o, i) { o.classList.toggle('is-active', i === activeIndex); });
      var opt = opts[activeIndex];
      if (opt) {
        var top = opt.offsetTop, bottom = top + opt.offsetHeight;
        if (top < ccList.scrollTop) ccList.scrollTop = top;
        else if (bottom > ccList.scrollTop + ccList.clientHeight) ccList.scrollTop = bottom - ccList.clientHeight;
      }
    });
    document.addEventListener('click', function (e) {
      if (ccWrap && !ccWrap.contains(e.target) && !ccPanel.hidden) closePanel();
    });
  }

  // Digits only for area code + number
  [areaEl, phoneEl].forEach(function (el) {
    if (!el) return;
    el.addEventListener('input', function () {
      var clean = el.value.replace(/[^0-9]/g, '');
      if (clean !== el.value) el.value = clean;
      updatePreview();
    });
  });

  function getPhone() {
    var dial = selectedCountry ? ('+' + selectedCountry.d) : '';
    var area = areaEl ? areaEl.value.trim() : '';
    var num  = phoneEl ? phoneEl.value.trim() : '';
    if (!num && !area) return dial;
    return [dial, area, num].filter(Boolean).join(' ').trim();
  }

  function updatePreview() {
    if (!previewEl) return;
    var num = phoneEl ? phoneEl.value.trim() : '';
    if (!num) { previewEl.innerHTML = ''; return; }
    previewEl.innerHTML = 'Your number reads: <b>' + getPhone() + '</b>';
  }

  /* ---- Country picker (City + Country: flag + name only) ----------------- */
  var locationCountry = null;
  (function countryPicker() {
    var wrap = document.getElementById('enq-country');
    if (!wrap) return;
    var btn = document.getElementById('enq-country-btn');
    var flag = document.getElementById('enq-country-flag');
    var nameEl = document.getElementById('enq-country-name');
    var panel = document.getElementById('enq-country-panel');
    var search = document.getElementById('enq-country-search');
    var list = document.getElementById('enq-country-list');
    var empty = document.getElementById('enq-country-empty');
    var active = -1;

    function render(filter) {
      var q = (filter || '').toLowerCase().trim();
      list.innerHTML = '';
      if (!q) list.appendChild(clearRow('Clear / leave blank', clearCountry));
      var matches = COUNTRIES.filter(function (c) { return !q || c.n.toLowerCase().indexOf(q) !== -1; });
      active = -1;
      if (!matches.length) { empty.hidden = false; return; }
      empty.hidden = true;
      matches.forEach(function (c) {
        var li = document.createElement('li');
        li.className = 'enq-cc__opt';
        li.setAttribute('role', 'option');
        li.innerHTML = '<span class="enq-cc__opt-flag">' + flagHtml(c.c) +
          '</span><span class="enq-cc__opt-name">' + c.n + '</span>';
        li.addEventListener('click', function () { pick(c); });
        list.appendChild(li);
      });
    }
    function pick(c) {
      locationCountry = c;
      flag.innerHTML = flagHtml(c.c);
      nameEl.textContent = c.n;
      wrap.classList.add('is-set');
      close();
    }
    function clearCountry() {
      locationCountry = null;
      flag.innerHTML = '';
      nameEl.textContent = 'Select country';
      wrap.classList.remove('is-set');
      close();
    }
    function open() {
      if (!COUNTRIES.length) return;
      panel.hidden = false; wrap.classList.add('is-open'); btn.setAttribute('aria-expanded', 'true');
      search.value = ''; render('');
      setTimeout(function () { search.focus(); }, 0);
    }
    function close() {
      panel.hidden = true; wrap.classList.remove('is-open'); btn.setAttribute('aria-expanded', 'false');
    }
    btn.addEventListener('click', function () { if (panel.hidden) open(); else close(); });
    search.addEventListener('input', function () { render(search.value); });
    search.addEventListener('keydown', function (e) {
      var opts = Array.prototype.slice.call(list.querySelectorAll('.enq-cc__opt'));
      if (e.key === 'ArrowDown') { e.preventDefault(); active = Math.min(active + 1, opts.length - 1); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); active = Math.max(active - 1, 0); }
      else if (e.key === 'Enter') { e.preventDefault(); if (opts[active]) opts[active].click(); return; }
      else if (e.key === 'Escape') { close(); btn.focus(); return; }
      else return;
      opts.forEach(function (o, i) { o.classList.toggle('is-active', i === active); });
      var opt = opts[active];
      if (opt) {
        var t = opt.offsetTop, b = t + opt.offsetHeight;
        if (t < list.scrollTop) list.scrollTop = t;
        else if (b > list.scrollTop + list.clientHeight) list.scrollTop = b - list.clientHeight;
      }
    });
    document.addEventListener('click', function (e) { if (!wrap.contains(e.target) && !panel.hidden) close(); });
  })();

  /* ---- Deep-link: Enquire.html?interest=sagana --------------------------- */
  (function preselect() {
    var params = new URLSearchParams(window.location.search);
    var want = (params.get('interest') || params.get('maison') || '').toLowerCase().trim();
    if (!want) {
      setContext('Your enquiry', 'Select an area to begin');
      return;
    }
    if (DIVISIONS[want]) {
      divisionEl.value = want;
      divisionEl.dispatchEvent(new Event('change'));
      return;
    }
    var div = INTEREST_DIVISION[want];
    if (!div) { setContext('Your enquiry', 'Select an area to begin'); return; }
    divisionEl.value = div;
    populateInterest(div, want);
    var it = findInterest(div, want);
    if (it) setContext(it.d, it.l);
  })();

  /* ---- Collect + submit by email ----------------------------------------- */
  function selectedTopics() {
    var out = [];
    topicBtns.forEach(function (btn) {
      if (btn.getAttribute('aria-pressed') !== 'true') return;
      if (btn.getAttribute('data-other') === 'true') {
        var txt = otherInput && otherInput.value.trim();
        out.push(txt ? ('Other: ' + txt) : 'Other');
      } else {
        out.push(btn.textContent.trim());
      }
    });
    return out;
  }

  function val(id) { var el = document.getElementById(id); return el ? el.value.trim() : ''; }

  var thankyou = document.getElementById('enq-thankyou');
  var thankyouBody = document.getElementById('enq-thankyou-body');

  form.addEventListener('submit', function (e) {
    e.preventDefault();

    // Validate: division + name + valid email + message
    var firstInvalid = null;

    if (!divisionEl.value) {
      var df = divisionEl.closest('.enq-field');
      if (df) df.classList.add('is-error');
      if (!firstInvalid) firstInvalid = divisionEl;
    }

    // Require at least one Nature of Enquiry topic
    var topicError = document.getElementById('enq-topic-error');
    if (!selectedTopics().length) {
      if (topicError) topicError.hidden = false;
      if (!firstInvalid) firstInvalid = topicBtns[0];
    } else if (topicError) {
      topicError.hidden = true;
    }

    ['enq-name', 'enq-email', 'enq-message'].forEach(function (id) {
      var input = document.getElementById(id);
      var field = input.closest('.enq-field');
      var ok = input.value.trim() !== '' &&
               (input.type !== 'email' || /.+@.+\..+/.test(input.value));
      if (field) field.classList.toggle('is-error', !ok);
      if (!ok && !firstInvalid) firstInvalid = input;
    });

    if (firstInvalid) { firstInvalid.focus(); return; }

    // Compose
    var div = divisionEl.value;
    var divLabel = (DIVISIONS[div] || {}).label || '';
    var it = findInterest(div, interestEl.value);
    var area = it ? (divLabel + ' \u203a ' + it.l) : divLabel;
    var topics = selectedTopics();

    var title = val('enq-title');
    var name  = val('enq-name');
    var org   = val('enq-org');
    var email = val('enq-email');
    var phone = getPhone();
    var city = val('enq-city');
    var loc = [city, locationCountry ? locationCountry.n : ''].filter(Boolean).join(', ');
    var msg   = val('enq-message');

    var subject = 'Tayrona Capital Enquiry: ' + (it ? it.l : divLabel);
    var lines = [
      'Area of interest: ' + area,
      'Nature of enquiry: ' + (topics.length ? topics.join(', ') : 'Not specified'),
      '',
      'Name: ' + (title ? title + ' ' : '') + name,
      'Organisation: ' + (org || 'Not provided'),
      'Email: ' + email,
      'Telephone: ' + (phone || 'Not provided'),
      'Location: ' + (loc || 'Not provided'),
      '',
      'Message:',
      msg
    ];
    var mailto = 'mailto:' + ENQUIRY_EMAIL +
      '?subject=' + encodeURIComponent(subject) +
      '&body=' + encodeURIComponent(lines.join('\n'));

    // Open the visitor's mail client addressed to contactus@tayronacapital.com
    window.location.href = mailto;

    // Confirmation
    var first = name.split(' ')[0];
    var where = it
      ? ('Your enquiry for ' + it.l + ' is on its way to the team that answers for it. ')
      : ('Your enquiry has reached ' + (divLabel || 'the Group') + '. ');
    if (thankyouBody) {
      thankyouBody.textContent = (first ? ('Thank you, ' + first + '. ') : 'Thank you. ') + where +
        'A member of the team will be in touch within five business days. Where appropriate, additional materials will follow upon qualification.';
    }

    form.style.display = 'none';
    if (thankyou) {
      thankyou.classList.add('is-shown');
      window.scrollTo({ top: Math.max(0, thankyou.getBoundingClientRect().top + window.scrollY - 160), behavior: 'smooth' });
    }
  });

  /* Clear error states as the visitor corrects fields */
  ['enq-name', 'enq-email', 'enq-message'].forEach(function (id) {
    var input = document.getElementById(id);
    if (!input) return;
    input.addEventListener('input', function () {
      var field = input.closest('.enq-field');
      if (field) field.classList.remove('is-error');
    });
  });
})();
