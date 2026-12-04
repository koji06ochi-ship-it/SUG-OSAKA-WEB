(function () {
  'use strict';

  function initCmPlayer() {
    var containers = document.querySelectorAll('[data-sug-cm-container]');
    containers.forEach(function (container) {
      var video = container.querySelector('video[data-src]');
      var trigger = container.querySelector('[data-sug-cm-trigger]');
      if (!video || !trigger) return;

      var loaded = false;

      function loadAndPlay() {
        if (!loaded) {
          var src = video.getAttribute('data-src');
          if (src) {
            video.src = src;
            video.preload = 'metadata';
            video.load();
            loaded = true;
          }
        }
        trigger.classList.add('is-hidden');
        var promise = video.play();
        if (promise && typeof promise.catch === 'function') {
          promise.catch(function () {});
        }
      }

      trigger.addEventListener('click', loadAndPlay);
      trigger.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          loadAndPlay();
        }
      });
    });
  }

  function initCollabForm() {
    var form = document.getElementById('sug-collab-form');
    var statusEl = document.getElementById('sug-collab-status');
    var submitBtn = document.getElementById('sug-collab-submit');
    if (!form || !statusEl || !submitBtn) return;

    form.addEventListener('submit', function (e) {
      e.preventDefault();

      var checkedNodes = form.querySelectorAll('input[name="collab_topics[]"]:checked');
      if (checkedNodes.length === 0) {
        statusEl.className = 'form-status form-status--error';
        statusEl.textContent = 'ご相談テーマを1つ以上選択してください。';
        return;
      }

      var topics = Array.prototype.map.call(checkedNodes, function (el) {
        return el.value;
      }).join(' / ');

      var org = (form.querySelector('#org-name').value || '').trim();
      var personName = (form.querySelector('#contact-name').value || '').trim();
      var email = (form.querySelector('#contact-email').value || '').trim();
      var tel = (form.querySelector('#contact-tel').value || '').trim();
      var rawMsg = (form.querySelector('#contact-message').value || '').trim();

      // 既存GASフォームのフィールド仕様（name, email, tel, category, message）に完全準拠して送信
      var payload = new URLSearchParams();
      payload.append('name', org ? (org + ' ' + personName) : personName);
      payload.append('email', email);
      payload.append('tel', tel);
      payload.append('category', 'S.u.G AI PLATFORM 協業相談（' + topics + '）');
      payload.append('message', '【企業・団体名】' + org + '\n【ご相談テーマ】' + topics + '\n【送信元ページ】/ai-platform/\n\n' + rawMsg);

      submitBtn.disabled = true;
      submitBtn.textContent = '送信中…';
      statusEl.className = 'form-status';
      statusEl.textContent = '既存の正式お問い合わせ窓口へ送信しています…';

      fetch(form.action, {
        method: 'POST',
        mode: 'no-cors',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8'
        },
        body: payload.toString()
      }).then(function () {
        statusEl.className = 'form-status form-status--success';
        statusEl.textContent = 'お問い合わせを送信しました。内容を確認のうえ、担当者よりご連絡いたします。';
        form.reset();
      }).catch(function () {
        statusEl.className = 'form-status form-status--error';
        statusEl.textContent = '通信エラーが発生しました。お手数ですが時間をおいて再度お試しいただくか、公式LINEよりご連絡ください。';
      }).finally(function () {
        submitBtn.disabled = false;
        submitBtn.textContent = 'お問い合わせフォームから送信する';
      });
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    initCmPlayer();
    initCollabForm();
  });
})();
