/* ==========================================================================
   TAYRONA VENTURES — platform page motion
   Shared by every Ventures platform page. Adds: the gold scroll-progress
   spine, the single light-sweep on each section divider as it enters view,
   and the restrained magnetic drift on gem-lit figures. The shared
   homepage.js handles nav condense + reveal-on-scroll.
   ========================================================================== */
(function () {
  'use strict';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---- Gold scroll spine ---- */
  var fill = document.querySelector('.spine__fill');
  var ticking = false;
  function spine() {
    var max = document.documentElement.scrollHeight - window.innerHeight;
    var p = max > 0 ? window.scrollY / max : 0;
    if (fill) fill.style.height = (p * 100).toFixed(2) + '%';
    ticking = false;
  }
  window.addEventListener('scroll', function () {
    if (!ticking) { window.requestAnimationFrame(spine); ticking = true; }
  }, { passive: true });
  window.addEventListener('resize', spine, { passive: true });
  spine();

  /* ---- Section divider light-sweep (once, on enter) ---- */
  var dividers = Array.prototype.slice.call(document.querySelectorAll('.v-divider'));
  if (reduce) {
    /* leave them as quiet hairlines */
  } else if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) {
          e.target.classList.add('swept');
          io.unobserve(e.target);
        }
      });
    }, { threshold: 0.6 });
    dividers.forEach(function (d) { io.observe(d); });
  } else {
    dividers.forEach(function (d) { d.classList.add('swept'); });
  }

  /* ---- Magnetic drift on gem-lit figures ---- */
  if (!reduce && window.matchMedia('(pointer: fine)').matches) {
    var figs = document.querySelectorAll('.v-figure[data-magnetic]');
    Array.prototype.forEach.call(figs, function (fig) {
      var raf = null, tx = 0, ty = 0, cx = 0, cy = 0, cs = 1, hovering = false;
      function render() {
        var ts = hovering ? 1.02 : 1;
        cx += (tx - cx) * 0.12;
        cy += (ty - cy) * 0.12;
        cs += (ts - cs) * 0.12;
        if (!hovering && Math.abs(cx) < 0.15 && Math.abs(cy) < 0.15 && Math.abs(cs - 1) < 0.001) {
          fig.style.transform = '';
          raf = null;
          return;
        }
        fig.style.transform = 'translate(' + cx.toFixed(2) + 'px,' + cy.toFixed(2) + 'px) scale(' + cs.toFixed(4) + ')';
        raf = requestAnimationFrame(render);
      }
      function kick() { if (raf == null) raf = requestAnimationFrame(render); }
      fig.addEventListener('mousemove', function (e) {
        hovering = true;
        var r = fig.getBoundingClientRect();
        var dx = (e.clientX - (r.left + r.width / 2)) / (r.width / 2);
        var dy = (e.clientY - (r.top + r.height / 2)) / (r.height / 2);
        tx = Math.max(-1, Math.min(1, dx)) * 8;
        ty = Math.max(-1, Math.min(1, dy)) * 8;
        kick();
      });
      fig.addEventListener('mouseleave', function () {
        hovering = false; tx = 0; ty = 0; kick();
      });
    });
  }
})();
