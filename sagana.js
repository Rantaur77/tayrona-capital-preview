/* Sagana hero video controls: play/pause + mute.
   Starts muted autoplay (browser policy). Buttons hide if no video source. */
(function () {
  var video = document.querySelector('.qhero__video');
  var ctrl = document.querySelector('.qhero__media-ctrl');
  var playBtn = document.querySelector('[data-video-play]');
  var muteBtn = document.querySelector('[data-video-mute]');
  if (!video || !ctrl || !playBtn || !muteBtn) return;

  function hideControls() { ctrl.setAttribute('hidden', ''); video.style.display = 'none'; }
  function fail() { hideControls(); }

  // Keep the error listener for runtime failures after the source is set.
  video.addEventListener('error', fail);

  var url = video.getAttribute('data-src') || '';
  if (!url) { fail(); return; }

  // Probe the asset before attaching a src, so a missing clip produces
  // zero console error (no parse-time 404). Auto-activates once present.
  fetch(url, { method: 'HEAD' }).then(function (r) {
    if (!r.ok) { fail(); return; }
    activate(url);
  }).catch(fail);

  function activate(src) {
    video.src = src;
    video.addEventListener('loadeddata', function () { video.classList.add('is-ready'); });
    video.addEventListener('canplay', function () { video.classList.add('is-ready'); });

    // Respect reduced-motion: don't autoplay.
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) {
      playBtn.setAttribute('aria-pressed', 'false');
      playBtn.setAttribute('aria-label', 'Play video');
    } else {
      video.play();
    }
  }

  playBtn.addEventListener('click', function () {
    if (video.paused) {
      video.play();
      playBtn.setAttribute('aria-pressed', 'true');
      playBtn.setAttribute('aria-label', 'Pause video');
    } else {
      video.pause();
      playBtn.setAttribute('aria-pressed', 'false');
      playBtn.setAttribute('aria-label', 'Play video');
    }
  });

  muteBtn.addEventListener('click', function () {
    video.muted = !video.muted;
    muteBtn.setAttribute('aria-pressed', video.muted ? 'false' : 'true');
    muteBtn.setAttribute('aria-label', video.muted ? 'Unmute video' : 'Mute video');
    // First unmute may need an explicit play to satisfy autoplay policy.
    if (!video.muted && video.paused) { video.play(); }
  });
})();
