/* ==========================================================================
   AMERIA RIVA, maison page motion
   Adds restrained depth: the hero scene drifts at a fraction of scroll
   speed, and figure interiors drift a few pixels slower than the page.
   The shared homepage.js handles nav condense and reveal-on-scroll;
   Qvinto.js handles the magnetic hover on the OUTER figure, so the
   parallax here targets only INNER elements and never conflicts.
   ========================================================================== */
(function () {
  'use strict';

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce) return;

  var scene = document.querySelector('.qhero--image .qhero__scene');
  var hero = document.querySelector('.qhero--image');
  var els = Array.prototype.slice.call(document.querySelectorAll('[data-parallax]'));
  var ghost = document.querySelector('.q-ghost');
  var ghostHome = ghost ? ghost.parentElement : null;
  if (!scene && !els.length && !ghost) return;

  var ticking = false;

  function update() {
    ticking = false;
    var vh = window.innerHeight || document.documentElement.clientHeight;

    if (scene && hero) {
      var cap = hero.offsetHeight * 0.105;
      var y = Math.min((window.scrollY || 0) * 0.14, cap);
      scene.style.transform = 'translate3d(0,' + y.toFixed(1) + 'px,0)';
    }

    if (ghost && ghostHome) {
      var gr = ghostHome.getBoundingClientRect();
      if (gr.bottom > -120 && gr.top < vh + 120) {
        var gp = Math.max(0, Math.min(1, (vh - gr.top) / (vh + gr.height)));
        ghost.style.transform = 'translate3d(0,' + ((gp - 0.5) * -14).toFixed(2) + '%,0)';
      }
    }

    for (var i = 0; i < els.length; i++) {
      var el = els[i];
      var r = el.getBoundingClientRect();
      if (r.bottom < -120 || r.top > vh + 120) continue;
      var mid = (r.top + r.height / 2) - vh / 2;
      var t = Math.max(-1, Math.min(1, mid / (vh / 2 + r.height / 2)));
      var amp = parseFloat(el.getAttribute('data-parallax')) || 16;
      el.style.transform =
        'translate3d(0,' + (-t * amp).toFixed(1) + 'px,0) scale(1.06)';
    }
  }

  function onScroll() {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(update);
    }
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll, { passive: true });
  window.addEventListener('load', update);
  update();
})();
