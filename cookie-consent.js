/* ==========================================================================
   TAYRONA CAPITAL — Cookie consent
   Site-wide banner + preferences panel. Inherits all colour, type, and
   spacing from homepage.css tokens (--bg, --gold, --blue, --vellum, --sans,
   --line-gold, etc.). No hard-coded brand colours.

   Behaviour
   - Banner shows on every page until the visitor makes a choice.
   - Four categories: Strictly Necessary (always on), Functional, Analytics,
     Marketing. Every non-essential category is off by default (privacy-first).
   - Choice is stored per category in localStorage so it does not reappear.
   - Scaffolded for the future: a non-essential script stays inert until its
     category is allowed if it is written as
       <script type="text/plain" data-cookie-category="analytics"> ... </script>
     Nothing tracks until you wire something up and the visitor opts in.
   - The footer "Cookie Preferences" link (or any [data-cookie-prefs] element)
     reopens the panel so a visitor can change their choice at any time.
   ========================================================================== */
(function () {
  'use strict';
  if (window.__tayronaCookies) return;

  var STORAGE_KEY = 'tayrona-cookie-consent';

  /* The optional categories, in display order. Strictly Necessary is handled
     separately because it is always on and has no toggle. Copy is original to
     Tayrona Capital. */
  var CATEGORIES = [
    {
      id: 'functional',
      name: 'Functional',
      text: 'Remember choices you make, such as language or region, so the site stays consistent the next time you visit. Without them, some conveniences are lost, but the site still works.'
    },
    {
      id: 'analytics',
      name: 'Analytics',
      text: 'Help us understand how the site is used, in aggregate, so we can improve it. They never identify you by name, and we do not sell your information.'
    },
    {
      id: 'marketing',
      name: 'Marketing',
      text: 'Would let us measure and tailor campaigns on other platforms. None are in use today. Nothing in this category runs until you allow it.'
    }
  ];

  function readChoice() {
    try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null'); }
    catch (e) { return null; }
  }
  function writeChoice(prefs) {
    var data = { decided: true, essential: true, ts: Date.now() };
    CATEGORIES.forEach(function (c) { data[c.id] = !!(prefs && prefs[c.id]); });
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); } catch (e) {}
    return data;
  }
  function allPrefs(value) {
    var p = {};
    CATEGORIES.forEach(function (c) { p[c.id] = value; });
    return p;
  }

  /* Activate any scripts that were held back until consent for a category. */
  function activateCategory(category) {
    var held = document.querySelectorAll(
      'script[type="text/plain"][data-cookie-category="' + category + '"]'
    );
    held.forEach(function (old) {
      var s = document.createElement('script');
      for (var i = 0; i < old.attributes.length; i++) {
        var a = old.attributes[i];
        if (a.name === 'type' || a.name === 'data-cookie-category') continue;
        s.setAttribute(a.name, a.value);
      }
      s.textContent = old.textContent;
      old.parentNode.replaceChild(s, old);
    });
  }
  function applyChoice(choice) {
    CATEGORIES.forEach(function (c) {
      if (choice && choice[c.id]) activateCategory(c.id);
    });
  }

  /* ---------- Styles (token-driven) ---------- */
  var css = '' +
  '.cc-banner{position:fixed;left:0;right:0;bottom:0;z-index:6500;' +
    'background:var(--bg-raise);' +
    'border-top:1px solid var(--line-gold);box-shadow:0 -22px 60px -18px rgba(0,0,0,0.7);' +
    'transform:translateY(120%);transition:transform .6s cubic-bezier(0.16,1,0.3,1);}' +
  '.cc-banner.cc-show{transform:translateY(0);}' +
  '.cc-banner__inner{max-width:var(--content,1240px);margin-inline:auto;' +
    'padding:clamp(1rem,2vw,1.45rem) var(--margin,1.5rem);display:flex;align-items:center;' +
    'gap:clamp(1rem,3vw,2.6rem);flex-wrap:wrap;}' +
  '.cc-banner__text{flex:1 1 340px;margin:0;font-family:var(--sans);font-weight:400;' +
    'font-size:0.88rem;line-height:1.62;color:var(--text-dim);max-width:70ch;}' +
  '.cc-banner__text a{color:var(--gold-soft);border-bottom:1px solid var(--line-gold);' +
    'transition:color .35s,border-color .35s;white-space:nowrap;}' +
  '.cc-banner__text a:hover{color:var(--vellum);border-color:var(--gold);}' +
  '.cc-actions{display:flex;align-items:center;gap:clamp(.55rem,1.4vw,1.05rem);flex-wrap:wrap;}' +
  '.cc-btn{font-family:var(--mono);font-size:0.62rem;letter-spacing:0.2em;text-transform:uppercase;' +
    'line-height:1;padding:0.85rem 1.5rem;border:1px solid transparent;cursor:pointer;white-space:nowrap;' +
    'transition:background-color .4s var(--ease-out,ease),color .4s,border-color .4s;}' +
  '.cc-btn--primary{background:var(--blue);color:var(--vellum);border-color:var(--blue);}' +
  '.cc-btn--primary:hover{background:var(--patrimoine);border-color:var(--patrimoine);}' +
  '.cc-btn--ghost{background:transparent;color:var(--vellum);border-color:var(--line-gold);}' +
  '.cc-btn--ghost:hover{border-color:var(--gold);color:var(--gold-soft);}' +
  '.cc-textlink{background:none;border:none;font-family:var(--mono);font-size:0.6rem;' +
    'letter-spacing:0.18em;text-transform:uppercase;color:var(--gold-soft);cursor:pointer;' +
    'padding:0.5rem 0.2rem;transition:color .35s;}' +
  '.cc-textlink:hover{color:var(--vellum);}' +
  /* overlay + panel */
  '.cc-overlay{position:fixed;inset:0;z-index:7600;display:flex;align-items:center;justify-content:center;' +
    'padding:var(--margin,1.5rem);background:rgba(6,6,8,0.78);' +
    'opacity:0;visibility:hidden;transition:opacity .4s,visibility .4s;}' +
  '.cc-overlay.cc-show{opacity:1;visibility:visible;}' +
  '.cc-panel{width:100%;max-width:560px;background:#0A1733;border:1px solid var(--line-gold);' +
    'box-shadow:0 44px 100px -30px rgba(0,0,0,0.75);padding:clamp(1.8rem,3.2vw,2.7rem);' +
    'max-height:90vh;overflow-y:auto;transform:translateY(14px) scale(0.99);' +
    'transition:transform .5s cubic-bezier(0.16,1,0.3,1);}' +
  '.cc-overlay.cc-show .cc-panel{transform:none;}' +
  '.cc-panel__eyebrow{font-family:var(--mono);font-size:0.6rem;letter-spacing:0.28em;text-transform:uppercase;' +
    'color:var(--gold);margin:0 0 1rem;}' +
  '.cc-panel__title{font-family:var(--serif);font-weight:300;font-size:clamp(1.6rem,2.5vw,2.1rem);' +
    'line-height:1.08;letter-spacing:-0.015em;color:var(--vellum);margin:0;}' +
  '.cc-panel__intro{font-family:var(--sans);font-weight:400;font-size:0.9rem;line-height:1.66;' +
    'color:var(--text-dim);margin:1.1rem 0 0;max-width:60ch;}' +
  '.cc-rows{margin:1.5rem 0 0;border-top:1px solid var(--line-soft);}' +
  '.cc-row{padding:1.1rem 0;border-bottom:1px solid var(--line-soft);}' +
  '.cc-row__top{display:flex;gap:1.2rem;align-items:center;justify-content:space-between;}' +
  '.cc-row__head{flex:1 1 auto;min-width:0;display:flex;align-items:center;gap:0.75rem;' +
    'background:none;border:0;padding:0;cursor:pointer;text-align:left;color:inherit;}' +
  '.cc-row__sign{flex-shrink:0;width:0.95rem;height:0.95rem;position:relative;color:var(--gold);' +
    'transition:transform .35s var(--ease-out,ease);}' +
  '.cc-row__sign::before,.cc-row__sign::after{content:"";position:absolute;background:currentColor;}' +
  '.cc-row__sign::before{top:50%;left:0;right:0;height:1px;transform:translateY(-50%);}' +
  '.cc-row__sign::after{left:50%;top:0;bottom:0;width:1px;transform:translateX(-50%);}' +
  '.cc-row--open .cc-row__sign{transform:rotate(45deg);}' +
  '.cc-row--static .cc-row__sign{display:none;}' +
  '.cc-row__name{font-family:var(--sans);font-weight:600;font-size:0.98rem;letter-spacing:0.01em;color:var(--vellum);}' +
  '.cc-tag{flex-shrink:0;font-family:var(--mono);font-size:0.54rem;letter-spacing:0.18em;text-transform:uppercase;' +
    'color:var(--gold);border:1px solid var(--line-gold);padding:0.22rem 0.55rem;white-space:nowrap;}' +
  '.cc-row__panel{max-height:0;overflow:hidden;transition:max-height .42s var(--ease-out,ease);}' +
  '.cc-row--open .cc-row__panel{max-height:360px;}' +
  '.cc-row__text{font-family:var(--sans);font-weight:400;font-size:0.85rem;line-height:1.62;' +
    'color:var(--text-dim);margin:0.85rem 0 0.15rem;max-width:54ch;padding-left:1.7rem;}' +
  '.cc-toggle{flex-shrink:0;width:48px;height:26px;border-radius:999px;border:1px solid var(--line-gold);' +
    'background:rgba(246,240,228,0.05);position:relative;cursor:pointer;' +
    'transition:background-color .35s,border-color .35s;}' +
  '.cc-toggle__knob{position:absolute;top:50%;left:3px;transform:translateY(-50%);width:18px;height:18px;' +
    'border-radius:50%;background:var(--text-dim);transition:left .35s var(--ease-out,ease),background-color .35s;}' +
  '.cc-toggle[aria-checked="true"]{background:var(--blue);border-color:var(--blue);}' +
  '.cc-toggle[aria-checked="true"] .cc-toggle__knob{left:27px;background:var(--vellum);}' +
  '.cc-panel__foot{margin-top:1.6rem;display:flex;align-items:center;justify-content:space-between;' +
    'gap:1.2rem 1.6rem;flex-wrap:wrap;}' +
  '.cc-panel__closer{font-family:var(--serif);font-style:italic;font-weight:300;font-size:0.98rem;' +
    'line-height:1.4;color:var(--gold-soft);margin:0;max-width:none;white-space:nowrap;}' +
  '.cc-foot-actions{display:flex;align-items:center;gap:0.6rem;flex-wrap:wrap;}' +
  '@media (max-width:600px){.cc-panel__foot{flex-direction:column;align-items:stretch;}' +
    '.cc-panel__closer{max-width:none;}' +
    '.cc-foot-actions{flex-direction:column;align-items:stretch;}' +
    '.cc-foot-actions .cc-btn{width:100%;}}' +
  '@media (prefers-reduced-motion:reduce){.cc-banner,.cc-overlay,.cc-panel,.cc-toggle,.cc-toggle__knob,' +
    '.cc-row__sign,.cc-row__panel{transition:none;}}';

  /* ---------- Copy (original to Tayrona Capital) ---------- */
  var BANNER_BODY = 'We use cookies to run this site and, with your permission, to understand how it is used. Only the essentials are on by default. You choose the rest.';
  var PANEL_INTRO = 'Choose which cookies we may use. The essentials are always on so the site works. Everything else stays off until you allow it, and you can change your choice at any time.';
  var ESSENTIAL_TEXT = 'Keep the site working: security, page navigation, and remembering the privacy choices you make here. They are always on and carry no marketing data.';

  function rowsMarkup() {
    var html =
      '<div class="cc-row cc-row--static">' +
        '<div class="cc-row__top">' +
          '<span class="cc-row__head" aria-disabled="true">' +
            '<span class="cc-row__name">Strictly Necessary</span>' +
          '</span>' +
          '<span class="cc-tag">Always On</span>' +
        '</div>' +
        '<p class="cc-row__text" style="padding-left:0">' + ESSENTIAL_TEXT + '</p>' +
      '</div>';

    CATEGORIES.forEach(function (c, i) {
      var pid = 'cc-desc-' + c.id;
      html +=
        '<div class="cc-row" data-cat-row="' + c.id + '">' +
          '<div class="cc-row__top">' +
            '<button type="button" class="cc-row__head" data-cc="expand" aria-expanded="false" aria-controls="' + pid + '">' +
              '<span class="cc-row__sign" aria-hidden="true"></span>' +
              '<span class="cc-row__name">' + c.name + '</span>' +
            '</button>' +
            '<button type="button" class="cc-toggle" data-cc="toggle" data-cat="' + c.id + '" role="switch" ' +
              'aria-checked="false" aria-label="' + c.name + ' cookies"><span class="cc-toggle__knob"></span></button>' +
          '</div>' +
          '<div class="cc-row__panel" id="' + pid + '"><p class="cc-row__text">' + c.text + '</p></div>' +
        '</div>';
    });
    return html;
  }

  function buildDOM() {
    var style = document.createElement('style');
    style.id = 'cc-style';
    style.textContent = css;
    document.head.appendChild(style);

    var banner = document.createElement('aside');
    banner.className = 'cc-banner';
    banner.setAttribute('role', 'region');
    banner.setAttribute('aria-label', 'Cookie notice');
    banner.innerHTML =
      '<div class="cc-banner__inner">' +
        '<p class="cc-banner__text">' + BANNER_BODY +
          ' <a href="privacy.html">Read our Privacy Policy</a></p>' +
        '<div class="cc-actions">' +
          '<button type="button" class="cc-btn cc-btn--primary" data-cc="accept">Accept All</button>' +
          '<button type="button" class="cc-btn cc-btn--ghost" data-cc="reject">Reject All</button>' +
          '<button type="button" class="cc-textlink" data-cc="manage">Manage Preferences</button>' +
        '</div>' +
      '</div>';

    var overlay = document.createElement('div');
    overlay.className = 'cc-overlay';
    overlay.innerHTML =
      '<div class="cc-panel" role="dialog" aria-modal="true" aria-labelledby="cc-panel-title">' +
        '<h2 class="cc-panel__title" id="cc-panel-title">Cookie Preferences</h2>' +
        '<p class="cc-panel__intro">' + PANEL_INTRO + '</p>' +
        '<div class="cc-rows">' + rowsMarkup() + '</div>' +
        '<div class="cc-panel__foot">' +
          '<p class="cc-panel__closer">We do not track you by default. You decide.</p>' +
          '<div class="cc-foot-actions">' +
            '<button type="button" class="cc-btn cc-btn--ghost" data-cc="reject">Reject All</button>' +
            '<button type="button" class="cc-btn cc-btn--ghost" data-cc="accept">Accept All</button>' +
            '<button type="button" class="cc-btn cc-btn--primary" data-cc="save">Save Preferences</button>' +
          '</div>' +
        '</div>' +
      '</div>';

    document.body.appendChild(banner);
    document.body.appendChild(overlay);
    return { banner: banner, overlay: overlay };
  }

  function init() {
    var nodes = buildDOM();
    var banner = nodes.banner;
    var overlay = nodes.overlay;

    /* Dynamic copyright year, set wherever [data-year] appears */
    var y = String(new Date().getFullYear());
    document.querySelectorAll('[data-year]').forEach(function (el) { el.textContent = y; });

    var toggles = {};
    overlay.querySelectorAll('[data-cc="toggle"]').forEach(function (t) {
      toggles[t.getAttribute('data-cat')] = t;
    });
    var choice = readChoice();

    function showBanner() { setTimeout(function () { banner.classList.add('cc-show'); }, 60); }
    function hideBanner() { banner.classList.remove('cc-show'); }

    function setToggle(cat, on) {
      if (toggles[cat]) toggles[cat].setAttribute('aria-checked', on ? 'true' : 'false');
    }
    function setToggles(prefs) {
      CATEGORIES.forEach(function (c) { setToggle(c.id, !!(prefs && prefs[c.id])); });
    }
    function readToggles() {
      var p = {};
      CATEGORIES.forEach(function (c) {
        p[c.id] = toggles[c.id].getAttribute('aria-checked') === 'true';
      });
      return p;
    }

    function openPanel() {
      setToggles(choice || allPrefs(false));
      overlay.classList.add('cc-show');
    }
    function closePanel() { overlay.classList.remove('cc-show'); }

    function commit(prefs) {
      choice = writeChoice(prefs);
      applyChoice(choice);
      hideBanner();
      closePanel();
    }

    /* Apply a prior choice on load; otherwise show the banner */
    if (choice && choice.decided) {
      applyChoice(choice);
    } else {
      showBanner();
    }

    /* Banner actions */
    banner.addEventListener('click', function (e) {
      var t = e.target.closest('[data-cc]');
      if (!t) return;
      var act = t.getAttribute('data-cc');
      if (act === 'accept') commit(allPrefs(true));
      else if (act === 'reject') commit(allPrefs(false));
      else if (act === 'manage') openPanel();
    });

    /* Panel: expand rows, flip toggles, and commit */
    overlay.addEventListener('click', function (e) {
      var ctrl = e.target.closest('[data-cc]');
      if (ctrl) {
        var act = ctrl.getAttribute('data-cc');
        if (act === 'expand') {
          var row = ctrl.closest('.cc-row');
          var open = row.classList.toggle('cc-row--open');
          ctrl.setAttribute('aria-expanded', open ? 'true' : 'false');
          return;
        }
        if (act === 'toggle') {
          ctrl.setAttribute('aria-checked', ctrl.getAttribute('aria-checked') !== 'true' ? 'true' : 'false');
          return;
        }
        if (act === 'accept') { setToggles(allPrefs(true)); return; }
        if (act === 'reject') { setToggles(allPrefs(false)); return; }
        if (act === 'save') { commit(readToggles()); return; }
      }
      if (e.target === overlay) closePanel(); /* click backdrop to dismiss */
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && overlay.classList.contains('cc-show')) closePanel();
    });

    /* Footer "Cookie Preferences" link (and any [data-cookie-prefs]) */
    document.addEventListener('click', function (e) {
      var t = e.target.closest('[data-cookie-prefs]');
      if (t) { e.preventDefault(); openPanel(); }
    });

    window.__tayronaCookies = {
      open: openPanel,
      get: readChoice,
      allowed: function (cat) { var c = readChoice(); return !!(c && c[cat]); },
      reset: function () { try { localStorage.removeItem(STORAGE_KEY); } catch (e) {} }
    };
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
