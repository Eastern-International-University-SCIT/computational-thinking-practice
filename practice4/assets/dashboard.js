(function () {
  'use strict';

  var Course = window.BlocklyCourse;
  var language = Course.getLanguage();
  var toastTimer;

  function showToast(message) {
    var toast = document.getElementById('toast');
    toast.textContent = message;
    toast.classList.add('visible');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () { toast.classList.remove('visible'); }, 3600);
  }

  function applyTranslations() {
    document.documentElement.lang = language;
    document.title = language === 'vi' ? 'Blockly Games cho lớp học' : 'Blockly Games Classroom';
    document.querySelectorAll('[data-i18n]').forEach(function (element) {
      element.textContent = Course.t(language, element.getAttribute('data-i18n'));
    });
    document.querySelectorAll('[data-language]').forEach(function (button) {
      button.setAttribute('aria-pressed', String(button.getAttribute('data-language') === language));
    });
  }

  function createCards() {
    var grid = document.getElementById('gameGrid');
    grid.innerHTML = '';
    Course.GAMES.forEach(function (game, index) {
      var copy = Course.GAME_TEXT[language][game.id];
      var article = document.createElement('article');
      article.className = 'game-card';
      article.dataset.game = game.id;
      article.style.setProperty('--game-color', game.color);
      article.innerHTML = '<span class="card-number">' + String(index + 1).padStart(2, '0') + '</span>' +
        '<div class="card-art"><img alt="" src="games/en/index/' + game.id + '.png"></div>' +
        '<div class="card-body"><h2></h2><p></p><div class="card-progress"><div class="card-progress-copy"><span></span><strong></strong></div><div class="card-track"><span></span></div><a class="play-link"><span></span><span aria-hidden="true">→</span></a></div></div>';
      article.querySelector('h2').textContent = copy[0];
      if (game.optional) {
        var optionalBadge = document.createElement('span');
        optionalBadge.className = 'optional-badge';
        optionalBadge.textContent = Course.t(language, 'optional');
        article.querySelector('h2').appendChild(document.createTextNode(' '));
        article.querySelector('h2').appendChild(optionalBadge);
      }
      article.querySelector('.card-body > p').textContent = copy[1];
      grid.appendChild(article);
    });
  }

  function renderProgress() {
    var snapshot = Course.getSnapshot();
    var overallBar = document.getElementById('overallBar');
    document.getElementById('overallPercent').textContent = snapshot.percentage + '%';
    document.getElementById('overallLevels').textContent = Course.t(language, 'levelCount', { done: snapshot.completedLevels, total: snapshot.totalLevels });
    overallBar.style.width = snapshot.percentage + '%';
    overallBar.parentElement.setAttribute('aria-valuenow', snapshot.percentage);

    Course.GAMES.forEach(function (game) {
      var card = document.querySelector('[data-game="' + game.id + '"]');
      var gameProgress = snapshot.games[game.id];
      var nextLevel = Course.getNextLevel(game.id);
      var actionKey = gameProgress.completed === 0 ? 'start' : gameProgress.completed === gameProgress.total ? 'review' : 'continue';
      card.querySelector('.card-progress-copy span').textContent = Course.t(language, 'progressShort');
      card.querySelector('.card-progress-copy strong').textContent = Course.t(language, 'levelCount', { done: gameProgress.completed, total: gameProgress.total });
      card.querySelector('.card-track span').style.width = gameProgress.percentage + '%';
      card.querySelector('.play-link span:first-child').textContent = Course.t(language, actionKey, { level: nextLevel });
      card.querySelector('.play-link').href = 'games/' + language + '/' + game.file + '?level=' + nextLevel;
    });
  }

  function setLanguage(nextLanguage) {
    language = Course.setLanguage(nextLanguage);
    applyTranslations();
    createCards();
    renderProgress();
  }

  document.getElementById('saveButton').addEventListener('click', function () {
    Course.openSaveDialog(language, function (error, payload) {
      if (error) { showToast(Course.t(language, 'storageError')); return; }
      showToast(Course.t(language, 'saved', { name: payload.student.fullName }));
    });
  });

  document.getElementById('loadButton').addEventListener('click', function () {
    Course.openLoadDialog(language, function (error, result) {
      if (error) { showToast(Course.t(language, 'loadError')); return; }
      language = result.language;
      applyTranslations();
      createCards();
      renderProgress();
      showToast(Course.t(language, 'loaded', { name: result.student.fullName, percent: result.progress.percentage }));
    });
  });

  document.querySelectorAll('[data-language]').forEach(function (button) {
    button.addEventListener('click', function () { setLanguage(button.getAttribute('data-language')); });
  });

  window.addEventListener('pageshow', renderProgress);
  window.addEventListener('focus', renderProgress);
  window.addEventListener('storage', renderProgress);

  applyTranslations();
  createCards();
  renderProgress();
})();
