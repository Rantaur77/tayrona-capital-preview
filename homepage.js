/* ==========================================================================
   TAYRONA CAPITAL v2 — Cinematic scroll engine
   ========================================================================== */
(function () {
  'use strict';

  document.documentElement.classList.add('js');

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---- Nav condense on scroll ---- */
  const nav = document.querySelector('.nav');
  const onScrollNav = () => {
    if (window.scrollY > 40) nav.classList.add('scrolled');
    else nav.classList.remove('scrolled');
  };
  onScrollNav();
  window.addEventListener('scroll', onScrollNav, { passive: true });

  /* ---- Mobile menu ---- */
  const toggle = document.querySelector('.nav__toggle');
  const links = document.querySelector('.nav__links');
  if (toggle) {
    toggle.addEventListener('click', () => {
      const open = links.classList.toggle('open');
      nav.classList.toggle('menu-open', open);
    });
    links.querySelectorAll('a').forEach((a) =>
      a.addEventListener('click', () => {
        links.classList.remove('open');
        nav.classList.remove('menu-open');
      })
    );
  }

  /* ---- Reveal on scroll (rect-based — reliable in every embed context) ---- */
  const revealEls = Array.prototype.slice.call(
    document.querySelectorAll('.reveal, .reveal-line')
  );
  if (reduceMotion) {
    revealEls.forEach((el) => el.classList.add('in'));
  } else {
    const checkReveal = () => {
      const vh = window.innerHeight || document.documentElement.clientHeight;
      for (let i = revealEls.length - 1; i >= 0; i--) {
        const el = revealEls[i];
        const r = el.getBoundingClientRect();
        if (r.top < vh * 0.92 && r.bottom > 0) {
          el.classList.add('in');
          // Safety: lock in the final visible state after the animation window
          // so content paints even where CSS animations don't composite.
          (function (node) {
            setTimeout(function () { node.classList.add('shown'); }, 1700);
          })(el);
          revealEls.splice(i, 1);
        }
      }
    };
    // Let the browser paint the hidden state first, THEN trigger the reveal
    // on a later frame so the entrance animation composites/repaints reliably.
    requestAnimationFrame(() => requestAnimationFrame(checkReveal));
    window.addEventListener('scroll', checkReveal, { passive: true });
    window.addEventListener('resize', checkReveal, { passive: true });
    window.addEventListener('load', () =>
      requestAnimationFrame(() => requestAnimationFrame(checkReveal))
    );
    // IntersectionObserver backstop: fires even in embedders where native
    // scroll events are swallowed (observed in some webview hosts).
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver((entries) => {
        if (entries.some((e) => e.isIntersecting)) checkReveal();
      }, { rootMargin: '0px 0px -8% 0px' });
      revealEls.forEach((el) => io.observe(el));
    }
    // Extra safety passes for late layout / font-swap shifts
    setTimeout(checkReveal, 400);
    setTimeout(checkReveal, 1000);
  }

  /* ---- Parallax hero (translate disabled: the sticky-pin dim handler below
     now owns .hero__media transform) ---- */
  const heroMedia = document.querySelector('.hero__media');
  const hero = document.querySelector('.hero--home');

  /* ---- Subtle pointer drift on hero art layer ---- */
  if (heroMedia && !reduceMotion && window.matchMedia('(pointer: fine)').matches) {
    window.addEventListener('mousemove', (e) => {
      const x = (e.clientX / window.innerWidth - 0.5) * 14;
      const y = (e.clientY / window.innerHeight - 0.5) * 10;
      heroMedia.style.setProperty('--mx', x + 'px');
      heroMedia.style.setProperty('--my', y + 'px');
    });
  }

  /* ---- Hero swirl — the exact Tayrona mark, alive (rotate / sparkle / parallax) ---- */
  const canvas = document.querySelector('.hero__canvas');
  if (canvas && hero) {
    const ctx = canvas.getContext('2d');
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const layer = document.createElement('canvas');
    const lctx = layer.getContext('2d');
    let W = 0, H = 0, cx = 0, cy = 0, size = 0;
    let pX = 0, pY = 0, cX = 0, cY = 0;
    const fine = window.matchMedia('(pointer: fine)').matches;

    // Tint the white swirl to warm-white (matches the headline) once loaded
    let tinted = null, ready = false;
    const swirlImg = new Image();
    swirlImg.onload = () => {
      const s = swirlImg.width;
      tinted = document.createElement('canvas');
      tinted.width = s; tinted.height = s;
      const tc = tinted.getContext('2d');
      tc.drawImage(swirlImg, 0, 0);
      tc.globalCompositeOperation = 'source-in';
      tc.fillStyle = '#F2ECDD';
      tc.fillRect(0, 0, s, s);
      ready = true;
    };
    swirlImg.src = (window.__resources && window.__resources.heroSwirl) || 'assets/swirl_white.png';

    const resize = () => {
      const r = hero.getBoundingClientRect();
      W = r.width; H = r.height;
      canvas.width = layer.width = Math.round(W * dpr);
      canvas.height = layer.height = Math.round(H * dpr);
      canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      lctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const small = W < 760;
      cx = W * (small ? 0.5 : 0.72);
      cy = H * (small ? 0.36 : 0.47);
      size = Math.min(W, H) * (small ? 1.0 : 0.86); // swirl diameter
    };
    resize();
    window.addEventListener('resize', resize, { passive: true });

    if (fine && !reduceMotion) {
      window.addEventListener('mousemove', (e) => {
        pX = (e.clientX / window.innerWidth - 0.5);
        pY = (e.clientY / window.innerHeight - 0.5);
      });
    }

    const draw = (t) => {
      cX += (pX - cX) * 0.05;
      cY += (pY - cY) * 0.05;
      const gx = cx + cX * 30;
      const gy = cy + cY * 22;

      ctx.clearRect(0, 0, W, H);
      // soft warm glow anchoring the mark
      const g = ctx.createRadialGradient(gx, gy, 0, gx, gy, size * 0.6);
      g.addColorStop(0, 'rgba(242, 236, 221, 0.10)');
      g.addColorStop(0.5, 'rgba(242, 236, 221, 0.04)');
      g.addColorStop(1, 'rgba(242, 236, 221, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);

      if (!ready) return;

      const rot = reduceMotion ? -0.15 : t * 0.00004;
      const breath = reduceMotion ? 1 : 1 + Math.sin(t * 0.0003) * 0.025;

      lctx.clearRect(0, 0, W, H);
      lctx.save();
      lctx.translate(gx, gy);
      lctx.rotate(rot);
      lctx.scale(breath, breath);
      lctx.drawImage(tinted, -size / 2, -size / 2, size, size);
      // sparkle: bright glints that orbit and brighten only the swirl pixels
      if (!reduceMotion) {
        lctx.globalCompositeOperation = 'source-atop';
        for (let k = 0; k < 3; k++) {
          const a = t * 0.0006 * (k % 2 ? -1 : 1) + k * 2.1;
          const orbit = size * (0.18 + 0.13 * k);
          const sx = Math.cos(a) * orbit;
          const sy = Math.sin(a) * orbit;
          const rad = size * (0.2 - 0.03 * k);
          const sg = lctx.createRadialGradient(sx, sy, 0, sx, sy, rad);
          sg.addColorStop(0, 'rgba(255, 253, 246, 0.85)');
          sg.addColorStop(1, 'rgba(255, 253, 246, 0)');
          lctx.fillStyle = sg;
          lctx.beginPath();
          lctx.arc(sx, sy, rad, 0, 6.2832);
          lctx.fill();
        }
        lctx.globalCompositeOperation = 'source-over';
      }
      lctx.restore();
      ctx.drawImage(layer, 0, 0, W, H);
    };

    if (reduceMotion) {
      const once = () => { if (ready) draw(0); else requestAnimationFrame(once); };
      requestAnimationFrame(once);
    } else {
      const loop = (ts) => {
        if (window.scrollY < H * 1.1) draw(ts);
        requestAnimationFrame(loop);
      };
      requestAnimationFrame(loop);
    }
  }

  /* ---- Buttery smooth scroll + scroll-fade choreography (Lenis + GSAP) ---- */
  const dimTrack = document.querySelector('.hero--home');
  const dimOverlay = document.querySelector('.hero__dim');
  const dimMedia = document.querySelector('.hero__media');
  const sceneBg = document.querySelector('.scene-bg');
  const COL_DARK = '#0B0907';
  const COL_BLUE = '#070F22';
  const hasGsap = typeof window.gsap !== 'undefined' && typeof window.ScrollTrigger !== 'undefined';

  if (hasGsap && !reduceMotion) {
    gsap.registerPlugin(ScrollTrigger);

    /* Lenis smooth scroll */
    let lenis = null;
    if (typeof window.Lenis !== 'undefined') {
      document.documentElement.style.scrollBehavior = 'auto';
      lenis = new Lenis({
        duration: 1.15,
        easing: function (t) { return Math.min(1, 1.001 - Math.pow(2, -10 * t)); },
        smoothWheel: true
      });
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add(function (time) { lenis.raf(time * 1000); });
      gsap.ticker.lagSmoothing(0);
      ScrollTrigger.addEventListener('refresh', function () { lenis.resize(); });

      /* Route in-page anchors through Lenis so they stay smooth */
      document.querySelectorAll('a[href^="#"]').forEach(function (a) {
        a.addEventListener('click', function (e) {
          const id = a.getAttribute('href');
          if (id.length < 2) return;
          const target = document.querySelector(id);
          if (!target) return;
          e.preventDefault();
          lenis.scrollTo(target, { offset: 0, duration: 1.4 });
        });
      });
    }

    /* Hero: grey + slight zoom as it pins */
    if (dimTrack && dimOverlay) {
      gsap.timeline({ scrollTrigger: { trigger: dimTrack, start: 'top top', end: 'bottom bottom', scrub: 0.5 } })
        .fromTo(dimOverlay, { opacity: 0 }, { opacity: 0.66, ease: 'none' }, 0)
        .fromTo(dimMedia, { scale: 1 }, { scale: 1.06, ease: 'none' }, 0);
    }

    /* Backdrop: fade to Tayrona blue before the pin (blank blue), hold through it, back to black after */
    if (sceneBg) {
      gsap.set(sceneBg, { backgroundColor: COL_DARK });
      gsap.timeline({ scrollTrigger: { trigger: '.intro', start: 'top 85%', end: 'top 22%', scrub: 0.6 } })
        .to(sceneBg, { backgroundColor: COL_BLUE, ease: 'none' });
      gsap.timeline({ scrollTrigger: { trigger: '.intro', start: 'bottom 78%', end: 'bottom 28%', scrub: 0.6 } })
        .to(sceneBg, { backgroundColor: COL_DARK, ease: 'none' });
    }

    /* Statement: blank blue hold, then the three lines pop up one by one while pinned */
    const rises = document.querySelectorAll('.intro .intro-rise');
    if (rises.length) {
      gsap.set(rises, { yPercent: 115 });
      gsap.timeline({ scrollTrigger: { trigger: '.intro', start: 'top top', end: 'bottom bottom', scrub: 0.6 } })
        .to({}, { duration: 0.6 })
        .to(rises[0], { yPercent: 0, duration: 0.7, ease: 'power2.out' })
        .to(rises[1], { yPercent: 0, duration: 0.7, ease: 'power2.out' }, '+=0.4')
        .to(rises[2], { yPercent: 0, duration: 0.7, ease: 'power2.out' }, '+=0.4')
        .to({}, { duration: 0.7 });
    }
  } else {
    /* Fallback (no libraries / reduced motion): static blue statement, lines visible */
    const pin = document.querySelector('.intro__pin');
    if (pin) pin.style.background = COL_BLUE;
    document.querySelectorAll('.intro .intro-rise').forEach(function (r) { r.style.transform = 'none'; });
    if (dimTrack && dimOverlay) {
      const onHeroDim = () => {
        const vh = window.innerHeight || document.documentElement.clientHeight;
        const total = dimTrack.offsetHeight - vh;
        const scrolled = Math.min(Math.max(-dimTrack.getBoundingClientRect().top, 0), total);
        const p = total > 0 ? scrolled / total : 0;
        dimOverlay.style.opacity = (p * 0.66).toFixed(3);
      };
      onHeroDim();
      window.addEventListener('scroll', onHeroDim, { passive: true });
      window.addEventListener('resize', onHeroDim, { passive: true });
    }
  }

  /* Nav: translucent over the hero video, solid once past it (homepage only) */
  const navEl = document.querySelector('.nav');
  const introSec = document.querySelector('.intro');
  if (navEl && introSec && document.body.classList.contains('home')) {
    const onNavSolid = () => {
      const vh = window.innerHeight || document.documentElement.clientHeight;
      navEl.classList.toggle('nav--solid', introSec.getBoundingClientRect().top < vh * 0.5);
    };
    onNavSolid();
    window.addEventListener('scroll', onNavSolid, { passive: true });
    window.addEventListener('resize', onNavSolid, { passive: true });
  }

  /* ==========================================================================
     AWARD LAYER — sitewide signature interactions
     ========================================================================== */
  const finePointer = window.matchMedia('(pointer: fine)').matches;

  /* ---- Gold scroll spine on every page ---- */
  if (!document.querySelector('.spine')) {
    const spineEl = document.createElement('div');
    spineEl.className = 'spine';
    spineEl.setAttribute('aria-hidden', 'true');
    spineEl.innerHTML = '<div class="spine__fill"></div>';
    document.body.appendChild(spineEl);
  }
  {
    // rAF-polled (not scroll-event) so it works even where scroll events
    // are swallowed by the embedder; writes only when the value changes.
    const fill = document.querySelector('.spine__fill');
    if (fill) {
      let last = -1;
      const drive = () => {
        const max = document.documentElement.scrollHeight - window.innerHeight;
        const p = Math.round((max > 0 ? window.scrollY / max : 0) * 1000);
        if (p !== last) { last = p; fill.style.height = (p / 10).toFixed(1) + '%'; }
        requestAnimationFrame(drive);
      };
      requestAnimationFrame(drive);
    }
  }

  /* ---- Cursor halo: soft gold ring trailing the pointer ---- */
  if (finePointer && !reduceMotion) {
    const halo = document.createElement('div');
    halo.className = 'cursor-halo';
    halo.setAttribute('aria-hidden', 'true');
    document.body.appendChild(halo);
    let hx = -100, hy = -100, cx = -100, cy = -100, live = false, raf = null;
    const loop = () => {
      cx += (hx - cx) * 0.16;
      cy += (hy - cy) * 0.16;
      halo.style.translate = cx.toFixed(1) + 'px ' + cy.toFixed(1) + 'px';
      raf = requestAnimationFrame(loop);
    };
    window.addEventListener('mousemove', (e) => {
      hx = e.clientX; hy = e.clientY;
      if (!live) { live = true; cx = hx; cy = hy; halo.classList.add('is-live'); }
      if (raf == null) raf = requestAnimationFrame(loop);
    }, { passive: true });
    document.addEventListener('mouseleave', () => { halo.classList.remove('is-live'); live = false; });
    document.addEventListener('mouseenter', () => { if (hx > -50) { halo.classList.add('is-live'); live = true; } });
    const HOT = 'a, button, [role="button"], input, select, textarea, label, summary, image-slot';
    document.addEventListener('mouseover', (e) => {
      halo.classList.toggle('is-link', !!(e.target.closest && e.target.closest(HOT)));
    }, { passive: true });
    document.addEventListener('mousedown', () => halo.classList.add('is-down'));
    document.addEventListener('mouseup', () => halo.classList.remove('is-down'));
  }

  /* ---- Page-fade veil: crossfade between internal pages ---- */
  {
    const veil = document.createElement('div');
    veil.className = 'page-veil';
    veil.setAttribute('aria-hidden', 'true');
    document.body.appendChild(veil);
    // Arriving: if a previous page covered the veil, uncover on this one.
    window.addEventListener('pageshow', () => veil.classList.remove('is-cover'));
    document.addEventListener('click', (e) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = e.target.closest && e.target.closest('a[href]');
      if (!a || a.target === '_blank' || a.hasAttribute('download')) return;
      const href = a.getAttribute('href');
      if (!href || href.startsWith('#') || href.startsWith('mailto:') || href.startsWith('tel:')) return;
      let url;
      try { url = new URL(href, location.href); } catch (err) { return; }
      if (url.origin !== location.origin) return;
      // same-page anchor: let smooth scroll handle it
      if (url.pathname === location.pathname && url.hash) return;
      e.preventDefault();
      veil.classList.add('is-cover');
      setTimeout(() => { location.href = url.href; }, reduceMotion ? 0 : 430);
    });
  }

  /* ---- Venture spotlight: glow follows the cursor over each card ---- */
  if (finePointer) {
    document.querySelectorAll('.venture').forEach((card) => {
      if (!card.querySelector('.venture__spot')) {
        const spot = document.createElement('div');
        spot.className = 'venture__spot';
        spot.setAttribute('aria-hidden', 'true');
        card.prepend(spot);
      }
      card.addEventListener('mousemove', (e) => {
        const r = card.getBoundingClientRect();
        card.style.setProperty('--sx', (((e.clientX - r.left) / r.width) * 100).toFixed(1) + '%');
        card.style.setProperty('--sy', (((e.clientY - r.top) / r.height) * 100).toFixed(1) + '%');
      }, { passive: true });
    });
  }

  /* ---- Homepage extras that need GSAP ---- */
  if (hasGsap && !reduceMotion) {
    /* Scroll cue fades as the hero dims */
    const cue = document.querySelector('.hero--home .hero__cue');
    if (cue) {
      gsap.to(cue, {
        opacity: 0,
        scrollTrigger: { trigger: '.hero--home', start: 'top top', end: '18% top', scrub: 0.4 }
      });
    }
    /* Model statement: masked lines rise on scrub */
    const mRises = gsap.utils.toArray('.model__statement .m-rise');
    if (mRises.length) {
      gsap.set(mRises, { yPercent: 112 });
      gsap.timeline({
        scrollTrigger: { trigger: '.model', start: 'top 78%', end: 'top 24%', scrub: 0.6 }
      }).to(mRises, { yPercent: 0, stagger: 0.16, ease: 'power2.out' });
    }
  }

  /* ---- Entry veil (homepage, once per session) ---- */
  {
    const entry = document.querySelector('.entry');
    if (entry) {
      let seen = false;
      try { seen = !!sessionStorage.getItem('tc-entered'); } catch (err) {}
      if (seen || reduceMotion) {
        document.documentElement.classList.add('tc-entered');
      } else {
        const finish = () => {
          if (entry.classList.contains('is-done')) return;
          entry.classList.add('is-done');
          try { sessionStorage.setItem('tc-entered', '1'); } catch (err) {}
          setTimeout(() => entry.remove(), 1400);
        };
        setTimeout(finish, 2100);           // the beat: mark, word, line, part
        window.addEventListener('load', () => setTimeout(finish, 1600));
        entry.addEventListener('click', finish); // impatient hands welcome
      }
    }
  }
})();
