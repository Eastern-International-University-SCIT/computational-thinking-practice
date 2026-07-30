(function () {
  'use strict';

  var FORMAT = 'blockly-games-student-progress';
  var VERSION = 1;
  var LANGUAGE_KEY = 'blocklyCourseLanguage';
  var STUDENT_KEY = 'blocklyCourseStudent';
  var MAX_IMPORT_SIZE = 5 * 1024 * 1024;

  var GAMES = [
    { id: 'maze', file: 'maze.html', levels: 10, color: '#4285f4' },
    { id: 'bird', file: 'bird.html', levels: 10, color: '#7b61ff' },
    { id: 'turtle', file: 'turtle.html', levels: 10, color: '#00a878' },
    { id: 'movie', file: 'movie.html', levels: 10, color: '#f29900' },
    { id: 'music', file: 'music.html', levels: 10, color: '#e84c88' },
    { id: 'pond-tutor', file: 'pond-tutor.html', levels: 10, color: '#1497a8' },
    { id: 'pond-duck', file: 'pond-duck.html', levels: 10, color: '#d85a3f', optional: true }
  ];

  var TEXT = {
    en: {
      classroom: 'Classroom', overallProgress: 'Overall progress', save: 'Save', load: 'Load',
      eyebrow: 'Learn programming by playing', headline: 'Choose a game. Start building.',
      intro: 'Solve visual programming challenges at your own pace.',
      games: 'games', levels: 'levels', requiredLevels: 'required levels', languages: 'languages', offlineNote: 'Works offline. Open this file directly in a modern browser.',
      attribution: 'Based on the open-source Blockly Games project.', completed: 'completed', levelCount: '{done} / {total} levels',
      start: 'Start game', continue: 'Continue at level {level}', review: 'Review game',
      saveTitle: 'Save student progress', saveHelp: 'Enter the student information that should be included in the JSON progress file.',
      studentId: 'Student ID', fullName: 'Student full name', cancel: 'Cancel', download: 'Download JSON',
      required: 'Both student ID and full name are required.', saved: 'Progress saved for {name}.',
      loaded: 'Progress loaded for {name}: {percent}% complete.', loadError: 'This is not a valid Blockly Games progress file.',
      storageError: 'Progress could not be saved in this browser.', chooseFile: 'Choose a JSON progress file',
      language: 'Language', home: 'Course home', progressShort: 'Progress', optional: 'Optional'
    },
    vi: {
      classroom: 'Lớp học', overallProgress: 'Tiến độ tổng thể', save: 'Lưu', load: 'Tải',
      eyebrow: 'Học lập trình qua trò chơi', headline: 'Chọn trò chơi. Bắt đầu lắp ghép.',
      intro: 'Giải các thử thách lập trình trực quan theo tốc độ của bạn.',
      games: 'trò chơi', levels: 'màn', requiredLevels: 'màn bắt buộc', languages: 'ngôn ngữ', offlineNote: 'Hoạt động ngoại tuyến. Mở trực tiếp tệp này bằng trình duyệt hiện đại.',
      attribution: 'Dựa trên dự án mã nguồn mở Blockly Games.', completed: 'hoàn thành', levelCount: '{done} / {total} màn',
      start: 'Bắt đầu', continue: 'Tiếp tục ở màn {level}', review: 'Xem lại trò chơi',
      saveTitle: 'Lưu tiến độ học sinh', saveHelp: 'Nhập thông tin học sinh sẽ được ghi trong tệp tiến độ JSON.',
      studentId: 'Mã số sinh viên', fullName: 'Họ và tên sinh viên', cancel: 'Hủy', download: 'Tải tệp JSON',
      required: 'Cần nhập cả mã số và họ tên sinh viên.', saved: 'Đã lưu tiến độ của {name}.',
      loaded: 'Đã tải tiến độ của {name}: hoàn thành {percent}%.', loadError: 'Đây không phải là tệp tiến độ Blockly Games hợp lệ.',
      storageError: 'Không thể lưu tiến độ trong trình duyệt này.', chooseFile: 'Chọn tệp tiến độ JSON',
      language: 'Ngôn ngữ', home: 'Trang khóa học', progressShort: 'Tiến độ', optional: 'Tùy chọn'
    }
  };

  var GAME_TEXT = {
    en: {
      maze: ['Maze', 'Use loops and decisions to guide a character through each path.'],
      bird: ['Bird', 'Build nested conditions that help the bird reach its nest.'],
      turtle: ['Turtle', 'Draw pictures while learning loops and reusable patterns.'],
      movie: ['Movie', 'Animate a scene using coordinates, time, and mathematics.'],
      music: ['Music', 'Compose music with notes, timing, loops, and functions.'],
      'pond-tutor': ['Pond Tutor', 'Move from blocks to text-based JavaScript step by step.'],
      'pond-duck': ['Pond', 'Program an independent duck in an open-ended coding challenge.']
    },
    vi: {
      maze: ['Mê cung', 'Dùng vòng lặp và điều kiện để dẫn nhân vật đi qua từng lối.'],
      bird: ['Chim', 'Xây dựng các điều kiện lồng nhau để giúp chim về tổ.'],
      turtle: ['Rùa', 'Vẽ hình trong khi học vòng lặp và các mẫu có thể tái sử dụng.'],
      movie: ['Phim', 'Tạo hoạt ảnh bằng tọa độ, thời gian và toán học.'],
      music: ['Âm nhạc', 'Soạn nhạc bằng nốt, nhịp, vòng lặp và hàm.'],
      'pond-tutor': ['Hướng dẫn Ao', 'Chuyển từng bước từ khối lệnh sang JavaScript dạng văn bản.'],
      'pond-duck': ['Ao', 'Lập trình một chú vịt tự chủ trong thử thách mở.']
    }
  };

  function storageAvailable() {
    try {
      var key = '__blockly_course_test__';
      window.localStorage.setItem(key, '1');
      window.localStorage.removeItem(key);
      return true;
    } catch (error) {
      return false;
    }
  }

  function t(language, key, values) {
    var lang = language === 'vi' ? 'vi' : 'en';
    var result = TEXT[lang][key] || TEXT.en[key] || key;
    Object.keys(values || {}).forEach(function (name) {
      result = result.replace(new RegExp('\\{' + name + '\\}', 'g'), String(values[name]));
    });
    return result;
  }

  function getLanguage() {
    if (!storageAvailable()) return 'en';
    return window.localStorage.getItem(LANGUAGE_KEY) === 'vi' ? 'vi' : 'en';
  }

  function setLanguage(language) {
    var lang = language === 'vi' ? 'vi' : 'en';
    if (storageAvailable()) window.localStorage.setItem(LANGUAGE_KEY, lang);
    return lang;
  }

  function levelKey(game, level) { return game.id + level; }

  function getSnapshot() {
    var total = 0;
    var done = 0;
    var byGame = {};
    GAMES.forEach(function (game) {
      var completedLevels = [];
      if (!game.optional) total += game.levels;
      for (var level = 1; level <= game.levels; level += 1) {
        try {
          if (window.localStorage.getItem(levelKey(game, level))) completedLevels.push(level);
        } catch (error) { /* Progress remains available as zero. */ }
      }
      if (!game.optional) done += completedLevels.length;
      byGame[game.id] = {
        completed: completedLevels.length,
        total: game.levels,
        completedLevels: completedLevels,
        percentage: Math.round(completedLevels.length / game.levels * 100),
        optional: Boolean(game.optional)
      };
    });
    return {
      completedLevels: done,
      totalLevels: total,
      percentage: Math.round(done / total * 100),
      games: byGame
    };
  }

  function getNextLevel(gameId) {
    var game = GAMES.filter(function (item) { return item.id === gameId; })[0];
    if (!game) return 1;
    var snapshot = getSnapshot().games[gameId];
    for (var level = 1; level <= game.levels; level += 1) {
      if (snapshot.completedLevels.indexOf(level) === -1) return level;
    }
    return game.levels;
  }

  function collectSolutions() {
    var solutions = {};
    GAMES.forEach(function (game) {
      for (var level = 1; level <= game.levels; level += 1) {
        var key = levelKey(game, level);
        var value = window.localStorage.getItem(key);
        if (value) solutions[key] = value;
      }
    });
    return solutions;
  }

  function getStudent() {
    try {
      var parsed = JSON.parse(window.localStorage.getItem(STUDENT_KEY) || 'null');
      return parsed && typeof parsed.id === 'string' && typeof parsed.fullName === 'string' ? parsed : { id: '', fullName: '' };
    } catch (error) {
      return { id: '', fullName: '' };
    }
  }

  function safeFilenamePart(value) {
    var normalized = String(value).trim().replace(/[^a-zA-Z0-9_-]+/g, '-').replace(/^-+|-+$/g, '');
    return normalized.slice(0, 48) || 'student';
  }

  function createPayload(student, language) {
    return {
      format: FORMAT,
      version: VERSION,
      savedAt: new Date().toISOString(),
      language: language === 'vi' ? 'vi' : 'en',
      student: { id: student.id, fullName: student.fullName },
      progress: getSnapshot(),
      solutions: collectSolutions()
    };
  }

  function downloadProgress(student, language) {
    if (!storageAvailable()) throw new Error('STORAGE_UNAVAILABLE');
    window.localStorage.setItem(STUDENT_KEY, JSON.stringify(student));
    var payload = createPayload(student, language);
    var blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    var url = URL.createObjectURL(blob);
    var anchor = document.createElement('a');
    var date = new Date().toISOString().slice(0, 10);
    anchor.href = url;
    anchor.download = 'blockly-progress_' + safeFilenamePart(student.id) + '_' + date + '.json';
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    window.setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    return payload;
  }

  function isKnownSolutionKey(key) {
    return GAMES.some(function (game) {
      if (key.indexOf(game.id) !== 0) return false;
      var level = Number(key.slice(game.id.length));
      return Number.isInteger(level) && level >= 1 && level <= game.levels;
    });
  }

  function importProgress(payload) {
    if (!payload || payload.format !== FORMAT || payload.version !== VERSION ||
        !payload.student || typeof payload.student.id !== 'string' || typeof payload.student.fullName !== 'string' ||
        !payload.solutions || typeof payload.solutions !== 'object' || Array.isArray(payload.solutions)) {
      throw new Error('INVALID_FORMAT');
    }
    if (!storageAvailable()) throw new Error('STORAGE_UNAVAILABLE');

    var previous = collectSolutions();
    try {
      GAMES.forEach(function (game) {
        for (var level = 1; level <= game.levels; level += 1) window.localStorage.removeItem(levelKey(game, level));
      });
      Object.keys(payload.solutions).forEach(function (key) {
        var value = payload.solutions[key];
        if (isKnownSolutionKey(key) && typeof value === 'string' && value.length <= 500000) {
          window.localStorage.setItem(key, value);
        }
      });
      var student = { id: payload.student.id.trim(), fullName: payload.student.fullName.trim() };
      window.localStorage.setItem(STUDENT_KEY, JSON.stringify(student));
      if (payload.language === 'vi' || payload.language === 'en') setLanguage(payload.language);
    } catch (error) {
      GAMES.forEach(function (game) {
        for (var level = 1; level <= game.levels; level += 1) window.localStorage.removeItem(levelKey(game, level));
      });
      Object.keys(previous).forEach(function (key) { window.localStorage.setItem(key, previous[key]); });
      throw error;
    }
    // Recalculate from restored solutions so older exports use the current scoring rules.
    return { student: getStudent(), progress: getSnapshot(), language: getLanguage() };
  }

  function ensureModalStyles() {
    if (document.getElementById('bc-modal-styles')) return;
    var style = document.createElement('style');
    style.id = 'bc-modal-styles';
    style.textContent = '.bc-modal-backdrop{position:fixed;inset:0;z-index:1000000;display:grid;place-items:center;padding:20px;background:rgba(20,31,48,.56);font-family:Inter,system-ui,-apple-system,"Segoe UI",sans-serif}.bc-modal{width:min(460px,100%);padding:26px;color:#20304a;background:#fff;border:1px solid #dfe6ef;border-radius:20px;box-shadow:0 24px 70px rgba(11,25,45,.3)}.bc-modal h2{margin:0 0 8px;font-size:1.45rem}.bc-modal p{margin:0 0 20px;color:#6e7d92;line-height:1.5;font-size:.9rem}.bc-modal label{display:block;margin:13px 0 6px;font-size:.78rem;font-weight:750}.bc-modal input{width:100%;height:44px;padding:0 12px;border:1px solid #cdd7e4;border-radius:10px;color:#20304a;background:#fff;font:inherit}.bc-modal input:focus{outline:3px solid rgba(66,133,244,.22);border-color:#4285f4}.bc-modal-error{min-height:20px!important;margin:7px 0 0!important;color:#c7352a!important;font-size:.78rem!important}.bc-modal-actions{display:flex;justify-content:flex-end;gap:9px;margin-top:12px}.bc-modal button{min-height:42px;margin:0;padding:0 15px;border:1px solid #d8e0ea;border-radius:10px;color:#20304a;background:#fff;font:inherit;font-size:.86rem;font-weight:750;cursor:pointer}.bc-modal button[type=submit]{color:#fff;border-color:#4285f4;background:#4285f4}.bc-modal button:hover{filter:brightness(.97)}';
    document.head.appendChild(style);
  }

  function openSaveDialog(language, callback) {
    var lang = language === 'vi' ? 'vi' : 'en';
    var student = getStudent();
    ensureModalStyles();
    var backdrop = document.createElement('div');
    backdrop.className = 'bc-modal-backdrop';
    backdrop.innerHTML = '<form class="bc-modal" novalidate><h2></h2><p class="bc-help"></p><label for="bc-student-id"></label><input id="bc-student-id" name="studentId" autocomplete="off" maxlength="80" required><label for="bc-full-name"></label><input id="bc-full-name" name="fullName" autocomplete="name" maxlength="120" required><p class="bc-modal-error" role="alert"></p><div class="bc-modal-actions"><button type="button" data-cancel></button><button type="submit"></button></div></form>';
    var form = backdrop.querySelector('form');
    var idInput = backdrop.querySelector('#bc-student-id');
    var nameInput = backdrop.querySelector('#bc-full-name');
    backdrop.querySelector('h2').textContent = t(lang, 'saveTitle');
    backdrop.querySelector('.bc-help').textContent = t(lang, 'saveHelp');
    backdrop.querySelector('label[for="bc-student-id"]').textContent = t(lang, 'studentId');
    backdrop.querySelector('label[for="bc-full-name"]').textContent = t(lang, 'fullName');
    backdrop.querySelector('[data-cancel]').textContent = t(lang, 'cancel');
    backdrop.querySelector('[type="submit"]').textContent = t(lang, 'download');
    idInput.value = student.id;
    nameInput.value = student.fullName;

    function close() { document.removeEventListener('keydown', onKey); backdrop.remove(); }
    function onKey(event) { if (event.key === 'Escape') close(); }
    document.addEventListener('keydown', onKey);
    backdrop.querySelector('[data-cancel]').addEventListener('click', close);
    backdrop.addEventListener('mousedown', function (event) { if (event.target === backdrop) close(); });
    form.addEventListener('submit', function (event) {
      event.preventDefault();
      var nextStudent = { id: idInput.value.trim(), fullName: nameInput.value.trim() };
      if (!nextStudent.id || !nextStudent.fullName) {
        backdrop.querySelector('.bc-modal-error').textContent = t(lang, 'required');
        (!nextStudent.id ? idInput : nameInput).focus();
        return;
      }
      try {
        var payload = downloadProgress(nextStudent, lang);
        close();
        if (callback) callback(null, payload);
      } catch (error) {
        backdrop.querySelector('.bc-modal-error').textContent = t(lang, 'storageError');
      }
    });
    document.body.appendChild(backdrop);
    (student.id ? nameInput : idInput).focus();
  }

  function openLoadDialog(language, callback) {
    var lang = language === 'vi' ? 'vi' : 'en';
    var input = document.createElement('input');
    input.type = 'file';
    input.accept = 'application/json,.json';
    input.setAttribute('aria-label', t(lang, 'chooseFile'));
    input.style.position = 'fixed';
    input.style.left = '-9999px';
    document.body.appendChild(input);
    input.addEventListener('change', function () {
      var file = input.files && input.files[0];
      if (!file) { input.remove(); return; }
      if (file.size > MAX_IMPORT_SIZE) {
        input.remove();
        if (callback) callback(new Error('FILE_TOO_LARGE'));
        return;
      }
      var reader = new FileReader();
      reader.onload = function () {
        try {
          var result = importProgress(JSON.parse(String(reader.result)));
          if (callback) callback(null, result);
        } catch (error) {
          if (callback) callback(error);
        }
        input.remove();
      };
      reader.onerror = function () { if (callback) callback(reader.error || new Error('READ_ERROR')); input.remove(); };
      reader.readAsText(file);
    }, { once: true });
    input.click();
  }

  window.BlocklyCourse = {
    FORMAT: FORMAT,
    VERSION: VERSION,
    GAMES: GAMES,
    TEXT: TEXT,
    GAME_TEXT: GAME_TEXT,
    t: t,
    getLanguage: getLanguage,
    setLanguage: setLanguage,
    getSnapshot: getSnapshot,
    getNextLevel: getNextLevel,
    getStudent: getStudent,
    createPayload: createPayload,
    importProgress: importProgress,
    openSaveDialog: openSaveDialog,
    openLoadDialog: openLoadDialog
  };
})();
