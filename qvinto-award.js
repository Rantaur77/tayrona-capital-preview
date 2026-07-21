/* ==========================================================================
   QVINTO — award build choreography
   Three independent passes, each with its own graceful floor:

   A. Lazy heavy backgrounds — the marble, waterfall and origin-bleed plates
      (10MB+ combined) load just ahead of the viewport instead of up front.
      Without JS the original CSS backgrounds simply load eagerly.

   B. The lapidary reel, rebuilt — same cadence and transforms as before,
      now with a mono counter, a gold progress hairline, and keyboard
      arrows. Auto-advance still respects prefers-reduced-motion.

   C. Scroll choreography — when GSAP + ScrollTrigger are present (Lenis is
      created by homepage.js), the marble parallax is rewired onto scrubbed
      triggers, the hero exits with depth, headings rise through masks, and
      the figures breathe within their frames. When the libraries are absent
      or motion is reduced, the original rAF parallax runs unchanged and the
      shared reveal engine keeps the page alive.
   ========================================================================== */
(function () {
  'use strict';

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var __reel = null; /* set by the reel, read by the viewer */

  /* ======================================================================
     A. Lazy heavy backgrounds
     <html class="lzbg"> (set inline in <head>) blanks the heavy CSS
     backgrounds; .bg-in restores each one just before it is needed.
     ====================================================================== */
  (function lazyBackgrounds() {
    var els = document.querySelectorAll('.q-marble__bg, .q-origin__bleed');
    if (!els.length) return;
    if (!('IntersectionObserver' in window)) {
      Array.prototype.forEach.call(els, function (el) { el.classList.add('bg-in'); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) {
          e.target.classList.add('bg-in');
          io.unobserve(e.target);
        }
      });
    }, { rootMargin: '120% 0%' });
    Array.prototype.forEach.call(els, function (el) { io.observe(el); });
  })();

  /* ======================================================================
     B. Lapidary reel — counter, progress hairline, keyboard
     ====================================================================== */
  (function reel() {
    var reel = document.querySelector('.q-reel');
    if (!reel) return;
    var slides = Array.prototype.slice.call(reel.querySelectorAll('.q-reel__slide'));
    var arrows = Array.prototype.slice.call(reel.querySelectorAll('.q-reel__arrow'));
    var viewport = reel.querySelector('.q-reel__viewport');
    var n = slides.length, cur = 0, DELAY = 5000, timer = null;

    /* meta: progress hairline only — the cadence, not a number */
    var meta = document.createElement('div');
    meta.className = 'q-reel__meta';
    meta.innerHTML = '<span class="q-reel__bar" aria-hidden="true"><i></i></span>';
    viewport.appendChild(meta);
    var bar = meta.querySelector('.q-reel__bar');
    bar.style.setProperty('--reel-delay', DELAY + 'ms');

    /* the whole reel invites a closer look */
    var openBtn = document.createElement('button');
    openBtn.type = 'button';
    openBtn.className = 'q-reel__open';
    openBtn.setAttribute('aria-label', 'View the ring full screen');
    openBtn.innerHTML = '<span class="q-plate__cue">Click to Enlarge</span>';
    viewport.appendChild(openBtn);

    function place() {
      slides.forEach(function (s, i) {
        var active = i === cur;
        s.classList.toggle('is-active', active);
        if (!active) {
          var before = i < cur;
          s.style.setProperty('--reel-x', before ? '-6%' : '6%');
          s.style.setProperty('--reel-r', before ? '8deg' : '-8deg');
        }
      });
    }
    function armBar() {
      bar.classList.remove('run');
      void bar.offsetWidth; /* restart the hairline */
      if (timer) bar.classList.add('run');
    }
    function go(i) { cur = (i + n) % n; place(); armBar(); }
    function start() {
      if (reduce || timer) return;
      timer = setInterval(function () { go(cur + 1); }, DELAY);
      armBar();
    }
    function stop() {
      if (timer) { clearInterval(timer); timer = null; }
      bar.classList.remove('run');
    }
    arrows.forEach(function (a) {
      a.addEventListener('click', function () {
        var wasRunning = !!timer;
        stop();
        go(cur + parseInt(a.dataset.dir, 10));
        if (wasRunning) start();
      });
    });
    viewport.addEventListener('mouseenter', stop);
    viewport.addEventListener('mouseleave', start);
    viewport.addEventListener('focusin', stop);
    viewport.addEventListener('focusout', start);
    viewport.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') { e.preventDefault(); go(cur - 1); }
      if (e.key === 'ArrowRight') { e.preventDefault(); go(cur + 1); }
    });
    place();
    start();

    __reel = {
      viewport: viewport,
      openBtn: openBtn,
      slides: slides,
      getIndex: function () { return cur; },
      setIndex: function (i) { cur = (i + n) % n; place(); },
      stop: stop,
      start: start
    };
  })();

  /* ======================================================================
     B1b. Hero video
     Fades in over the gem-lit still once it is genuinely playing. Waits
     for the entry curtain (q:enter) when there is one; plays soon after
     load when there is not. Reduced motion keeps the photograph.
     ====================================================================== */
  (function heroVideo() {
    var video = document.querySelector('.qhero__video');
    if (!video) return;
    var ctrl = document.querySelector('.qhero__media-ctrl');
    var playBtn = document.querySelector('[data-video-play]');
    var muteBtn = document.querySelector('[data-video-mute]');
    var started = false, userPaused = false;

    video.addEventListener('error', function () {
      if (ctrl) ctrl.setAttribute('hidden', '');
    });

    /* the buttons always tell the truth, whoever paused the film —
       the person, the browser's autoplay policy, or the off-screen guard */
    video.addEventListener('play', function () { setPlayState(true); });
    video.addEventListener('pause', function () { setPlayState(false); });

    function setPlayState(playing) {
      if (!playBtn) return;
      playBtn.setAttribute('aria-pressed', playing ? 'true' : 'false');
      playBtn.setAttribute('aria-label', playing ? 'Pause video' : 'Play video');
    }
    function showCtrl() {
      if (ctrl) ctrl.removeAttribute('hidden');
    }
    function playNow() {
      var p = video.play();
      if (p && p.then) {
        p.then(function () {
          video.classList.add('is-playing');
          showCtrl();
          setPlayState(true);
        }).catch(function () {
          /* autoplay refused: the still remains, offer the Play button */
          showCtrl();
          setPlayState(false);
        });
      } else {
        video.classList.add('is-playing');
        showCtrl();
        setPlayState(true);
      }
    }
    function tryPlay() {
      if (started) return;
      started = true;
      /* autoplay is always silent, whatever state we arrive in */
      video.muted = true;
      if (muteBtn) {
        muteBtn.setAttribute('aria-pressed', 'false');
        muteBtn.setAttribute('aria-label', 'Unmute video');
      }
      playNow();
    }

    if (reduce) {
      /* the film is opt-in: no autoplay, controls in the Play state */
      started = true;
      setPlayState(false);
      video.addEventListener('canplay', showCtrl, { once: true });
      video.load();
    } else {
      document.addEventListener('q:enter', tryPlay);
      setTimeout(tryPlay, 4200); /* backstop if the curtain never lifts */
    }

    if (playBtn) {
      playBtn.addEventListener('click', function () {
        if (video.paused) {
          userPaused = false;
          video.classList.add('is-playing');
          playNow();
        } else {
          userPaused = true;
          video.pause();
          setPlayState(false);
        }
      });
    }
    if (muteBtn) {
      muteBtn.addEventListener('click', function () {
        video.muted = !video.muted;
        muteBtn.setAttribute('aria-pressed', video.muted ? 'false' : 'true');
        muteBtn.setAttribute('aria-label', video.muted ? 'Unmute video' : 'Mute video');
        /* first unmute may need an explicit play to satisfy autoplay policy */
        if (!video.muted && video.paused) { userPaused = false; playNow(); }
      });
    }

    /* don't decode frames nobody can see — but never fight the person */
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (en) {
        if (!started || userPaused) return;
        if (en[0].isIntersecting) {
          if (video.classList.contains('is-playing')) video.play().catch(function () {});
        } else {
          video.pause();
        }
      }, { rootMargin: '15%' }).observe(video);
    }
  })();

  /* ======================================================================
     B2. The Collections viewer — a plate opens into the room
     Click (or Enter) on a plate and it morphs, shared-element style, into
     a full-screen viewing state: one piece at a time on a deep emerald
     ground, cycling on the house 5s cadence, by wheel, swipe, arrows or
     keyboard. Close, Esc or the veil collapses it back into whichever
     plate is current. Without GSAP it opens with a plain fade; with
     reduced motion there is no auto-advance and no morph.
     ====================================================================== */
  (function collectionsViewer() {
    var plates = Array.prototype.slice.call(document.querySelectorAll('.q-plate'));

    function slotData(host) {
      var slot = host.querySelector('image-slot');
      if (!slot || !slot.getAttribute('src')) return null;
      return {
        src: slot.getAttribute('src'),
        alt: slot.getAttribute('placeholder') || 'Qvinto high jewellery'
      };
    }
    var plateData = plates.map(slotData).filter(Boolean);
    if (plateData.length !== plates.length) plates = [];

    var gallery = [], galleryKey = '';
    var cur = 0, isOpen = false, timer = null, DELAY = 5000, showPaused = false;
    var lastFocus = null, wheelAcc = 0, wheelLock = 0;
    var imgs = [];

    /* ---- overlay DOM (built here so a no-JS page carries none of it) ---- */
    var root = document.createElement('div');
    root.className = 'q-viewer';
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-modal', 'true');
    root.setAttribute('aria-label', 'Full screen viewer');
    root.hidden = true;
    root.innerHTML =
      '<div class="q-viewer__veil"></div>' +
      '<figure class="q-viewer__stage"></figure>' +
      '<button type="button" class="q-viewer__close">Close</button>' +
      '<button type="button" class="q-reel__arrow q-viewer__arrow q-viewer__arrow--prev" data-dir="-1" aria-label="Previous piece">&larr;</button>' +
      '<button type="button" class="q-reel__arrow q-viewer__arrow q-viewer__arrow--next" data-dir="1" aria-label="Next piece">&rarr;</button>' +
      '<div class="q-viewer__meta">' +
      '<button type="button" class="qhero__btn q-viewer__pause" aria-label="Pause slideshow" aria-pressed="true">' +
      '<svg class="qhero__ic qhero__ic--pause" viewBox="0 0 24 24" aria-hidden="true"><rect x="7" y="6" width="3.4" height="12" rx="0.6"></rect><rect x="13.6" y="6" width="3.4" height="12" rx="0.6"></rect></svg>' +
      '<svg class="qhero__ic qhero__ic--play" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l11-6.5z"></path></svg>' +
      '</button>' +
      '<span class="q-reel__bar" aria-hidden="true"><i></i></span>' +
      '</div>';
    document.body.appendChild(root);

    var veil = root.querySelector('.q-viewer__veil');
    var stage = root.querySelector('.q-viewer__stage');
    var closeBtn = root.querySelector('.q-viewer__close');
    var arrowBtns = Array.prototype.slice.call(root.querySelectorAll('.q-viewer__arrow'));
    var pauseBtn = root.querySelector('.q-viewer__pause');
    var bar = root.querySelector('.q-reel__bar');
    bar.style.setProperty('--reel-delay', DELAY + 'ms');

    function withGsap() { return typeof window.gsap !== 'undefined' && !reduce; }

    function buildStage(data) {
      stage.innerHTML = '';
      imgs = data.map(function (d, i) {
        var im = document.createElement('img');
        im.className = 'q-viewer__img';
        im.src = d.src;
        im.alt = d.alt;
        im.draggable = false;
        stage.appendChild(im);
        return im;
      });
    }
    function sync() {
      imgs.forEach(function (im, i) { im.classList.toggle('is-active', i === cur); });
    }
    function setPauseUI(playing) {
      pauseBtn.setAttribute('aria-pressed', playing ? 'true' : 'false');
      pauseBtn.setAttribute('aria-label', playing ? 'Pause slideshow' : 'Play slideshow');
    }
    function armBar() {
      bar.classList.remove('run');
      void bar.offsetWidth;
      if (timer) bar.classList.add('run');
    }
    function startTimer() {
      if (reduce || timer || showPaused) return;
      timer = setInterval(function () { cur = (cur + 1) % gallery.length; sync(); armBar(); }, DELAY);
      armBar();
      setPauseUI(true);
    }
    function stopTimer() {
      if (timer) { clearInterval(timer); timer = null; }
      bar.classList.remove('run');
    }
    function step(d) {
      var wasRunning = !!timer;
      stopTimer();
      cur = (cur + d + gallery.length) % gallery.length;
      sync();
      if (wasRunning) startTimer();
    }

    /* The rect the active image occupies inside the stage (object-fit:
       contain), for the shared-element morph. */
    function stageFit(srcRect) {
      var r = stage.getBoundingClientRect();
      var im = imgs[cur];
      var aw = im.naturalWidth || (srcRect ? srcRect.width : 771);
      var ah = im.naturalHeight || (srcRect ? srcRect.height : 1311);
      var s = Math.min(r.width / aw, r.height / ah);
      var w = aw * s, h = ah * s;
      return { x: r.left + (r.width - w) / 2, y: r.top + (r.height - h) / 2, w: w, h: h };
    }
    function makeGhost(rect) {
      var g = document.createElement('img');
      g.src = gallery[cur].src;
      g.alt = '';
      g.className = 'q-viewer__ghost';
      g.style.left = rect.left + 'px';
      g.style.top = rect.top + 'px';
      g.style.width = rect.width + 'px';
      g.style.height = rect.height + 'px';
      root.appendChild(g);
      return g;
    }

    function lockScroll(on) {
      document.documentElement.classList.toggle('q-viewer-open', on);
      if (window.__lenis) { on ? window.__lenis.stop() : window.__lenis.start(); }
    }

    /* Where the piece returns to when the room closes */
    function closeTarget() {
      if (galleryKey === 'rings' && __reel) {
        __reel.setIndex(cur); /* the reel greets you with the same ring */
        return __reel.viewport;
      }
      return plates[cur];
    }

    function openViewer(key, data, index, sourceEl, label) {
      if (isOpen || !data.length) return;
      isOpen = true;
      galleryKey = key;
      gallery = data;
      cur = index;
      showPaused = false;
      root.setAttribute('aria-label', label);
      buildStage(data);
      sync();
      lastFocus = document.activeElement;
      root.hidden = false;
      lockScroll(true);

      if (withGsap()) {
        var from = sourceEl.getBoundingClientRect();
        var to = stageFit(from);
        var ghost = makeGhost(from);
        gsap.set(sourceEl, { opacity: 0 });
        gsap.fromTo(veil, { opacity: 0 }, { opacity: 1, duration: 0.8, ease: 'power2.out' });
        gsap.to(ghost, {
          left: to.x, top: to.y, width: to.w, height: to.h,
          duration: 1.15, ease: 'expo.inOut',
          onComplete: function () {
            root.classList.add('is-open');
            gsap.set(sourceEl, { clearProps: 'opacity' });
            gsap.to(ghost, {
              opacity: 0, duration: 0.5, delay: 0.1,
              onComplete: function () { ghost.remove(); }
            });
          }
        });
      } else {
        root.classList.add('is-open');
      }
      closeBtn.focus();
      startTimer();
    }

    function closeViewer() {
      if (!isOpen) return;
      isOpen = false;
      stopTimer();
      root.classList.remove('is-open');
      var targetEl = closeTarget();

      function finish() {
        root.hidden = true;
        lockScroll(false);
        if (galleryKey === 'rings' && __reel) __reel.start();
        if (lastFocus && lastFocus.focus) lastFocus.focus();
      }

      if (withGsap() && targetEl) {
        var from = stageFit();
        var to = targetEl.getBoundingClientRect();
        var ghost = makeGhost({ left: from.x, top: from.y, width: from.w, height: from.h });
        gsap.set(targetEl, { opacity: 0 });
        gsap.to(veil, { opacity: 0, duration: 0.8, ease: 'power2.inOut', delay: 0.2 });
        gsap.to(ghost, {
          left: to.left, top: to.top, width: to.width, height: to.height,
          duration: 1.0, ease: 'expo.inOut',
          onComplete: function () {
            gsap.set(targetEl, { clearProps: 'opacity' });
            ghost.remove();
            finish();
          }
        });
      } else {
        finish();
      }
    }

    /* ---- controls ---- */
    arrowBtns.forEach(function (a) {
      a.addEventListener('click', function () { step(parseInt(a.dataset.dir, 10)); });
    });
    pauseBtn.addEventListener('click', function () {
      if (timer) {
        showPaused = true;
        stopTimer();
        setPauseUI(false);
      } else {
        showPaused = false;
        startTimer();
      }
    });
    closeBtn.addEventListener('click', closeViewer);
    veil.addEventListener('click', closeViewer);

    document.addEventListener('keydown', function (e) {
      if (!isOpen) return;
      if (e.key === 'Escape') { e.preventDefault(); closeViewer(); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); step(1); }
      else if (e.key === 'Tab') {
        var f = [closeBtn, arrowBtns[0], arrowBtns[1], pauseBtn];
        var idx = f.indexOf(document.activeElement);
        e.preventDefault();
        var nx = e.shiftKey ? (idx <= 0 ? f.length - 1 : idx - 1) : (idx === f.length - 1 || idx < 0 ? 0 : idx + 1);
        f[nx].focus();
      }
    });

    /* wheel cycles the pieces while the page beneath stays still */
    root.addEventListener('wheel', function (e) {
      e.preventDefault();
      var now = Date.now();
      if (now < wheelLock) return;
      wheelAcc += e.deltaY;
      if (Math.abs(wheelAcc) > 90) {
        step(wheelAcc > 0 ? 1 : -1);
        wheelAcc = 0;
        wheelLock = now + 700;
      }
    }, { passive: false });

    /* swipe */
    var tx = null;
    root.addEventListener('touchstart', function (e) { tx = e.changedTouches[0].clientX; }, { passive: true });
    root.addEventListener('touchend', function (e) {
      if (tx == null) return;
      var dx = e.changedTouches[0].clientX - tx;
      if (Math.abs(dx) > 44) step(dx < 0 ? 1 : -1);
      tx = null;
    }, { passive: true });

    /* ---- the invitation on each plate ---- */
    plates.forEach(function (p, i) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'q-plate__open';
      b.setAttribute('aria-label', 'View piece ' + (i + 1) + ' of ' + plates.length + ' full screen');
      b.innerHTML = '<span class="q-plate__cue">Click to Enlarge</span>';
      b.addEventListener('click', function () {
        openViewer('plates', plateData, i, plates[i], 'The Collections, full screen viewer');
      });
      p.appendChild(b);
    });

    /* ---- and on the lapidary reel ---- */
    if (__reel && __reel.openBtn) {
      var ringData = __reel.slides.map(slotData).filter(Boolean);
      if (ringData.length === __reel.slides.length) {
        __reel.openBtn.addEventListener('click', function () {
          __reel.stop();
          openViewer('rings', ringData, __reel.getIndex(), __reel.viewport, 'Lapidary and Craft, full screen viewer');
        });
      }
    }
  })();

  /* ======================================================================
     C. Scroll choreography
     ====================================================================== */
  var hasGsap = typeof window.gsap !== 'undefined' && typeof window.ScrollTrigger !== 'undefined';

  /* Original marble parallax, kept verbatim as the floor when the
     libraries are missing. Reduced motion keeps everything still. */
  function parallaxFallback() {
    if (reduce) return;
    var items = [].map.call(document.querySelectorAll('.q-parallax'), function (s) {
      return { s: s, bg: s.querySelector('.q-marble__bg'), sp: parseFloat(s.getAttribute('data-speed')) || 42 };
    }).filter(function (o) { return o.bg; });
    if (!items.length) return;
    var ticking = false;
    function update() {
      ticking = false;
      var vh = window.innerHeight || document.documentElement.clientHeight;
      items.forEach(function (o) {
        var r = o.s.getBoundingClientRect();
        var p = Math.max(0, Math.min(1, (vh - r.top) / (vh + r.height)));
        o.bg.style.transform = 'translate3d(0,' + ((p - 0.5) * o.sp) + '%,0)';
      });
    }
    function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(update); } }
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    update();
  }

  if (!hasGsap || reduce) {
    var lo = document.querySelector('.q-loader');
    if (lo) lo.remove();
    document.dispatchEvent(new CustomEvent('q:enter'));
    parallaxFallback();
    return;
  }

  /* -------- award mode -------- */
  gsap.registerPlugin(ScrollTrigger);
  document.documentElement.classList.add('award');

  var EASE = 'power4.out';

  /* ---- helpers ---- */
  function stripReveal(el) {
    el.classList.remove('reveal', 'reveal-line', 'in', 'shown');
  }

  /* Wrap an element's content in a mask so it can rise into view. */
  function mask(el) {
    var wrap = document.createElement('span');
    wrap.className = 'awl';
    var inner = document.createElement('span');
    inner.className = 'awl__in';
    while (el.firstChild) inner.appendChild(el.firstChild);
    wrap.appendChild(inner);
    el.appendChild(wrap);
    return inner;
  }

  /* ---- entry: the Maison opens ----
     A gold hairline draws while the page settles (tracks real load with a
     floor and a cap), then the curtain lifts and hands the moment to the
     hero. q:enter releases the letter rise and the video. */
  (function entry() {
    var loader = document.querySelector('.q-loader');
    if (!loader) {
      document.dispatchEvent(new CustomEvent('q:enter'));
      return;
    }
    var fill = loader.querySelector('.q-loader__bar i');
    var inner = loader.querySelector('.q-loader__inner');
    var done = false;
    var p = { v: 0 };
    function apply() { fill.style.transform = 'scaleX(' + p.v + ')'; }
    var sim = gsap.to(p, { v: 0.86, duration: 1.6, ease: 'power2.out', onUpdate: apply });

    function finish() {
      if (done) return;
      done = true;
      sim.kill();
      gsap.to(p, {
        v: 1, duration: 0.35, ease: 'power1.inOut', onUpdate: apply,
        onComplete: function () {
          gsap.timeline({ onComplete: function () { loader.remove(); } })
            .to(inner, { y: -44, autoAlpha: 0, duration: 0.55, ease: 'power2.in' })
            .to(loader, { yPercent: -100, duration: 1.05, ease: 'expo.inOut' }, '-=0.12')
            .add(function () { document.dispatchEvent(new CustomEvent('q:enter')); }, '-=0.8');
        }
      });
    }
    if (document.readyState === 'complete') { setTimeout(finish, 900); }
    else { window.addEventListener('load', function () { setTimeout(finish, 250); }); }
    setTimeout(finish, 3200); /* cap: never hold the door */
  })();

  /* ---- hero: letters of the name rise through a mask as the curtain lifts ---- */
  (function heroEntrance() {
    var title = document.querySelector('.qhero__title');
    var eyebrow = document.querySelector('.qhero__eyebrow');
    var sub = document.querySelector('.qhero__sub');
    if (!title) return;

    var text = title.textContent;
    title.setAttribute('aria-label', text);
    title.textContent = '';
    var holder = document.createElement('span');
    holder.className = 'awl';
    holder.setAttribute('aria-hidden', 'true');
    for (var i = 0; i < text.length; i++) {
      var c = document.createElement('span');
      c.className = 'awc';
      c.textContent = text[i];
      holder.appendChild(c);
    }
    title.appendChild(holder);

    var chars = title.querySelectorAll('.awc');
    gsap.set(chars, { yPercent: 118, rotate: 2.5 });
    if (eyebrow) gsap.set(eyebrow, { autoAlpha: 0, y: 14 });
    if (sub) gsap.set(sub, { autoAlpha: 0, y: 18 });

    var tl = gsap.timeline({ paused: true, delay: 0.1 });
    tl.to(chars, { yPercent: 0, rotate: 0, duration: 1.7, ease: EASE, stagger: 0.065 }, 0);
    if (eyebrow) tl.to(eyebrow, { autoAlpha: 1, y: 0, duration: 1.2, ease: 'power3.out' }, 0.15);
    if (sub) tl.to(sub, { autoAlpha: 1, y: 0, duration: 1.4, ease: 'power3.out' }, 0.75);
    document.addEventListener('q:enter', function () { tl.play(); }, { once: true });
  })();

  /* ---- hero: exits with depth — the scene lags, the words lift away ---- */
  gsap.timeline({
    scrollTrigger: { trigger: '.qhero', start: 'top top', end: 'bottom top', scrub: 0.4 }
  })
    .to('.qhero__scene', { yPercent: 14, scale: 1.06, ease: 'none' }, 0)
    .to('.qhero__inner', { y: -70, autoAlpha: 0, ease: 'none' }, 0);

  /* ---- marble parallax, rewired onto the scrubbed scroll driver ---- */
  document.querySelectorAll('.q-parallax').forEach(function (section) {
    var bg = section.querySelector('.q-marble__bg');
    if (!bg) return;
    var sp = parseFloat(section.getAttribute('data-speed')) || 42;
    gsap.fromTo(bg, { yPercent: -sp / 2 }, {
      yPercent: sp / 2,
      ease: 'none',
      scrollTrigger: { trigger: section, start: 'top bottom', end: 'bottom top', scrub: true }
    });
  });

  /* ---- headings rise through masks as their sections arrive ---- */
  function maskedTitle(sel, opts) {
    var el = document.querySelector(sel);
    if (!el) return;
    stripReveal(el);
    var lines = el.querySelectorAll('.ln');
    var targets;
    if (lines.length) {
      targets = [];
      lines.forEach(function (ln) { targets.push(mask(ln)); });
    } else {
      targets = [mask(el)];
    }
    /* 130% clears the mask's descender padding — no glyph tips peek out */
    gsap.set(targets, { yPercent: 130 });
    gsap.to(targets, {
      yPercent: 0,
      duration: 1.6,
      ease: EASE,
      stagger: 0.14,
      scrollTrigger: { trigger: el, start: 'top 86%', once: true }
    });
    if (opts && opts.also) opts.also(el);
  }

  maskedTitle('.q-position__title');
  maskedTitle('.q-craft .q-split__title');
  maskedTitle('.q-collections__title');

  /* ---- kinetic interlude: the hero line drifts past between chapters ---- */
  (function kinetic() {
    var band = document.querySelector('.q-kinetic');
    var track = band && band.querySelector('.q-kinetic__track');
    if (!track) return;
    gsap.fromTo(track, { xPercent: 2 }, {
      xPercent: -26, ease: 'none',
      scrollTrigger: { trigger: band, start: 'top bottom', end: 'bottom top', scrub: true }
    });
  })();

  /* Origin headline wraps across lines — it clears like mist instead */
  (function originTitle() {
    var el = document.querySelector('.q-origin .q-split__title');
    if (!el) return;
    stripReveal(el);
    gsap.set(el, { autoAlpha: 0, y: 46, filter: 'blur(10px)' });
    gsap.to(el, {
      autoAlpha: 1, y: 0, filter: 'blur(0px)',
      duration: 1.7, ease: EASE,
      scrollTrigger: { trigger: el, start: 'top 86%', once: true }
    });
  })();

  /* ---- origin figure: the frame opens, the stone settles ---- */
  (function originFigure() {
    var fig = document.querySelector('.q-origin .q-figure');
    var bg = document.querySelector('.q-origin .q-figure__bg');
    if (!fig || !bg) return;
    gsap.set(fig, { clipPath: 'inset(8% 10% 8% 10%)', autoAlpha: 0 });
    gsap.set(bg, { scale: 1.18 });
    gsap.to(fig, {
      clipPath: 'inset(0% 0% 0% 0%)', autoAlpha: 1,
      duration: 1.8, ease: EASE,
      scrollTrigger: { trigger: fig, start: 'top 82%', once: true }
    });
    gsap.to(bg, {
      scale: 1.08, duration: 2.2, ease: EASE,
      scrollTrigger: { trigger: fig, start: 'top 82%', once: true }
    });
    /* then the stone drifts quietly inside its frame */
    gsap.fromTo(bg, { yPercent: -4 }, {
      yPercent: 4, ease: 'none',
      scrollTrigger: { trigger: fig, start: 'top bottom', end: 'bottom top', scrub: true }
    });
  })();

  /* ---- origin ghost bleed: drifts diagonally, bottom-left up to the right ---- */
  (function originBleed() {
    var bleed = document.querySelector('.q-origin__bleed');
    if (!bleed) return;
    gsap.fromTo(bleed,
      { xPercent: -9, yPercent: 11 },
      {
        xPercent: 9, yPercent: -11, ease: 'none',
        scrollTrigger: { trigger: '.q-origin', start: 'top bottom', end: 'bottom top', scrub: true }
      }
    );
  })();

  /* ---- lapidary reel arrives like a plate ---- */
  (function reelEnter() {
    var vp = document.querySelector('.q-reel__viewport');
    if (!vp) return;
    gsap.set(vp, { autoAlpha: 0, y: 56 });
    gsap.to(vp, {
      autoAlpha: 1, y: 0, duration: 1.5, ease: EASE,
      scrollTrigger: { trigger: vp, start: 'top 84%', once: true }
    });
  })();

  /* ---- collection plates: staggered arrival, then a layered drift ---- */
  (function plates() {
    var plates = gsap.utils.toArray('.q-plate');
    if (!plates.length) return;
    plates.forEach(stripReveal);
    gsap.set(plates, { autoAlpha: 0, y: 72 });
    gsap.to(plates, {
      autoAlpha: 1, y: 0,
      duration: 1.5, ease: EASE, stagger: 0.13,
      scrollTrigger: { trigger: '.q-plates', start: 'top 84%', once: true }
    });
    /* the middle plate floats a beat slower — depth without noise.
       The drift lives on the inner slot so it never fights the arrival. */
    plates.forEach(function (p, i) {
      var slot = p.querySelector('image-slot');
      if (!slot) return;
      gsap.set(slot, { scale: 1.07 });
      gsap.fromTo(slot, { yPercent: i === 1 ? -3.2 : -1.4 }, {
        yPercent: i === 1 ? 3.2 : 1.4, ease: 'none',
        scrollTrigger: { trigger: '.q-plates', start: 'top bottom', end: 'bottom top', scrub: true }
      });
    });
  })();

  /* ---- boutique: a pinned chapter — the framed interior opens to
     full bleed as you scroll, then the words arrive inside it ---- */
  (function boutiqueCinema() {
    var section = document.querySelector('.q-boutique');
    var media = section && section.querySelector('.q-boutique__media');
    if (!section || !media) return;
    var grade = section.querySelector('.q-boutique__grade');
    var eyebrow = section.querySelector('.q-boutique__eyebrow');
    var title = section.querySelector('.q-boutique__title');
    var body = section.querySelector('.q-boutique__body');

    [eyebrow, title, body].forEach(function (el) { if (el) stripReveal(el); });
    var inner = title ? mask(title) : null;
    /* hidden and held well below the mask until its beat arrives — the
       title's top edge must never peek during the zoom */
    if (inner) gsap.set(inner, { yPercent: 135, autoAlpha: 0 });
    gsap.set([eyebrow, body].filter(Boolean), { autoAlpha: 0, y: 26 });

    var tl = gsap.timeline({
      scrollTrigger: { trigger: section, start: 'top top', end: '+=130%', scrub: 0.5, pin: true }
    });
    tl.fromTo(media, { scale: 0.62, yPercent: 5 }, { scale: 1, yPercent: 0, ease: 'none', duration: 0.6 }, 0);
    if (grade) tl.fromTo(grade, { opacity: 0 }, { opacity: 1, ease: 'none', duration: 0.22 }, 0.42);
    if (inner) tl.set(inner, { autoAlpha: 1 }, 0.57);
    if (inner) tl.to(inner, { yPercent: 0, duration: 0.22, ease: 'power2.out' }, 0.58);
    if (eyebrow) tl.to(eyebrow, { autoAlpha: 1, y: 0, duration: 0.14 }, 0.62);
    if (body) tl.to(body, { autoAlpha: 1, y: 0, duration: 0.2 }, 0.68);
  })();

  /* ---- legacy close: pinned over the waterfall while the three vows
     rise one by one, exactly at the reader's pace ---- */
  (function legacyCinema() {
    var section = document.querySelector('.q-legacy');
    if (!section) return;
    var eyebrow = section.querySelector('.q-legacy__eyebrow');
    var logo = section.querySelector('.q-legacy__logo');
    var lines = Array.prototype.slice.call(section.querySelectorAll('.reveal-line'));
    if (!lines.length) return;

    var inners = lines.map(function (l) {
      l.classList.remove('reveal-line', 'in', 'shown');
      l.classList.add('awl');
      var s = l.firstElementChild;
      if (s) s.classList.add('awl__in');
      return s;
    }).filter(Boolean);
    [eyebrow, logo].forEach(function (el) { if (el) stripReveal(el); });

    gsap.set([eyebrow, logo].filter(Boolean), { autoAlpha: 0, y: 22 });
    gsap.set(inners, { yPercent: 130 });

    var tl = gsap.timeline({
      scrollTrigger: { trigger: section, start: 'top top', end: '+=120%', scrub: 0.5, pin: true }
    });
    tl.to({}, { duration: 0.06 });
    if (eyebrow) tl.to(eyebrow, { autoAlpha: 1, y: 0, duration: 0.12 }, 0.06);
    if (logo) tl.to(logo, { autoAlpha: 1, y: 0, duration: 0.14 }, 0.1);
    inners.forEach(function (s, i) {
      tl.to(s, { yPercent: 0, duration: 0.16, ease: 'power2.out' }, 0.28 + i * 0.2);
    });
    tl.to({}, { duration: 0.16 });
  })();

  /* Layout settles late (fonts, image-slot hydration) — remeasure. */
  window.addEventListener('load', function () { ScrollTrigger.refresh(); });
  setTimeout(function () { ScrollTrigger.refresh(); }, 1400);
})();

