/* Mr. Robot — PWA registration + user-controlled update flow.
 * Registers sw.js, shows a floating pill when a new version is waiting,
 * and only reloads after the user clicks it (reports are never interrupted).
 */
(function () {
  if (!('serviceWorker' in navigator)) return;
  var proto = location.protocol;
  if (proto !== 'https:' && !/^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname)) return;

  var messages = {
    pl: ['Dostępna aktualizacja', 'Gdy zakończysz pracę.', 'Aktualizuj', 'Zamknij', 'Aktualizowanie…', 'Oczekiwanie na nową wersję.', 'Spróbuj ponownie', 'Aktualizacja jeszcze się nie zakończyła.'],
    ru: ['Доступно обновление', 'Когда закончишь работу.', 'Обновить', 'Закрыть', 'Обновление…', 'Ожидание новой версии.', 'Повторить', 'Обновление ещё не завершено.'],
    en: ['Update available', 'When you finish your work.', 'Update', 'Close', 'Updating…', 'Waiting for the new version.', 'Retry', 'The update has not finished yet.'],
    uk: ['Доступне оновлення', 'Коли завершиш роботу.', 'Оновити', 'Закрити', 'Оновлення…', 'Очікування нової версії.', 'Повторити', 'Оновлення ще не завершено.']
  };
  var updateState = 'ready';
  var updateTimer = null;

  // ---- compact update card ----
  var pill = document.createElement('div');
  pill.id = 'mr-update-pill';
  pill.style.display = 'none';
  var icon = document.createElement('span');
  icon.className = 'mr-update-icon';
  icon.setAttribute('aria-hidden', 'true');
  icon.innerHTML = '<svg viewBox="0 0 24 24"><path d="M12 4v11m0 0-4-4m4 4 4-4M5 17v2a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-2"/></svg>' +
    '<svg class="mr-update-detail mr-update-spark" viewBox="0 0 12 12"><path d="M6 1v10M1 6h10M3 3l6 6M9 3 3 9"/></svg>' +
    '<svg class="mr-update-detail mr-update-snow" viewBox="0 0 12 12"><path d="M6 1v10M1.7 3.5l8.6 5M1.7 8.5l8.6-5M4.6 2l1.4 1.4L7.4 2M4.6 10 6 8.6 7.4 10"/></svg>';
  var copy = document.createElement('span');
  copy.className = 'mr-update-copy';
  copy.setAttribute('role', 'status');
  copy.setAttribute('aria-live', 'polite');
  copy.setAttribute('aria-atomic', 'true');
  var label = document.createElement('span');
  label.className = 'mr-update-label';
  var caption = document.createElement('span');
  caption.className = 'mr-update-caption';
  var btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'mr-update-btn';
  var close = document.createElement('button');
  close.type = 'button';
  close.className = 'mr-update-close';
  close.textContent = '×';
  copy.appendChild(label);
  copy.appendChild(caption);
  pill.appendChild(icon);
  pill.appendChild(copy);
  pill.appendChild(btn);
  pill.appendChild(close);
  var progress = document.createElement('span');
  progress.className = 'mr-update-progress';
  progress.setAttribute('aria-hidden', 'true');
  pill.appendChild(progress);
  document.body.appendChild(pill);

  function refreshTexts() {
    var lang = (window.MRI18N && window.MRI18N.language) || 'pl';
    var m = messages[lang] || messages.pl;
    var busy = updateState === 'updating';
    label.textContent = busy ? m[4] : m[0];
    caption.textContent = busy ? m[5] : updateState === 'retry' ? m[7] : m[1];
    btn.textContent = updateState === 'retry' ? m[6] : m[2];
    btn.title = btn.textContent;
    btn.disabled = busy;
    close.disabled = busy;
    close.setAttribute('aria-label', m[3]);
    pill.setAttribute('data-updating', String(busy));
  }
  function setUpdateState(state) {
    updateState = state;
    refreshTexts();
  }
  refreshTexts();
  if (window.MRI18N && window.MRI18N.subscribe) {
    window.MRI18N.subscribe(refreshTexts);
  }

  var dismissed = false;
  close.addEventListener('click', function () {
    dismissed = true;
    pill.style.display = 'none';
  });

  var reg = null;
  var reloading = false;
  var userRequestedUpdate = false; // only reload the page if THIS page asked for it

  function showPill() {
    if (dismissed) return;
    refreshTexts();
    pill.style.display = 'flex';
  }

  btn.addEventListener('click', function () {
    if (updateState === 'updating') return;
    if (reg && reg.waiting) {
      userRequestedUpdate = true;
      setUpdateState('updating');
      try {
        reg.waiting.postMessage({ type: 'SKIP_WAITING' });
        // The worker is already downloaded. This is activation, not a byte
        // progress meter. If activation takes too long, allow a manual retry.
        updateTimer = setTimeout(function () {
          setUpdateState('retry');
        }, 15000);
      } catch (e) {
        setUpdateState('retry');
      }
    } else {
      location.reload();
    }
  });

  // Reload only when this page requested the update (user clicked).
  // First install / claim, or an update accepted in another tab, must not reload.
  navigator.serviceWorker.addEventListener('controllerchange', function () {
    if (reloading || !userRequestedUpdate) return;
    reloading = true;
    clearTimeout(updateTimer);
    location.reload();
  });

  function watchWaiting() {
    if (reg && reg.waiting && navigator.serviceWorker.controller) showPill();
  }

  // Keep the current report untouched. Only check for updates while online.
  var CHECK_INTERVAL_MS = 15 * 60 * 1000;
  var RETURN_CHECK_MIN_MS = 5 * 60 * 1000;
  var lastCheckAt = 0;
  var checking = false;
  function checkForUpdate(minAgeMs) {
    if (!reg || checking || !navigator.onLine) return;
    var now = Date.now();
    if (now - lastCheckAt < minAgeMs) return;
    lastCheckAt = now;
    checking = true;
    reg.update().then(watchWaiting).catch(function () {}).then(function () {
      checking = false;
    });
  }

  navigator.serviceWorker.register('./sw.js').then(function (r) {
    reg = r;
    watchWaiting();
    reg.addEventListener('updatefound', function () {
      var w = reg.installing;
      if (!w) return;
      w.addEventListener('statechange', function () {
        if (w.state === 'installed' && navigator.serviceWorker.controller) showPill();
      });
    });
    // Check immediately after registration, then every 15 minutes.
    checkForUpdate(0);
    setInterval(function () { checkForUpdate(CHECK_INTERVAL_MS); }, CHECK_INTERVAL_MS);
    // Returning to an existing PWA window is a good time to look for a release.
    document.addEventListener('visibilitychange', function () {
      if (!document.hidden) checkForUpdate(RETURN_CHECK_MIN_MS);
    });
    window.addEventListener('focus', function () { checkForUpdate(RETURN_CHECK_MIN_MS); });
    window.addEventListener('online', function () { checkForUpdate(RETURN_CHECK_MIN_MS); });
  }).catch(function () { /* PWA is optional: app still works online */ });
})();
