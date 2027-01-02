/* Mr. Robot — PWA registration + user-controlled update flow.
 * Registers sw.js, shows a floating pill when a new version is waiting,
 * and only reloads after the user clicks it (reports are never interrupted).
 */
(function () {
  if (!('serviceWorker' in navigator)) return;
  var proto = location.protocol;
  if (proto !== 'https:' && !/^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname)) return;

  var messages = {
    pl: ['Dostępna aktualizacja', 'Gdy zakończysz pracę.', 'Aktualizuj', 'Zamknij', 'Aktualizowanie…', 'Oczekiwanie na nową wersję.', 'Spróbuj ponownie', 'Aktualizacja jeszcze się nie zakończyła.', 'Aktualizacja zainstalowana', 'Nowa wersja jest gotowa do pracy.'],
    ru: ['Доступно обновление', 'Когда закончишь работу.', 'Обновить', 'Закрыть', 'Обновление…', 'Ожидание новой версии.', 'Повторить', 'Обновление ещё не завершено.', 'Обновление установлено', 'Новая версия готова к работе.'],
    en: ['Update available', 'When you finish your work.', 'Update', 'Close', 'Updating…', 'Waiting for the new version.', 'Retry', 'The update has not finished yet.', 'Update installed', 'The new version is ready to use.'],
    uk: ['Доступне оновлення', 'Коли завершиш роботу.', 'Оновити', 'Закрити', 'Оновлення…', 'Очікування нової версії.', 'Повторити', 'Оновлення ще не завершено.', 'Оновлення встановлено', 'Нова версія готова до роботи.']
  };
  var updateState = 'ready';
  var updateTimer = null;
  var successTimer = null;
  var SUCCESS_KEY = 'mr-pwa-update-confirmed';
  var SUCCESS_TTL_MS = 120000;

  // ---- compact update card ----
  var pill = document.createElement('div');
  pill.id = 'mr-update-pill';
  pill.style.display = 'none';
  var icon = document.createElement('span');
  icon.className = 'mr-update-icon';
  icon.setAttribute('aria-hidden', 'true');
  var downloadIcon = '<svg viewBox="0 0 24 24"><path d="M12 4v11m0 0-4-4m4 4 4-4M5 17v2a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-2"/></svg>';
  var successIcon = '<svg viewBox="0 0 24 24"><path d="m5 12 4.5 4.5L19 7"/></svg>';
  icon.innerHTML = downloadIcon;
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
    var success = updateState === 'success';
    label.textContent = success ? m[8] : busy ? m[4] : m[0];
    caption.textContent = success ? m[9] : busy ? m[5] : updateState === 'retry' ? m[7] : m[1];
    btn.textContent = updateState === 'retry' ? m[6] : m[2];
    btn.title = btn.textContent;
    btn.disabled = busy || success;
    btn.hidden = success;
    icon.innerHTML = success ? successIcon : downloadIcon;
    close.disabled = busy;
    close.setAttribute('aria-label', m[3]);
    pill.setAttribute('data-updating', String(busy));
    pill.setAttribute('data-update-state', updateState);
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
    if (updateState === 'success') {
      finishSuccess();
      return;
    }
    dismissed = true;
    pill.style.display = 'none';
  });

  var reg = null;
  var reloading = false;
  var userRequestedUpdate = false; // only reload the page if THIS page asked for it
  var pageBuild = document.querySelector('meta[name="mr-app-build"]')?.content || '';
  var inspectedWorker = null;
  var waitingBuild = null;
  var queryGeneration = 0;
  function startupActive() { return !!window.MRStartupModalActive?.(); }
  function hidePill() { pill.style.display = 'none'; }
  function pendingWorker() { return reg && reg.waiting && navigator.serviceWorker.controller ? reg.waiting : null; }
  function inspectWorker(worker) {
    return new Promise(function (resolve) {
      if (!window.MessageChannel) { resolve(''); return; }
      var channel = new MessageChannel();
      var settled = false;
      function finish(build) {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        channel.port1.close();
        resolve(build || '');
      }
      var timer = setTimeout(function () { finish(''); }, 900);
      channel.port1.onmessage = function (event) {
        finish(event.data && event.data.type === 'VERSION' ? event.data.build : '');
      };
      try { worker.postMessage({type:'GET_VERSION'}, [channel.port2]); }
      catch (e) { finish(''); }
    });
  }
  window.addEventListener('mr-startup-modal-change', function () {
    if (startupActive()) { if (updateState !== 'updating') hidePill(); }
    else if (updateState !== 'success') watchWaiting();
  });

  function showPill() {
    if (dismissed || updateState === 'success' || startupActive() || !pendingWorker() || waitingBuild === null || (pageBuild && waitingBuild === pageBuild)) return;
    refreshTexts();
    pill.style.display = 'flex';
  }

  btn.addEventListener('click', function () {
    if (updateState === 'updating' || updateState === 'success') return;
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
        userRequestedUpdate = false;
        setUpdateState('retry');
      }
    } else {
      hidePill(); // The pending worker may have activated in another tab. Never reload just for a stale card.
    }
  });

  // Reload only when this page requested the update (user clicked).
  // First install / claim, or an update accepted in another tab, must not reload.
  navigator.serviceWorker.addEventListener('controllerchange', function () {
    if (reloading) return;
    if (!userRequestedUpdate) { inspectedWorker=null; waitingBuild=null; queryGeneration++; hidePill(); watchWaiting(); return; }
    reloading = true;
    clearTimeout(updateTimer);
    // Only a controller change following an explicit user request is a
    // confirmed activation. Carry the acknowledgement to the next page.
    try {
      sessionStorage.setItem(SUCCESS_KEY, String(Date.now()));
    } catch (e) {
      // Storage may be blocked. Show the confirmation briefly before reload.
      showSuccess(false);
      return;
    }
    location.reload();
  });

  function finishSuccess() {
    clearTimeout(successTimer);
    if (reloading) {
      location.reload();
      return;
    }
    pill.style.display = 'none';
    setUpdateState('ready');
    watchWaiting();
  }

  function showSuccess(afterReload) {
    if (afterReload && startupActive()) { hidePill(); setUpdateState('ready'); return; }
    setUpdateState('success');
    pill.style.display = 'flex';
    successTimer = setTimeout(finishSuccess, afterReload ? 5000 : 1600);
  }

  function consumeSuccess() {
    try {
      var value = sessionStorage.getItem(SUCCESS_KEY);
      if (value === null) return false;
      sessionStorage.removeItem(SUCCESS_KEY);
      var age = Date.now() - Number(value);
      return Number.isFinite(age) && age >= 0 && age < SUCCESS_TTL_MS &&
        !!navigator.serviceWorker.controller;
    } catch (e) { return false; }
  }

  if (consumeSuccess() && !startupActive()) {
    // Start the full display duration after the reloaded page has loaded.
    setUpdateState('success');
    if (document.readyState === 'complete') showSuccess(true);
    else window.addEventListener('load', function () { showSuccess(true); }, { once: true });
  }

  function watchWaiting() {
    if (updateState === 'success' || updateState === 'updating') return;
    var worker = pendingWorker();
    if (!worker) {
      inspectedWorker=null; waitingBuild=null; queryGeneration++;
      if (updateState === 'ready' || updateState === 'retry') hidePill();
      return;
    }
    if (worker === inspectedWorker) { if (waitingBuild !== null) showPill(); return; }
    inspectedWorker=worker; waitingBuild=null; hidePill();
    var generation=++queryGeneration;
    inspectWorker(worker).then(function(build){
      if (generation !== queryGeneration || pendingWorker() !== worker) return;
      waitingBuild=build;
      // The page already uses this exact build. Let the service worker activate normally
      // when old tabs close; do not interrupt a current report or announce it twice.
      if (pageBuild && build === pageBuild) { hidePill(); return; }
      showPill();
    });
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
        if (w.state === 'installed' && navigator.serviceWorker.controller) { watchWaiting(); setTimeout(watchWaiting,0); }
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
