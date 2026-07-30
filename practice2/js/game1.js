'use strict';

(function() {
  const ACTIVITY_ID = 'game1';
  const ACTIVITY_HOST_ID = 'combined-game1-host';
  let activityRoot = null;
  let activityActive = false;

  function installActivityShell() {
    if (activityRoot) {
      return;
    }
    const host = document.getElementById(ACTIVITY_HOST_ID);
    const template = window.COMBINED_ACTIVITY_TEMPLATES && window.COMBINED_ACTIVITY_TEMPLATES[ACTIVITY_ID];
    if (!host || !template) {
      throw new Error('Missing combined activity shell for ' + ACTIVITY_ID);
    }
    activityRoot = host.attachShadow({mode: 'open'});
    const style = document.createElement('style');
    style.textContent = template.css + '\n#saveButton, #langToggle, #progressSummary, .metric-strip, .small-progress { display: none !important; }';
    activityRoot.appendChild(style);
    const wrapper = document.createElement('div');
    wrapper.innerHTML = template.html;
    while (wrapper.firstChild) {
      activityRoot.appendChild(wrapper.firstChild);
    }
  }

  function cloneCombinedData(value) {
    return JSON.parse(JSON.stringify(value));
  }

  function getCombinedData() {
    const source = window.COMBINED_GAME_DATA && window.COMBINED_GAME_DATA[ACTIVITY_ID];
    if (Array.isArray(source)) {
      const index = Math.floor(Math.random() * source.length);
      return cloneCombinedData(source[index]);
    }
    return cloneCombinedData(source);
  }

  function requestCombinedSave() {
    if (window.CombinedLab && window.CombinedLab.requestSave) {
      window.CombinedLab.requestSave();
      return;
    }
    showIdentityDialog();
  }

  function setCombinedActive(active) {
    activityActive = !!active;
  }

  function notifyCombinedProgress() {
    if (window.CombinedLab && window.CombinedLab.updateActivity) {
      window.CombinedLab.updateActivity(ACTIVITY_ID);
    }
  }

  function getCombinedProgress() {
    const progress = getProgress();
    const total = progress.totalPuzzles;
    return {
      solved: progress.solved,
      checked: progress.checked,
      total: total,
      percentSolved: percent(progress.solved, total),
      filled: progress.filled, totalSlots: progress.totalSlots
    };
  }

  function buildCombinedExportPayload(studentId, fullName) {
    const payload = buildExportPayload(studentId, fullName);
    payload.activityId = ACTIVITY_ID;
    if (state.gameData) {
      payload.schema = state.gameData.schema || payload.schema || null;
      payload.variantId = state.gameData.variantId || payload.variantId || null;
      payload.dataGeneratedAt = state.gameData.generatedAt || payload.dataGeneratedAt || null;
    }
    return payload;
  }

  function loadCombinedProgress(payload) {
    if (!payload || !Array.isArray(payload.levels)) {
      throw new Error('Invalid Codebreaker progress');
    }
    const answers = {};
    const results = {};
    state.gameData.levels.forEach(function(level) {
      const savedLevel = payload.levels.find(function(item) { return item.level === level.level; });
      level.puzzles.forEach(function(puzzle) {
        const saved = savedLevel && Array.isArray(savedLevel.puzzles) && savedLevel.puzzles.find(function(item) {
          return item.id === puzzle.id;
        });
        if (!saved) { return; }
        const key = puzzleKey(puzzle);
        if (Array.isArray(saved.answerSlots) && saved.answerSlots.length === puzzle.codeLength) {
          answers[key] = saved.answerSlots.map(function(value) { return value ? String(value) : ''; });
        }
        if (saved.result && saved.result.checkedAt) {
          results[key] = saved.result;
        }
      });
    });
    state.answers = answers;
    state.results = results;
    state.lastCheck = null;
    writeJson('answers', answers);
    writeJson('results', results);
    render();
  }

  function registerCombinedActivity() {
    if (window.CombinedLab && window.CombinedLab.registerActivity) {
      window.CombinedLab.registerActivity(ACTIVITY_ID, {
        setActive: setCombinedActive,
        setLanguage: setLang,
        getProgress: getCombinedProgress,
        buildExportPayload: buildCombinedExportPayload,
        loadProgress: loadCombinedProgress,
      });
    }
  }

  const STORAGE_PREFIX = 'lab2.combined.game1.codebreakerLogicLab';
  const SUPPORTED_LANGS = ['en', 'vi'];

  const MSG = {
    en: {
      appTitle: 'Codebreaker Logic Lab',
      levelKicker: 'Difficulty Selection',
      levelTitle: 'Choose a difficulty',
      puzzleKicker: 'Puzzle Selection',
      puzzleTitle: 'Choose a puzzle',
      puzzleBack: 'Difficulties',
      gameBack: 'Puzzles',
      gameKicker: 'Codebreaker Puzzle',
      codeLabel: 'Secret code',
      clues: 'Clues',
      guess: 'Guess',
      exact: 'Correct place',
      misplaced: 'Wrong place',
      digits: 'Digits',
      save: 'Save work',
      reset: 'Reset',
      resetConfirm: 'Clear all local Codebreaker answers, progress, and saved student details?',
      resetDone: 'Progress reset',
      clearPuzzle: 'Clear code',
      clearConfirm: 'Clear the code entered for this puzzle?',
      check: 'Check code',
      checkLocked: 'Fill all code slots before checking.',
      duplicateDigits: 'Codes in this activity do not repeat digits.',
      erase: 'Erase',
      continue: 'Continue',
      cancel: 'Cancel',
      saveConfirm: 'Save & download',
      identityTitle: 'Student details',
      studentId: 'Student ID',
      fullName: 'Full name',
      identityRequired: 'Please enter both Student ID and full name.',
      solvedProgress: '{solved}/{total} solved',
      checkedProgress: '{checked}/{total} checked',
      slotProgress: '{filled}/{total} digits filled',
      progressWord: 'Progress',
      statusSolved: 'Solved',
      statusChecked: 'Checked',
      statusOpen: 'Open',
      statusNew: 'New',
      levelLabel: 'Level {level}',
      puzzleLabel: 'Puzzle {order}',
      codeLength: '{count}-digit code',
      clueCount: '{count} clues',
      currentStatus: 'Status',
      clueMatch: 'Clues matched',
      resultSolved: 'Code cracked',
      resultKeep: 'Keep breaking',
      resultSolvedMessage: 'Correct. This puzzle is complete.',
      resultKeepMessage: 'Your code has {exact} correct-place and {misplaced} wrong-place digits.',
      resultDuplicateMessage: 'This code repeats a digit. Try a code with no repeated digits.',
      resultClues: '{matches}/{total} clues match',
      saved: 'Saved {file}',
      loadError: 'The Codebreaker data could not be loaded. Reopen index.html from the combined game folder.',
      slotLabel: 'Code slot {index}, {value}',
      empty: 'empty',
      fileApp: 'Codebreaker Logic Lab',
    },
    vi: {
      appTitle: 'Phòng luyện Codebreaker',
      levelKicker: 'Chọn độ khó',
      levelTitle: 'Chọn một độ khó',
      puzzleKicker: 'Chọn câu đố',
      puzzleTitle: 'Chọn một câu đố',
      puzzleBack: 'Độ khó',
      gameBack: 'Câu đố',
      gameKicker: 'Câu đố Codebreaker',
      codeLabel: 'Mã bí mật',
      clues: 'Gợi ý',
      guess: 'Lần đoán',
      exact: 'Đúng vị trí',
      misplaced: 'Sai vị trí',
      digits: 'Chữ số',
      save: 'Lưu bài làm',
      reset: 'Đặt lại',
      resetConfirm: 'Xóa toàn bộ câu trả lời, tiến trình và thông tin sinh viên đã lưu?',
      resetDone: 'Đã đặt lại tiến trình',
      clearPuzzle: 'Xóa mã',
      clearConfirm: 'Xóa mã đã nhập cho câu đố này?',
      check: 'Kiểm tra mã',
      checkLocked: 'Hãy điền tất cả ô mã trước khi kiểm tra.',
      duplicateDigits: 'Mã trong hoạt động này không lặp lại chữ số.',
      erase: 'Xóa',
      continue: 'Tiếp tục',
      cancel: 'Hủy',
      saveConfirm: 'Lưu & tải về',
      identityTitle: 'Thông tin sinh viên',
      studentId: 'Mã số sinh viên',
      fullName: 'Họ và tên',
      identityRequired: 'Vui lòng nhập Mã số sinh viên và Họ tên.',
      solvedProgress: '{solved}/{total} đã hoàn thành',
      checkedProgress: '{checked}/{total} đã kiểm tra',
      slotProgress: '{filled}/{total} chữ số đã điền',
      progressWord: 'Tiến trình',
      statusSolved: 'Hoàn thành',
      statusChecked: 'Đã kiểm tra',
      statusOpen: 'Đang làm',
      statusNew: 'Mới',
      levelLabel: 'Cấp độ {level}',
      puzzleLabel: 'Câu đố {order}',
      codeLength: 'Mã {count} chữ số',
      clueCount: '{count} gợi ý',
      currentStatus: 'Trạng thái',
      clueMatch: 'Gợi ý khớp',
      resultSolved: 'Đã phá mã',
      resultKeep: 'Tiếp tục phá mã',
      resultSolvedMessage: 'Chính xác. Câu đố đã hoàn thành.',
      resultKeepMessage: 'Mã của bạn có {exact} chữ số đúng vị trí và {misplaced} chữ số sai vị trí.',
      resultDuplicateMessage: 'Mã này lặp lại chữ số. Hãy thử mã không lặp chữ số.',
      resultClues: '{matches}/{total} gợi ý khớp',
      saved: 'Đã lưu {file}',
      loadError: 'Không tải được dữ liệu Codebreaker. Hãy mở lại index.html trong thư mục combined game.',
      slotLabel: 'Ô mã {index}, {value}',
      empty: 'trống',
      fileApp: 'Phòng luyện Codebreaker',
    },
  };

  const dom = {};
  const state = {
    lang: getStoredLang(),
    screen: 'levels',
    gameData: null,
    currentLevel: null,
    currentPuzzleId: null,
    selectedSlot: 0,
    answers: readJson('answers', {}),
    results: readJson('results', {}),
    lastCheck: null,
  };

  function initDom() {
    [
      'homeButton', 'appTitle', 'progressSummary', 'resetButton', 'saveButton',
      'langToggle', 'levelScreen', 'puzzleScreen', 'gameScreen', 'levelKicker',
      'levelTitle', 'levelProgress', 'levelGrid', 'puzzleBackButton',
      'puzzleBackLabel', 'puzzleKicker', 'puzzleTitle', 'puzzleProgress',
      'puzzleGrid', 'gameBackButton', 'gameBackLabel', 'gameKicker',
      'gameTitle', 'gameMeta', 'currentStats', 'checkButton',
      'clearPuzzleButton', 'codeLabel', 'statusLine', 'codeSlots',
      'digitPad', 'eraseButton', 'clueTitle', 'feedbackLegend',
      'guessHeader', 'exactHeader', 'misplacedHeader', 'clueTableBody',
      'identityPanel', 'identityTitle', 'studentIdLabel', 'studentNameLabel',
      'studentId', 'studentName', 'identityError', 'identityCancel',
      'identityConfirm', 'resultPanel', 'resultClose', 'resultTitle',
      'resultMessage', 'resultDetails', 'resultBarValue', 'resultSave',
      'resultContinue', 'toast',
    ].forEach(function(id) {
      dom[id] = activityRoot.getElementById(id);
    });
  }

  function storageKey(key) {
    return STORAGE_PREFIX + '.' + key;
  }

  function readJson(key, fallback) {
    try {
      const raw = window.localStorage.getItem(storageKey(key));
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) {
      return fallback;
    }
  }

  function writeJson(key, value) {
    try {
      window.localStorage.setItem(storageKey(key), JSON.stringify(value));
    } catch (e) {
      // Ignore storage errors.
    }
  }

  function getStoredLang() {
    try {
      const lang = window.localStorage.getItem(storageKey('lang'));
      return SUPPORTED_LANGS.indexOf(lang) === -1 ? 'en' : lang;
    } catch (e) {
      return 'en';
    }
  }

  function setLang(lang) {
    state.lang = SUPPORTED_LANGS.indexOf(lang) === -1 ? 'en' : lang;
    try {
      window.localStorage.setItem(storageKey('lang'), state.lang);
    } catch (e) {
      // Ignore storage errors.
    }
    document.documentElement.lang = state.lang;
    render();
  }

  function msg(key, params) {
    let text = (MSG[state.lang] && MSG[state.lang][key]) || MSG.en[key] || key;
    if (params) {
      Object.keys(params).forEach(function(name) {
        text = text.replace('{' + name + '}', params[name]);
      });
    }
    return text;
  }

  function t(value) {
    if (value && typeof value === 'object') {
      return value[state.lang] || value.en || value.vi || '';
    }
    return value || '';
  }

  function createEl(tag, className, text) {
    const el = document.createElement(tag);
    if (className) {
      el.className = className;
    }
    if (text !== undefined) {
      el.textContent = text;
    }
    return el;
  }

  function percent(part, total) {
    return total ? Math.round((part / total) * 100) : 0;
  }


  async function loadGameData() {
    state.gameData = getCombinedData();
  }

  function currentLevelData() {
    if (!state.gameData) {
      return null;
    }
    return state.gameData.levels.find(function(level) {
      return level.level === state.currentLevel;
    }) || null;
  }

  function currentPuzzleData() {
    const level = currentLevelData();
    if (!level) {
      return null;
    }
    return level.puzzles.find(function(puzzle) {
      return puzzle.id === state.currentPuzzleId;
    }) || null;
  }

  function puzzleKey(puzzle) {
    if (!puzzle) {
      return '';
    }
    const dataVersion = state.gameData && (state.gameData.variantId || state.gameData.generatedAt) ?
      (state.gameData.variantId || state.gameData.generatedAt) : 'data';
    return dataVersion + ':' + puzzle.id;
  }

  function getPuzzleAnswer(puzzle) {
    const key = puzzleKey(puzzle);
    const saved = state.answers[key];
    if (!Array.isArray(saved) || saved.length !== puzzle.codeLength) {
      state.answers[key] = Array(puzzle.codeLength).fill('');
    }
    return state.answers[key];
  }

  function answerString(puzzle) {
    return getPuzzleAnswer(puzzle).join('');
  }

  function filledSlots(puzzle) {
    return getPuzzleAnswer(puzzle).filter(Boolean).length;
  }

  function isTouched(puzzle) {
    return filledSlots(puzzle) > 0;
  }

  function isComplete(puzzle) {
    return filledSlots(puzzle) === puzzle.codeLength;
  }

  function repeatedIndexes(values) {
    const seen = {};
    const repeats = new Set();
    values.forEach(function(value, index) {
      if (!value) {
        return;
      }
      if (!seen[value]) {
        seen[value] = [];
      }
      seen[value].push(index);
    });
    Object.keys(seen).forEach(function(value) {
      if (seen[value].length > 1) {
        seen[value].forEach(function(index) {
          repeats.add(index);
        });
      }
    });
    return repeats;
  }

  function hasRepeatedDigits(puzzle) {
    return repeatedIndexes(getPuzzleAnswer(puzzle)).size > 0;
  }

  function invalidateResult(puzzle) {
    delete state.results[puzzleKey(puzzle)];
    writeJson('results', state.results);
    if (state.lastCheck && state.lastCheck.puzzleId === puzzleKey(puzzle)) {
      state.lastCheck = null;
    }
  }

  function setSlotValue(puzzle, index, value) {
    const answer = getPuzzleAnswer(puzzle);
    answer[index] = value;
    invalidateResult(puzzle);
    writeJson('answers', state.answers);
  }

  function applyDigit(value) {
    const puzzle = currentPuzzleData();
    if (!puzzle) {
      return;
    }
    if (state.selectedSlot === null || state.selectedSlot < 0) {
      state.selectedSlot = firstEmptySlot(puzzle);
    }
    const answer = getPuzzleAnswer(puzzle);
    const duplicateIndex = answer.findIndex(function(digit, index) {
      return digit === value && index !== state.selectedSlot;
    });
    if (duplicateIndex !== -1) {
      showToast(msg('duplicateDigits'));
      return;
    }
    setSlotValue(puzzle, state.selectedSlot, value);
    state.selectedSlot = nextOpenSlot(puzzle, state.selectedSlot);
    renderGameScreen();
  }

  function eraseSelectedSlot() {
    const puzzle = currentPuzzleData();
    if (!puzzle) {
      return;
    }
    if (state.selectedSlot === null || state.selectedSlot < 0) {
      state.selectedSlot = firstFilledSlot(puzzle);
    }
    if (state.selectedSlot === -1) {
      return;
    }
    setSlotValue(puzzle, state.selectedSlot, '');
    renderGameScreen();
  }

  function firstEmptySlot(puzzle) {
    const answer = getPuzzleAnswer(puzzle);
    const index = answer.findIndex(function(value) {
      return !value;
    });
    return index === -1 ? 0 : index;
  }

  function firstFilledSlot(puzzle) {
    const answer = getPuzzleAnswer(puzzle);
    return answer.findIndex(function(value) {
      return !!value;
    });
  }

  function nextOpenSlot(puzzle, fromIndex) {
    const answer = getPuzzleAnswer(puzzle);
    for (let offset = 1; offset <= answer.length; offset++) {
      const index = (fromIndex + offset) % answer.length;
      if (!answer[index]) {
        return index;
      }
    }
    return Math.min(fromIndex + 1, answer.length - 1);
  }

  function getPuzzleResult(level, puzzle) {
    return state.results[puzzleKey(puzzle)] || null;
  }

  function computeFeedback(secret, guess) {
    let exact = 0;
    const secretCounts = {};
    const guessCounts = {};
    for (let index = 0; index < guess.length; index++) {
      if (secret[index] === guess[index]) {
        exact++;
      } else {
        secretCounts[secret[index]] = (secretCounts[secret[index]] || 0) + 1;
        guessCounts[guess[index]] = (guessCounts[guess[index]] || 0) + 1;
      }
    }
    let misplaced = 0;
    Object.keys(guessCounts).forEach(function(digit) {
      misplaced += Math.min(guessCounts[digit], secretCounts[digit] || 0);
    });
    return {
      exact: exact,
      misplaced: misplaced,
    };
  }

  function countMatchingClues(puzzle, answer) {
    if (answer.length !== puzzle.codeLength) {
      return 0;
    }
    return puzzle.clues.filter(function(clue) {
      const result = computeFeedback(answer, clue.guess);
      return result.exact === clue.exact && result.misplaced === clue.misplaced;
    }).length;
  }

  function slotStates(puzzle, answer) {
    return answer.map(function(digit, index) {
      if (!digit) {
        return '';
      }
      if (puzzle.solution[index] === digit) {
        return 'exact';
      }
      if (puzzle.solution.indexOf(digit) !== -1) {
        return 'misplaced';
      }
      return 'wrong';
    });
  }

  function evaluatePuzzle(puzzle) {
    const answer = getPuzzleAnswer(puzzle);
    const answerText = answerString(puzzle);
    const complete = isComplete(puzzle);
    const duplicate = hasRepeatedDigits(puzzle);
    const clueMatches = complete ? countMatchingClues(puzzle, answerText) : 0;
    const feedback = complete ? computeFeedback(puzzle.solution, answerText) : {exact: 0, misplaced: 0};
    return {
      answer: answerText,
      filled: filledSlots(puzzle),
      total: puzzle.codeLength,
      complete: complete,
      duplicate: duplicate,
      clueMatches: clueMatches,
      totalClues: puzzle.clues.length,
      exact: feedback.exact,
      misplaced: feedback.misplaced,
      solved: complete && !duplicate && answerText === puzzle.solution,
      slotStates: complete ? slotStates(puzzle, answer) : [],
    };
  }

  function getProgress() {
    let solved = 0;
    let checked = 0;
    let filled = 0;
    let totalSlots = 0;
    let totalPuzzles = 0;
    state.gameData.levels.forEach(function(level) {
      level.puzzles.forEach(function(puzzle) {
        totalPuzzles++;
        filled += filledSlots(puzzle);
        totalSlots += puzzle.codeLength;
        const result = getPuzzleResult(level, puzzle);
        if (result) {
          checked++;
          if (result.solved) {
            solved++;
          }
        }
      });
    });
    return {
      solved: solved,
      checked: checked,
      filled: filled,
      totalSlots: totalSlots,
      totalPuzzles: totalPuzzles,
    };
  }

  function getLevelProgress(level) {
    let solved = 0;
    let checked = 0;
    let touched = 0;
    let filled = 0;
    let totalSlots = 0;
    level.puzzles.forEach(function(puzzle) {
      filled += filledSlots(puzzle);
      totalSlots += puzzle.codeLength;
      const result = getPuzzleResult(level, puzzle);
      if (result) {
        checked++;
        if (result.solved) {
          solved++;
        }
      }
      if (isTouched(puzzle)) {
        touched++;
      }
    });
    return {
      solved: solved,
      checked: checked,
      touched: touched,
      filled: filled,
      totalSlots: totalSlots,
      total: level.puzzles.length,
    };
  }

  function render() {
    if (!state.gameData) {
      return;
    }
    document.documentElement.lang = state.lang;
    if (activityActive) {
      document.title = msg('appTitle') + ' - Logic Games';
    }
    dom.appTitle.textContent = msg('appTitle');
    dom.resetButton.textContent = msg('reset');
    dom.saveButton.textContent = msg('save');
    dom.levelKicker.textContent = msg('levelKicker');
    dom.levelTitle.textContent = msg('levelTitle');
    dom.puzzleBackLabel.textContent = msg('puzzleBack');
    dom.puzzleKicker.textContent = msg('puzzleKicker');
    dom.gameBackLabel.textContent = msg('gameBack');
    dom.gameKicker.textContent = msg('gameKicker');
    dom.codeLabel.textContent = msg('codeLabel');
    dom.clueTitle.textContent = msg('clues');
    dom.guessHeader.textContent = msg('guess');
    dom.exactHeader.textContent = msg('exact');
    dom.misplacedHeader.textContent = msg('misplaced');
    dom.checkButton.textContent = msg('check');
    dom.clearPuzzleButton.textContent = msg('clearPuzzle');
    dom.eraseButton.textContent = msg('erase');
    dom.identityTitle.textContent = msg('identityTitle');
    dom.studentIdLabel.textContent = msg('studentId');
    dom.studentNameLabel.textContent = msg('fullName');
    dom.identityCancel.textContent = msg('cancel');
    dom.identityConfirm.textContent = msg('saveConfirm');
    dom.resultSave.textContent = msg('save');
    dom.resultContinue.textContent = msg('continue');
    renderLanguageToggle();
    renderProgressSummary();
    renderScreens();
    renderLevelScreen();
    if (state.currentLevel) {
      renderPuzzleScreen();
    }
    if (state.currentLevel && state.currentPuzzleId) {
      renderGameScreen();
    }
    notifyCombinedProgress();
  }

  function renderScreens() {
    dom.levelScreen.classList.toggle('is-active', state.screen === 'levels');
    dom.puzzleScreen.classList.toggle('is-active', state.screen === 'puzzles');
    dom.gameScreen.classList.toggle('is-active', state.screen === 'game');
  }

  function renderLanguageToggle() {
    dom.langToggle.innerHTML = '';
    SUPPORTED_LANGS.forEach(function(lang) {
      const btn = createEl('button', lang === state.lang ? 'is-active' : '', lang.toUpperCase());
      btn.type = 'button';
      btn.addEventListener('click', function() {
        setLang(lang);
      });
      dom.langToggle.appendChild(btn);
    });
  }

  function renderProgressSummary() {
    const progress = getProgress();
    dom.progressSummary.innerHTML = '';
    dom.progressSummary.appendChild(progressLine(
        msg('solvedProgress', {solved: progress.solved, total: progress.totalPuzzles}),
        percent(progress.solved, progress.totalPuzzles)));
  }

  function progressLine(label, value) {
    const line = createEl('div', 'progress-line');
    const text = createEl('span', '', label);
    const track = createEl('div', 'progress-track');
    const fill = createEl('div', 'progress-fill');
    fill.style.width = value + '%';
    track.appendChild(fill);
    line.append(text, track);
    return line;
  }

  function metric(label) {
    return createEl('span', 'metric', label);
  }

  function renderLevelScreen() {
    const progress = getProgress();
    dom.levelProgress.innerHTML = '';
    dom.levelProgress.appendChild(metric(msg('slotProgress', {
      filled: progress.filled,
      total: progress.totalSlots,
    })));
    dom.levelProgress.appendChild(metric(msg('checkedProgress', {
      checked: progress.checked,
      total: progress.totalPuzzles,
    })));

    dom.levelGrid.innerHTML = '';
    state.gameData.levels.forEach(function(level) {
      const levelProgress = getLevelProgress(level);
      const card = createEl('button', 'level-card');
      card.type = 'button';
      card.addEventListener('click', function() {
        state.currentLevel = level.level;
        state.currentPuzzleId = null;
        state.selectedSlot = 0;
        state.screen = 'puzzles';
        render();
      });

      const top = createEl('div', 'card-topline');
      top.appendChild(createEl('span', 'level-number', String(level.level)));
      top.appendChild(statusBadge(levelProgress.solved === levelProgress.total,
          levelProgress.checked > 0, levelProgress.touched > 0));

      const title = createEl('div', 'card-title');
      title.appendChild(createEl('strong', '',
          msg('levelLabel', {level: level.level}) + ': ' + t(level.name)));
      title.appendChild(createEl('span', '', msg('codeLength', {count: level.codeLength}) + ' - ' + t(level.summary)));

      const prog = smallProgress(msg('solvedProgress', {
        solved: levelProgress.solved,
        total: levelProgress.total,
      }), percent(levelProgress.solved, levelProgress.total));
      card.append(top, title, prog);
      dom.levelGrid.appendChild(card);
    });
  }

  function statusBadge(isSolved, isChecked, isTouched) {
    let label = msg('statusNew');
    let className = 'card-status';
    if (isSolved) {
      label = msg('statusSolved');
      className += ' is-solved';
    } else if (isChecked) {
      label = msg('statusChecked');
      className += ' is-checked';
    } else if (isTouched) {
      label = msg('statusOpen');
      className += ' is-active';
    }
    return createEl('span', className, label);
  }

  function smallProgress(label, value) {
    const wrap = createEl('div', 'small-progress');
    const text = createEl('span', '', label);
    const track = createEl('div', 'small-track');
    const fill = createEl('div');
    fill.style.width = value + '%';
    track.appendChild(fill);
    wrap.append(text, track);
    return wrap;
  }

  function renderPuzzleScreen() {
    const level = currentLevelData();
    if (!level) {
      return;
    }
    const levelProgress = getLevelProgress(level);
    dom.puzzleTitle.textContent = msg('levelLabel', {level: level.level}) + ': ' + t(level.name);
    dom.puzzleProgress.innerHTML = '';
    dom.puzzleProgress.appendChild(metric(msg('solvedProgress', {
      solved: levelProgress.solved,
      total: levelProgress.total,
    })));
    dom.puzzleProgress.appendChild(metric(msg('checkedProgress', {
      checked: levelProgress.checked,
      total: levelProgress.total,
    })));

    dom.puzzleGrid.innerHTML = '';
    level.puzzles.forEach(function(puzzle) {
      const result = getPuzzleResult(level, puzzle);
      const card = createEl('button', 'puzzle-card');
      card.type = 'button';
      card.addEventListener('click', function() {
        state.currentPuzzleId = puzzle.id;
        state.selectedSlot = firstEmptySlot(puzzle);
        state.screen = 'game';
        render();
      });

      const top = createEl('div', 'card-topline');
      top.appendChild(createEl('span', 'puzzle-number', String(puzzle.order)));
      top.appendChild(statusBadge(result && result.solved, !!result, isTouched(puzzle)));

      const title = createEl('div', 'card-title');
      title.appendChild(createEl('strong', '', msg('puzzleLabel', {order: puzzle.order})));
      title.appendChild(createEl('span', '',
          msg('codeLength', {count: puzzle.codeLength}) + ' - ' + msg('clueCount', {count: puzzle.clues.length})));

      const prog = smallProgress(msg('slotProgress', {
        filled: filledSlots(puzzle),
        total: puzzle.codeLength,
      }), percent(filledSlots(puzzle), puzzle.codeLength));
      card.append(top, title, prog);
      dom.puzzleGrid.appendChild(card);
    });
  }

  function renderGameScreen() {
    const level = currentLevelData();
    const puzzle = currentPuzzleData();
    if (!level || !puzzle) {
      return;
    }
    const evaluation = evaluatePuzzle(puzzle);
    const result = getPuzzleResult(level, puzzle);
    dom.gameTitle.textContent = msg('puzzleLabel', {order: puzzle.order});
    dom.gameMeta.textContent = msg('levelLabel', {level: level.level}) + ': ' +
      t(level.name) + ' - ' + msg('codeLength', {count: puzzle.codeLength}) +
      ' - ' + msg('clueCount', {count: puzzle.clues.length});

    dom.currentStats.innerHTML = '';
    dom.currentStats.appendChild(sideStat(msg('currentStatus'), statusText(result, evaluation)));
    dom.currentStats.appendChild(sideStat(msg('progressWord'), msg('slotProgress', {
      filled: evaluation.filled,
      total: evaluation.total,
    })));
    dom.currentStats.appendChild(sideStat(msg('clueMatch'), evaluation.complete ?
      msg('resultClues', {matches: evaluation.clueMatches, total: evaluation.totalClues}) : '-'));

    dom.checkButton.disabled = !evaluation.complete;
    dom.checkButton.title = evaluation.complete ? '' : msg('checkLocked');
    dom.checkButton.setAttribute('aria-disabled', String(!evaluation.complete));
    renderStatusLine(result, evaluation);
    renderCodeSlots(puzzle, evaluation);
    renderDigitPad(puzzle);
    renderLegend();
    renderClues(puzzle);
  }

  function statusText(result, evaluation) {
    if (result && result.solved) {
      return msg('statusSolved');
    }
    if (result) {
      return msg('statusChecked');
    }
    if (evaluation.filled > 0) {
      return msg('statusOpen');
    }
    return msg('statusNew');
  }

  function renderStatusLine(result, evaluation) {
    if (evaluation.duplicate) {
      dom.statusLine.textContent = msg('duplicateDigits');
    } else if (result) {
      dom.statusLine.textContent = msg('resultClues', {
        matches: result.clueMatches,
        total: result.totalClues,
      });
    } else {
      dom.statusLine.textContent = msg('slotProgress', {
        filled: evaluation.filled,
        total: evaluation.total,
      });
    }
  }

  function sideStat(label, value) {
    const stat = createEl('div', 'side-stat');
    stat.appendChild(createEl('span', '', label));
    stat.appendChild(createEl('strong', '', value));
    return stat;
  }

  function renderCodeSlots(puzzle, evaluation) {
    const answer = getPuzzleAnswer(puzzle);
    const repeated = repeatedIndexes(answer);
    const shouldShowFeedback = !!getPuzzleResult(currentLevelData(), puzzle) && evaluation.complete;
    dom.codeSlots.innerHTML = '';
    dom.codeSlots.style.setProperty('--slot-count', String(puzzle.codeLength));
    answer.forEach(function(value, index) {
      let className = 'code-slot';
      if (state.selectedSlot === index) {
        className += ' is-active';
      }
      if (repeated.has(index)) {
        className += ' is-duplicate';
      } else if (shouldShowFeedback && evaluation.slotStates[index]) {
        className += ' is-' + evaluation.slotStates[index];
      }
      const slot = createEl('button', className, value || '');
      slot.type = 'button';
      slot.setAttribute('aria-label', msg('slotLabel', {
        index: index + 1,
        value: value || msg('empty'),
      }));
      slot.addEventListener('click', function() {
        state.selectedSlot = index;
        renderGameScreen();
      });
      dom.codeSlots.appendChild(slot);
    });
  }

  function renderDigitPad(puzzle) {
    const answer = getPuzzleAnswer(puzzle);
    const activeValue = answer[state.selectedSlot] || '';
    dom.digitPad.innerHTML = '';
    dom.digitPad.setAttribute('aria-label', msg('digits'));
    (puzzle.digits || '0123456789').split('').forEach(function(digit) {
      const usedElsewhere = answer.some(function(value, index) {
        return value === digit && index !== state.selectedSlot;
      });
      const btn = createEl('button', digit === activeValue ? 'is-active' : '', digit);
      btn.type = 'button';
      btn.disabled = usedElsewhere;
      btn.addEventListener('click', function() {
        applyDigit(digit);
      });
      dom.digitPad.appendChild(btn);
    });
  }

  function renderLegend() {
    dom.feedbackLegend.innerHTML = '';
    dom.feedbackLegend.appendChild(legendItem('is-exact', msg('exact')));
    dom.feedbackLegend.appendChild(legendItem('is-misplaced', msg('misplaced')));
  }

  function legendItem(kind, label) {
    const item = createEl('span', 'legend-item');
    item.appendChild(createEl('span', 'legend-dot ' + kind));
    item.appendChild(createEl('span', '', label));
    return item;
  }

  function renderClues(puzzle) {
    dom.clueTableBody.innerHTML = '';
    puzzle.clues.forEach(function(clue) {
      const row = document.createElement('tr');
      const guessCell = document.createElement('td');
      guessCell.appendChild(renderGuessDigits(clue.guess));
      row.appendChild(guessCell);
      row.appendChild(renderFeedbackCell(clue.exact, 'is-exact'));
      row.appendChild(renderFeedbackCell(clue.misplaced, 'is-misplaced'));
      dom.clueTableBody.appendChild(row);
    });
  }

  function renderGuessDigits(guess) {
    const wrap = createEl('div', 'guess-digits');
    guess.split('').forEach(function(digit) {
      wrap.appendChild(createEl('span', 'guess-digit', digit));
    });
    return wrap;
  }

  function renderFeedbackCell(count, kind) {
    const cell = document.createElement('td');
    const wrap = createEl('span', 'feedback-count');
    wrap.appendChild(createEl('span', 'feedback-chip ' + kind, String(count)));
    cell.appendChild(wrap);
    return cell;
  }

  function checkCurrentPuzzle() {
    const puzzle = currentPuzzleData();
    if (!puzzle) {
      return;
    }
    const evaluation = evaluatePuzzle(puzzle);
    if (!evaluation.complete) {
      showToast(msg('checkLocked'));
      renderGameScreen();
      return;
    }
    const result = {
      checkedAt: new Date().toISOString(),
      answer: evaluation.answer,
      filled: evaluation.filled,
      total: evaluation.total,
      duplicateDigits: evaluation.duplicate,
      clueMatches: evaluation.clueMatches,
      totalClues: evaluation.totalClues,
      exact: evaluation.exact,
      misplaced: evaluation.misplaced,
      solved: evaluation.solved,
    };
    state.results[puzzleKey(puzzle)] = result;
    state.lastCheck = {
      puzzleId: puzzleKey(puzzle),
      answer: evaluation.answer,
    };
    writeJson('results', state.results);
    showResult(result);
    render();
  }

  function showResult(result) {
    dom.resultTitle.textContent = result.solved ? msg('resultSolved') : msg('resultKeep');
    dom.resultMessage.textContent = result.solved ? msg('resultSolvedMessage') :
      (result.duplicateDigits ? msg('resultDuplicateMessage') : msg('resultKeepMessage', {
        exact: result.exact,
        misplaced: result.misplaced,
      }));
    dom.resultDetails.innerHTML = '';
    dom.resultDetails.appendChild(resultDetail(msg('exact'), String(result.exact)));
    dom.resultDetails.appendChild(resultDetail(msg('misplaced'), String(result.misplaced)));
    dom.resultDetails.appendChild(resultDetail(msg('clueMatch'),
        msg('resultClues', {matches: result.clueMatches, total: result.totalClues})));
    dom.resultBarValue.style.width = percent(result.clueMatches, result.totalClues) + '%';
    dom.resultPanel.classList.add('is-open');
    dom.resultPanel.setAttribute('aria-hidden', 'false');
  }

  function resultDetail(label, value) {
    const item = createEl('div', 'result-detail');
    item.appendChild(createEl('span', '', label));
    item.appendChild(createEl('strong', '', value));
    return item;
  }

  function hideResult() {
    dom.resultPanel.classList.remove('is-open');
    dom.resultPanel.setAttribute('aria-hidden', 'true');
  }

  function clearCurrentPuzzle() {
    const puzzle = currentPuzzleData();
    if (!puzzle || !window.confirm(msg('clearConfirm'))) {
      return;
    }
    delete state.answers[puzzleKey(puzzle)];
    delete state.results[puzzleKey(puzzle)];
    state.lastCheck = null;
    writeJson('answers', state.answers);
    writeJson('results', state.results);
    state.selectedSlot = 0;
    render();
  }

  function moveSelection(delta) {
    if (state.screen !== 'game') {
      return;
    }
    const puzzle = currentPuzzleData();
    if (!puzzle) {
      return;
    }
    state.selectedSlot = Math.max(0, Math.min(puzzle.codeLength - 1, state.selectedSlot + delta));
    renderGameScreen();
  }

  function handleKeydown(event) {
    if (!activityActive) {
      return;
    }
    if (event.target && event.target.tagName === 'INPUT') {
      return;
    }
    if (state.screen !== 'game') {
      return;
    }
    if (/^[0-9]$/.test(event.key)) {
      applyDigit(event.key);
      event.preventDefault();
    } else if (event.key === 'Backspace' || event.key === 'Delete') {
      eraseSelectedSlot();
      event.preventDefault();
    } else if (event.key === 'ArrowLeft') {
      moveSelection(-1);
      event.preventDefault();
    } else if (event.key === 'ArrowRight') {
      moveSelection(1);
      event.preventDefault();
    }
  }

  function showIdentityDialog() {
    const identity = readIdentity();
    dom.studentId.value = identity.id;
    dom.studentName.value = identity.name;
    dom.identityError.hidden = true;
    dom.identityPanel.classList.add('is-open');
    dom.identityPanel.setAttribute('aria-hidden', 'false');
    window.setTimeout(function() {
      dom.studentId.focus();
    }, 0);
  }

  function hideIdentityDialog() {
    dom.identityPanel.classList.remove('is-open');
    dom.identityPanel.setAttribute('aria-hidden', 'true');
  }

  function readIdentity() {
    try {
      return {
        id: window.localStorage.getItem(storageKey('studentId')) || '',
        name: window.localStorage.getItem(storageKey('studentName')) || '',
      };
    } catch (e) {
      return {id: '', name: ''};
    }
  }

  function writeIdentity(id, name) {
    try {
      window.localStorage.setItem(storageKey('studentId'), id);
      window.localStorage.setItem(storageKey('studentName'), name);
    } catch (e) {
      // Ignore storage errors.
    }
  }

  function confirmIdentityAndSave() {
    const id = dom.studentId.value.trim();
    const name = dom.studentName.value.trim();
    if (!id || !name) {
      dom.identityError.textContent = msg('identityRequired');
      dom.identityError.hidden = false;
      return;
    }
    writeIdentity(id, name);
    hideIdentityDialog();
    exportWork(id, name);
  }

  function exportWork(studentId, fullName) {
    const payload = buildExportPayload(studentId, fullName);
    const safeId = (studentId || 'student').replace(/[^a-z0-9_-]+/gi, '-').replace(/^-+|-+$/g, '') || 'student';
    const filename = 'lab2-codebreaker-game1-' + safeId + '.json';
    const blob = new Blob([JSON.stringify(payload, null, 2)], {type: 'application/json'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.setTimeout(function() {
      URL.revokeObjectURL(url);
    }, 1000);
    showToast(msg('saved', {file: filename}));
  }

  function buildExportPayload(studentId, fullName) {
    const progress = getProgress();
    return {
      app: msg('fileApp'),
      version: 1,
      schema: state.gameData.schema,
      variantId: state.gameData.variantId || null,
      studentId: studentId,
      fullName: fullName,
      savedAt: new Date().toISOString(),
      language: state.lang,
      progress: {
        solvedPuzzles: progress.solved,
        checkedPuzzles: progress.checked,
        totalPuzzles: progress.totalPuzzles,
        filledDigits: progress.filled,
        totalDigits: progress.totalSlots,
      },
      levels: state.gameData.levels.map(function(level) {
        return {
          level: level.level,
          difficulty: level.difficulty,
          codeLength: level.codeLength,
          name: t(level.name),
          puzzles: level.puzzles.map(function(puzzle) {
            const evaluation = evaluatePuzzle(puzzle);
            return {
              id: puzzle.id,
              order: puzzle.order,
              codeLength: puzzle.codeLength,
              clues: puzzle.clues.map(function(clue) {
                return {
                  guess: clue.guess,
                  exact: clue.exact,
                  misplaced: clue.misplaced,
                };
              }),
              studentAnswer: evaluation.answer || null,
              answerSlots: getPuzzleAnswer(puzzle).slice(),
              result: state.results[puzzleKey(puzzle)] || {
                checkedAt: null,
                answer: evaluation.answer || null,
                filled: evaluation.filled,
                total: evaluation.total,
                duplicateDigits: evaluation.duplicate,
                clueMatches: evaluation.clueMatches,
                totalClues: evaluation.totalClues,
                exact: null,
                misplaced: null,
                solved: false,
              },
            };
          }),
        };
      }),
    };
  }

  function resetLocalData() {
    if (!window.confirm(msg('resetConfirm'))) {
      return;
    }
    state.answers = {};
    state.results = {};
    state.screen = 'levels';
    state.currentLevel = null;
    state.currentPuzzleId = null;
    state.selectedSlot = 0;
    state.lastCheck = null;
    ['answers', 'results', 'studentId', 'studentName'].forEach(function(key) {
      try {
        window.localStorage.removeItem(storageKey(key));
      } catch (e) {
        // Ignore storage errors.
      }
    });
    hideIdentityDialog();
    hideResult();
    render();
    showToast(msg('resetDone'));
  }

  let toastTimer = null;
  function showToast(text) {
    dom.toast.textContent = text;
    dom.toast.classList.add('is-visible');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function() {
      dom.toast.classList.remove('is-visible');
    }, 2600);
  }

  function showLoadError(error) {
    console.error(error);
    dom.levelGrid.innerHTML = '';
    dom.levelGrid.appendChild(createEl('div', 'load-error', msg('loadError')));
  }

  function wireEvents() {
    dom.homeButton.addEventListener('click', function() {
      state.screen = 'levels';
      state.currentLevel = null;
      state.currentPuzzleId = null;
      state.selectedSlot = 0;
      render();
    });
    dom.resetButton.addEventListener('click', resetLocalData);
    dom.saveButton.addEventListener('click', requestCombinedSave);
    dom.puzzleBackButton.addEventListener('click', function() {
      state.screen = 'levels';
      state.currentPuzzleId = null;
      state.selectedSlot = 0;
      render();
    });
    dom.gameBackButton.addEventListener('click', function() {
      state.screen = 'puzzles';
      state.currentPuzzleId = null;
      state.selectedSlot = 0;
      render();
    });
    dom.checkButton.addEventListener('click', checkCurrentPuzzle);
    dom.clearPuzzleButton.addEventListener('click', clearCurrentPuzzle);
    dom.eraseButton.addEventListener('click', eraseSelectedSlot);
    dom.identityCancel.addEventListener('click', hideIdentityDialog);
    dom.identityConfirm.addEventListener('click', confirmIdentityAndSave);
    dom.studentName.addEventListener('keydown', function(event) {
      if (event.key === 'Enter') {
        confirmIdentityAndSave();
      }
    });
    dom.resultClose.addEventListener('click', hideResult);
    dom.resultContinue.addEventListener('click', hideResult);
    dom.resultSave.addEventListener('click', requestCombinedSave);
    document.addEventListener('keydown', handleKeydown);
  }

  async function boot() {
    installActivityShell();
    initDom();
    wireEvents();
    document.documentElement.lang = state.lang;
    try {
      await loadGameData();
      render();
      registerCombinedActivity();
    } catch (error) {
      showLoadError(error);
    }
  }

  window.addEventListener('load', boot);
})();
