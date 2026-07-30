(function () {
  'use strict';

  var Course = window.BlocklyCourse;
  if (!Course) return;
  var pathMatch = window.location.pathname.replace(/\\/g, '/').match(/\/games\/(en|vi)\/([^/]+\.html)$/i);
  if (!pathMatch) return;
  var language = pathMatch[1].toLowerCase() === 'vi' ? 'vi' : 'en';
  var currentFile = pathMatch[2];
  var toastTimer;
  var observer;

  function showToast(message) {
    var toast = document.querySelector('.bc-course-toast');
    if (!toast) {
      toast = document.createElement('div');
      toast.className = 'bc-course-toast';
      toast.setAttribute('role', 'status');
      toast.setAttribute('aria-live', 'polite');
      document.body.appendChild(toast);
    }
    toast.textContent = message;
    toast.classList.add('visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toast.classList.remove('visible'); }, 3500);
  }

  function renderProgress() {
    var bar = document.getElementById('bc-course-bar');
    if (!bar) return;
    var snapshot = Course.getSnapshot();
    bar.querySelector('.bc-course-progress-copy span').textContent = Course.t(language, 'overallProgress') + ' · ' + snapshot.completedLevels + '/' + snapshot.totalLevels;
    bar.querySelector('.bc-course-progress-copy strong').textContent = snapshot.percentage + '%';
    bar.querySelector('.bc-course-track span').style.width = snapshot.percentage + '%';
    bar.querySelector('.bc-course-track').setAttribute('aria-valuenow', snapshot.percentage);
  }

  function switchLanguage(nextLanguage) {
    if (nextLanguage === language) return;
    Course.setLanguage(nextLanguage);
    var query = window.location.search || '';
    window.location.href = '../' + nextLanguage + '/' + currentFile + query;
  }

  function mount() {
    if (!document.body || document.getElementById('bc-course-bar')) return;
    document.body.classList.add('bc-course-page');
    var bar = document.createElement('div');
    bar.id = 'bc-course-bar';
    bar.innerHTML = '<a class="bc-course-home" href="../../index.html"></a><div class="bc-course-progress"><div class="bc-course-progress-copy"><span></span><strong>0%</strong></div><div class="bc-course-track" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><span></span></div></div><div class="bc-course-actions"><button class="bc-save" type="button"></button><button class="bc-load" type="button"></button><div class="bc-course-language" role="group"><button type="button" data-lang="en">EN</button><button type="button" data-lang="vi">VI</button></div></div>';
    bar.querySelector('.bc-course-home').textContent = Course.t(language, 'home');
    bar.querySelector('.bc-course-home').setAttribute('aria-label', Course.t(language, 'home'));
    bar.querySelector('.bc-save').textContent = Course.t(language, 'save');
    bar.querySelector('.bc-load').textContent = Course.t(language, 'load');
    bar.querySelector('.bc-course-language').setAttribute('aria-label', Course.t(language, 'language'));
    bar.querySelectorAll('[data-lang]').forEach(function (button) {
      var active = button.getAttribute('data-lang') === language;
      button.setAttribute('aria-pressed', String(active));
      button.addEventListener('click', function () { switchLanguage(button.getAttribute('data-lang')); });
    });
    bar.querySelector('.bc-save').addEventListener('click', function () {
      Course.openSaveDialog(language, function (error, payload) {
        if (error) { showToast(Course.t(language, 'storageError')); return; }
        showToast(Course.t(language, 'saved', { name: payload.student.fullName }));
      });
    });
    bar.querySelector('.bc-load').addEventListener('click', function () {
      Course.openLoadDialog(language, function (error, result) {
        if (error) { showToast(Course.t(language, 'loadError')); return; }
        renderProgress();
        showToast(Course.t(language, 'loaded', { name: result.student.fullName, percent: result.progress.percentage }));
        setTimeout(function () { window.location.reload(); }, 900);
      });
    });
    document.body.insertBefore(bar, document.body.firstChild);
    renderProgress();
    setTimeout(function () { window.dispatchEvent(new Event('resize')); }, 60);
  }

  function keepMounted() {
    if (!document.body) return;
    mount();
    if (!observer) {
      observer = new MutationObserver(function () { if (!document.getElementById('bc-course-bar')) mount(); });
      observer.observe(document.body, { childList: true });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', keepMounted, { once: true });
  } else {
    keepMounted();
  }
  window.addEventListener('load', keepMounted);
  window.addEventListener('focus', renderProgress);
  setInterval(renderProgress, 1500);
})();
