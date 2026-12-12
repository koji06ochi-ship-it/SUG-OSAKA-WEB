(function () {
  'use strict';

  var STORAGE_KEY = 'sug_opening_seen_v1';

  function initOpeningCm() {
    var overlay = document.getElementById('sug-opening-cm');
    if (!overlay) return;

    var video = overlay.querySelector('[data-opening-video]');
    var playBtn = overlay.querySelector('[data-opening-play]');
    var soundBtn = overlay.querySelector('[data-opening-sound]');
    var skipBtn = overlay.querySelector('[data-opening-skip]');
    var enterBtn = overlay.querySelector('[data-opening-enter]');
    var enterHint = overlay.querySelector('[data-opening-hint]');
    var endframe = overlay.querySelector('[data-opening-endframe]');
    var progressBar = overlay.querySelector('[data-opening-progress]');
    var fallback = overlay.querySelector('[data-opening-fallback]');
    var fallbackBtn = overlay.querySelector('[data-opening-fallback-btn]');
    var fallbackSkip = overlay.querySelector('[data-opening-fallback-skip]');
    var replayTriggers = document.querySelectorAll('[data-opening-replay]');

    if (!video) return;

    var isOpen = false;
    var loadTimer = null;

    function clearLoadTimer() {
      if (loadTimer) {
        window.clearTimeout(loadTimer);
        loadTimer = null;
      }
    }

    function syncPlayUi() {
      if (!playBtn) return;
      var paused = video.paused;
      playBtn.setAttribute('aria-pressed', String(!paused));
      playBtn.textContent = paused ? '▶ 再生' : '⏸ 停止';
    }

    function syncSoundUi() {
      if (!soundBtn) return;
      var isUnmuted = !video.muted;
      soundBtn.setAttribute('aria-pressed', String(isUnmuted));
      soundBtn.textContent = isUnmuted ? '🔊 音声ON' : '🔇 音声OFF';
    }

    function setEnterReady(ready) {
      if (enterBtn) {
        enterBtn.classList.toggle('is-ready', ready);
        enterBtn.tabIndex = ready ? 0 : -1;
      }
      if (enterHint) enterHint.classList.toggle('is-ready', ready);
      if (endframe) endframe.classList.toggle('is-visible', ready);
      var controls = overlay.querySelector('.sug-opening-controls');
      if (controls) controls.hidden = !!ready;
    }

    function markSeen() {
      try {
        window.localStorage.setItem(STORAGE_KEY, '1');
      } catch (e) {}
    }

    function hasSeen() {
      try {
        return window.localStorage.getItem(STORAGE_KEY) === '1';
      } catch (e) {
        return false;
      }
    }

    function shouldForcePlay() {
      try {
        var params = new URLSearchParams(window.location.search);
        return params.get('cm') === '1' || window.location.hash === '#cm';
      } catch (e) {
        return false;
      }
    }

    function pauseBackground() {
      var canvas = document.getElementById('heroCanvas');
      if (canvas) canvas.style.visibility = 'hidden';
      document.body.classList.add('sug-cm-active');
      ['app-shell', 'bottom-dock', 'site-header'].forEach(function (cls) {
        var el = document.querySelector('.' + cls);
        if (el) el.inert = true;
      });
    }
    function resumeBackground() {
      var canvas = document.getElementById('heroCanvas');
      if (canvas) canvas.style.visibility = '';
      document.body.classList.remove('sug-cm-active');
      ['app-shell', 'bottom-dock', 'site-header'].forEach(function (cls) {
        var el = document.querySelector('.' + cls);
        if (el) el.inert = false;
      });
    }

    function openOpening(force) {
      if (isOpen) return;
      isOpen = true;
      overlay.hidden = false;
      pauseBackground();
      document.body.classList.add('sug-opening-lock');
      setEnterReady(false);
      if (progressBar) progressBar.style.width = '0%';
      if (fallback) fallback.classList.remove('is-visible');
      video.currentTime = 0;
      video.muted = true;
      syncSoundUi();
      var p = video.play();
      if (p && typeof p.then === 'function') {
        p.then(syncPlayUi).catch(function () {
          if (fallback) fallback.classList.add('is-visible');
        });
      } else {
        syncPlayUi();
      }
      loadTimer = window.setTimeout(function () {
        if (video.readyState < 2 && isOpen) {
          if (fallback) fallback.classList.add('is-visible');
        }
      }, 8000);
    }

    function closeOpening(reason) {
      if (!isOpen) return;
      isOpen = false;
      clearLoadTimer();
      markSeen();
      video.pause();
      overlay.classList.add('is-leaving');
      document.body.classList.add('sug-cm-exit');

      if (typeof window.gtag === 'function') {
        window.gtag('event', 'opening_cm_exit', { exit_reason: reason || 'enter' });
      }

      window.setTimeout(function () {
        overlay.hidden = true;
        document.body.classList.remove('sug-opening-lock');
        resumeBackground();
        overlay.classList.remove('is-leaving');
      }, 200);
      window.setTimeout(function () {
        document.body.classList.remove('sug-cm-exit');
      }, 440);
    }

    if (playBtn) {
      playBtn.addEventListener('click', function () {
        if (video.paused) {
          var p = video.play();
          if (p && typeof p.then === 'function') p.then(syncPlayUi).catch(syncPlayUi);
        } else {
          video.pause();
          syncPlayUi();
        }
      });
    }

    if (soundBtn) {
      soundBtn.addEventListener('click', function () {
        video.muted = !video.muted;
        syncSoundUi();
        if (!video.muted && video.paused) {
          var p = video.play();
          if (p && typeof p.then === 'function') p.then(syncPlayUi).catch(syncPlayUi);
        }
      });
    }

    if (skipBtn) {
      skipBtn.addEventListener('click', function () {
        closeOpening('skip');
      });
    }

    if (enterBtn) {
      enterBtn.addEventListener('click', function () {
        closeOpening('taiken_cta');
      });
    }

    if (fallbackBtn) {
      fallbackBtn.addEventListener('click', function () {
        if (fallback) fallback.classList.remove('is-visible');
        video.muted = false;
        syncSoundUi();
        var p = video.play();
        if (p && typeof p.then === 'function') {
          p.then(syncPlayUi).catch(function () {
            closeOpening('play_error');
          });
        }
      });
    }

    if (fallbackSkip) {
      fallbackSkip.addEventListener('click', function () {
        closeOpening('fallback_skip');
      });
    }

    video.addEventListener('loadeddata', clearLoadTimer);
    video.addEventListener('playing', function () {
      clearLoadTimer();
      syncPlayUi();
    });
    video.addEventListener('pause', syncPlayUi);

    video.addEventListener('error', function () {
      clearLoadTimer();
      if (isOpen) {
        if (fallback) fallback.classList.add('is-visible');
      }
    });

    video.addEventListener('timeupdate', function () {
      if (!video.duration || !isFinite(video.duration)) return;
      var pct = Math.min(100, Math.max(0, (video.currentTime / video.duration) * 100));
      if (progressBar) progressBar.style.width = pct.toFixed(1) + '%';
    });

    video.addEventListener('ended', function () {
      if (progressBar) progressBar.style.width = '100%';
      setEnterReady(true);
      syncPlayUi();
    });

    document.addEventListener('keydown', function (e) {
      if (isOpen && e.key === 'Escape') {
        closeOpening('escape');
      }
    });

    replayTriggers.forEach(function (btn) {
      btn.addEventListener('click', function () {
        openOpening(true);
      });
    });

    // Always show CM on page load / reload. Do not skip based on sug_opening_seen_v1.
    openOpening(false);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initOpeningCm);
  } else {
    initOpeningCm();
  }
})();
