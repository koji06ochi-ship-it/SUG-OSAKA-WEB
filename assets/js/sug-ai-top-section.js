(function () {
  'use strict';

  function initSugCmPlayer(container) {
    var video = container.querySelector('video[data-src]');
    var trigger = container.querySelector('[data-sug-cm-trigger]');
    if (!video || !trigger) return;

    var loaded = false;

    function loadVideoSource() {
      if (loaded) return;
      var src = video.getAttribute('data-src');
      if (!src) return;
      video.src = src;
      video.preload = 'metadata';
      video.load();
      loaded = true;
    }

    if ('IntersectionObserver' in window) {
      var observer = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            observer.disconnect();
          }
        });
      }, { rootMargin: '200px 0px' });
      observer.observe(container);
    }

    function startPlayback() {
      loadVideoSource();
      trigger.classList.add('is-hidden');
      var playPromise = video.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(function () {});
      }
    }

    trigger.addEventListener('click', startPlayback);
    trigger.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        startPlayback();
      }
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    var containers = document.querySelectorAll('[data-sug-cm-container]');
    containers.forEach(initSugCmPlayer);
  });
})();
