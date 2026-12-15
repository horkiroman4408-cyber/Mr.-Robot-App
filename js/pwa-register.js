/* Mr. Robot — PWA registration + user-controlled update flow.
 * Registers sw.js, shows a floating pill when a new version is waiting,
 * and only reloads after the user clicks it (reports are never interrupted).
 */
(function () {
  if (!('serviceWorker' in navigator)) return;
  var proto = location.protocol;
  if (proto !== 'https:' && !/^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname)) return;

  var PILL_TEXT_KEY = 'Dostępna aktualizacja';
  var PILL_BTN_KEY = 'Zaktualizuj teraz';

  function tr(key) {
    try { return window.MRI18N ? window.MRI18N.t(key) : key; } catch (e) { return key; }
  }

  // ---- compact update card ----
  var pill = document.createElement('div');
  pill.id = 'mr-update-pill';
  pill.setAttribute('role', 'status');
  pill.setAttribute('aria-live', 'polite');
  pill.style.display = 'none';
  var icon = document.createElement('span');
  icon.className = 'mr-update-icon';
  icon.setAttribute('aria-hidden', 'true');
  icon.innerHTML = '<svg viewBox="0 0 24 24"><path d="M12 3v12m0 0-4-4m4 4 4-4M4 17v3h16v-3"/></svg>';
  var copy = document.createElement('span');
  copy.className = 'mr-update-copy';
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
  document.body.appendChild(pill);

  function refreshTexts() {
    label.textContent = tr(PILL_TEXT_KEY);
    btn.textContent = tr(PILL_BTN_KEY);
    btn.title = tr(PILL_BTN_KEY);
    var lang = (window.MRI18N && window.MRI18N.language) || 'pl';
    var captions = {pl:'Możesz odświeżyć, gdy zakończysz pracę.',ru:'Обнови, когда закончишь работу.',en:'Update when you finish your work.',uk:'Онови після завершення роботи.'};
    var dismissLabels = {pl:'Zamknij',ru:'Закрыть',en:'Close',uk:'Закрити'};
    caption.textContent = captions[lang] || captions.pl;
    close.setAttribute('aria-label', dismissLabels[lang] || dismissLabels.pl);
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
    if (reg && reg.waiting) {
      userRequestedUpdate = true;
      reg.waiting.postMessage({ type: 'SKIP_WAITING' });
    } else {
      location.reload();
    }
  });

  // Reload only when this page requested the update (user clicked).
  // First install / claim, or an update accepted in another tab, must not reload.
  navigator.serviceWorker.addEventListener('controllerchange', function () {
    if (reloading || !userRequestedUpdate) return;
    reloading = true;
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
