'use strict';

(function() {
  const ACTIVITY_ID = 'game2';
  const ACTIVITY_HOST_ID = 'combined-game2-host';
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
    style.textContent = template.css + '\n#saveButton, #langToggle, #progressSummary, .metric-strip, .small-progress { display: none !important; }' +
      '\n.optional-label { width: fit-content; padding: 4px 8px; border-radius: 999px; background: #fff2d2; color: #7c5b05 !important; font-weight: 900; }';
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
      filledCells: progress.filledCells, totalCells: progress.totalCells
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
      throw new Error('Invalid Sudoku progress');
    }
    const answers = {};
    const notes = {};
    const results = {};
    state.gameData.levels.forEach(function(level) {
      const savedLevel = payload.levels.find(function(item) { return item.level === level.level; });
      level.puzzles.forEach(function(puzzle) {
        const saved = savedLevel && Array.isArray(savedLevel.puzzles) && savedLevel.puzzles.find(function(item) {
          return item.id === puzzle.id;
        });
        if (!saved) { return; }
        const key = puzzleKey(puzzle);
        const cells = {};
        if (Array.isArray(saved.studentGrid) && saved.studentGrid.length === 9) {
          saved.studentGrid.forEach(function(row, rowIndex) {
            String(row).split('').forEach(function(value, colIndex) {
              const index = rowIndex * 9 + colIndex;
              if (!isGiven(puzzle, index) && /^[1-9]$/.test(value)) {
                cells[index] = value;
              }
            });
          });
        }
        if (Object.keys(cells).length) { answers[key] = cells; }
        if (saved.notes && typeof saved.notes === 'object') { notes[key] = saved.notes; }
        if (saved.result && saved.result.checkedAt) { results[key] = saved.result; }
      });
    });
    state.answers = answers;
    state.notes = notes;
    state.results = results;
    state.lastCheck = null;
    writeJson('answers', answers);
    writeJson('notes', notes);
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

  const STORAGE_PREFIX = 'lab2.combined.game2.sudokuLogicLab';
  const SUPPORTED_LANGS = ['en', 'vi'];

  const MSG = {
    en: {
      appTitle: 'Sudoku Logic Lab',
      levelKicker: 'Difficulty Selection',
      levelTitle: 'Choose a difficulty',
      puzzleKicker: 'Puzzle Selection',
      puzzleTitle: 'Choose a puzzle',
      puzzleBack: 'Difficulties',
      gameBack: 'Puzzles',
      gameKicker: 'Sudoku Puzzle',
      board: 'Board',
      tools: 'Tools',
      numbers: 'Numbers',
      save: 'Save work',
      reset: 'Reset',
      resetConfirm: 'Clear all local Sudoku entries, notes, progress, and saved student details?',
      resetDone: 'Progress reset',
      clearPuzzle: 'Clear entries',
      clearConfirm: 'Clear entries and notes for this puzzle?',
      check: 'Check puzzle',
      checkLocked: 'Fill all empty cells before checking.',
      notesOn: 'Notes on',
      notesOff: 'Notes',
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
      fillableProgress: '{filled}/{total} empty cells filled',
      progressWord: 'Progress',
      statusSolved: 'Solved',
      statusChecked: 'Checked',
      statusOpen: 'Open',
      statusNew: 'New',
      statusIncomplete: 'Incomplete',
      levelLabel: 'Level {level}',
      puzzleLabel: 'Puzzle {order}',
      givens: '{count} givens',
      currentStatus: 'Status',
      selectedNumber: 'Selected',
      conflicts: '{count} conflicts',
      noConflicts: 'No conflicts',
      resultSolved: 'Puzzle solved',
      resultKeep: 'Keep solving',
      resultSolvedMessage: 'Correct. This puzzle is complete.',
      resultKeepMessage: '{empty} empty, {wrong} wrong, {conflicts} conflict cells.',
      saved: 'Saved {file}',
      loadError: 'The Sudoku data could not be loaded. Reopen index.html from the combined game folder.',
      cellLabel: 'Row {row}, column {col}, {value}',
      empty: 'empty',
      fileApp: 'Sudoku Logic Lab',
      optionalNotGraded: 'Optional · not graded',
    },
    vi: {
      appTitle: 'Ph\u00f2ng luy\u1ec7n Sudoku',
      levelKicker: 'Ch\u1ecdn \u0111\u1ed9 kh\u00f3',
      levelTitle: 'Ch\u1ecdn m\u1ed9t \u0111\u1ed9 kh\u00f3',
      puzzleKicker: 'Ch\u1ecdn c\u00e2u \u0111\u1ed1',
      puzzleTitle: 'Ch\u1ecdn m\u1ed9t c\u00e2u \u0111\u1ed1',
      puzzleBack: '\u0110\u1ed9 kh\u00f3',
      gameBack: 'C\u00e2u \u0111\u1ed1',
      gameKicker: 'C\u00e2u \u0111\u1ed1 Sudoku',
      board: 'B\u1ea3ng',
      tools: 'C\u00f4ng c\u1ee5',
      numbers: 'S\u1ed1',
      save: 'L\u01b0u b\u00e0i l\u00e0m',
      reset: '\u0110\u1eb7t l\u1ea1i',
      resetConfirm: 'X\u00f3a to\u00e0n b\u1ed9 s\u1ed1 \u0111\u00e3 nh\u1eadp, ghi ch\u00fa, ti\u1ebfn tr\u00ecnh v\u00e0 th\u00f4ng tin sinh vi\u00ean?',
      resetDone: '\u0110\u00e3 \u0111\u1eb7t l\u1ea1i ti\u1ebfn tr\u00ecnh',
      clearPuzzle: 'X\u00f3a b\u00e0i n\u00e0y',
      clearConfirm: 'X\u00f3a s\u1ed1 \u0111\u00e3 nh\u1eadp v\u00e0 ghi ch\u00fa cho c\u00e2u \u0111\u1ed1 n\u00e0y?',
      check: 'Ki\u1ec3m tra',
      checkLocked: 'H\u00e3y \u0111i\u1ec1n t\u1ea5t c\u1ea3 \u00f4 tr\u1ed1ng tr\u01b0\u1edbc khi ki\u1ec3m tra.',
      notesOn: 'Ghi ch\u00fa b\u1eadt',
      notesOff: 'Ghi ch\u00fa',
      erase: 'X\u00f3a',
      continue: 'Ti\u1ebfp t\u1ee5c',
      cancel: 'H\u1ee7y',
      saveConfirm: 'L\u01b0u & t\u1ea3i v\u1ec1',
      identityTitle: 'Th\u00f4ng tin sinh vi\u00ean',
      studentId: 'M\u00e3 s\u1ed1 sinh vi\u00ean',
      fullName: 'H\u1ecd v\u00e0 t\u00ean',
      identityRequired: 'Vui l\u00f2ng nh\u1eadp M\u00e3 s\u1ed1 sinh vi\u00ean v\u00e0 H\u1ecd t\u00ean.',
      solvedProgress: '{solved}/{total} \u0111\u00e3 ho\u00e0n th\u00e0nh',
      checkedProgress: '{checked}/{total} \u0111\u00e3 ki\u1ec3m tra',
      fillableProgress: '{filled}/{total} \u00f4 tr\u1ed1ng \u0111\u00e3 \u0111i\u1ec1n',
      progressWord: 'Ti\u1ebfn tr\u00ecnh',
      statusSolved: 'Ho\u00e0n th\u00e0nh',
      statusChecked: '\u0110\u00e3 ki\u1ec3m tra',
      statusOpen: '\u0110ang l\u00e0m',
      statusNew: 'M\u1edbi',
      statusIncomplete: 'Ch\u01b0a xong',
      levelLabel: 'C\u1ea5p \u0111\u1ed9 {level}',
      puzzleLabel: 'C\u00e2u \u0111\u1ed1 {order}',
      givens: '{count} \u00f4 cho s\u1eb5n',
      currentStatus: 'Tr\u1ea1ng th\u00e1i',
      selectedNumber: 'S\u1ed1 \u0111ang ch\u1ecdn',
      conflicts: '{count} \u00f4 m\u00e2u thu\u1eabn',
      noConflicts: 'Kh\u00f4ng m\u00e2u thu\u1eabn',
      resultSolved: '\u0110\u00e3 gi\u1ea3i xong',
      resultKeep: 'Ti\u1ebfp t\u1ee5c gi\u1ea3i',
      resultSolvedMessage: 'Ch\u00ednh x\u00e1c. C\u00e2u \u0111\u1ed1 \u0111\u00e3 ho\u00e0n th\u00e0nh.',
      resultKeepMessage: '{empty} \u00f4 tr\u1ed1ng, {wrong} \u00f4 sai, {conflicts} \u00f4 m\u00e2u thu\u1eabn.',
      saved: '\u0110\u00e3 l\u01b0u {file}',
      loadError: 'Kh\u00f4ng t\u1ea3i \u0111\u01b0\u1ee3c d\u1eef li\u1ec7u Sudoku. H\u00e3y m\u1edf l\u1ea1i index.html trong th\u01b0 m\u1ee5c combined game.',
      cellLabel: 'H\u00e0ng {row}, c\u1ed9t {col}, {value}',
      empty: 'tr\u1ed1ng',
      fileApp: 'Sudoku Logic Lab',
      optionalNotGraded: 'Tùy chọn · không tính điểm',
    },
  };

  const dom = {};
  const state = {
    lang: getStoredLang(),
    screen: 'levels',
    gameData: null,
    currentLevel: null,
    currentPuzzleId: null,
    selectedCell: null,
    selectedNumber: 1,
    notesMode: false,
    answers: readJson('answers', {}),
    notes: readJson('notes', {}),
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
      'clearPuzzleButton', 'boardTitle', 'statusLine', 'sudokuBoard',
      'toolsTitle', 'numberPad', 'notesToggle', 'eraseButton',
      'identityPanel', 'identityTitle', 'studentIdLabel', 'studentNameLabel',
      'studentId', 'studentName', 'identityError', 'identityCancel',
      'identityConfirm', 'resultPanel', 'resultClose', 'resultTitle',
      'resultMessage', 'resultBarValue', 'resultSave', 'resultContinue',
      'toast',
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

  function puzzleCell(puzzle, index) {
    const row = Math.floor(index / 9);
    const col = index % 9;
    return puzzle.puzzle[row].charAt(col);
  }

  function solutionCell(puzzle, index) {
    const row = Math.floor(index / 9);
    const col = index % 9;
    return puzzle.solution[row].charAt(col);
  }

  function isGiven(puzzle, index) {
    return puzzleCell(puzzle, index) !== '.';
  }

  function getCellValue(puzzle, index) {
    if (isGiven(puzzle, index)) {
      return puzzleCell(puzzle, index);
    }
    const answers = state.answers[puzzleKey(puzzle)] || {};
    return answers[index] || '';
  }

  function getPuzzleAnswers(puzzle) {
    const key = puzzleKey(puzzle);
    if (!state.answers[key]) {
      state.answers[key] = {};
    }
    return state.answers[key];
  }

  function getPuzzleNotes(puzzle) {
    const key = puzzleKey(puzzle);
    if (!state.notes[key]) {
      state.notes[key] = {};
    }
    return state.notes[key];
  }

  function getPuzzleResult(level, puzzle) {
    return state.results[puzzleKey(puzzle)] || null;
  }

  function invalidateResult(puzzle) {
    delete state.results[puzzleKey(puzzle)];
    writeJson('results', state.results);
    if (state.lastCheck && state.lastCheck.puzzleId === puzzleKey(puzzle)) {
      state.lastCheck = null;
    }
  }

  function setCellValue(puzzle, index, value) {
    if (isGiven(puzzle, index)) {
      return;
    }
    const answers = getPuzzleAnswers(puzzle);
    const notes = getPuzzleNotes(puzzle);
    if (value) {
      answers[index] = value;
      delete notes[index];
    } else {
      delete answers[index];
    }
    invalidateResult(puzzle);
    writeJson('answers', state.answers);
    writeJson('notes', state.notes);
  }

  function toggleNoteValue(puzzle, index, value) {
    if (isGiven(puzzle, index) || getCellValue(puzzle, index)) {
      return;
    }
    const notes = getPuzzleNotes(puzzle);
    const current = new Set((notes[index] || '').split('').filter(Boolean));
    if (current.has(value)) {
      current.delete(value);
    } else {
      current.add(value);
    }
    const next = Array.from(current).sort().join('');
    if (next) {
      notes[index] = next;
    } else {
      delete notes[index];
    }
    invalidateResult(puzzle);
    writeJson('notes', state.notes);
  }

  function eraseSelectedCell() {
    const puzzle = currentPuzzleData();
    if (!puzzle || state.selectedCell === null || isGiven(puzzle, state.selectedCell)) {
      return;
    }
    const notes = getPuzzleNotes(puzzle);
    delete notes[state.selectedCell];
    setCellValue(puzzle, state.selectedCell, '');
    writeJson('notes', state.notes);
    renderGameScreen();
  }

  function applyNumber(value) {
    const puzzle = currentPuzzleData();
    if (!puzzle || state.selectedCell === null || isGiven(puzzle, state.selectedCell)) {
      return;
    }
    if (state.notesMode) {
      toggleNoteValue(puzzle, state.selectedCell, value);
    } else {
      setCellValue(puzzle, state.selectedCell, value);
    }
    renderGameScreen();
  }

  function countFillableCells(puzzle) {
    let total = 0;
    for (let index = 0; index < 81; index++) {
      if (!isGiven(puzzle, index)) {
        total++;
      }
    }
    return total;
  }

  function countStudentFilledCells(puzzle) {
    let filled = 0;
    for (let index = 0; index < 81; index++) {
      if (!isGiven(puzzle, index) && getCellValue(puzzle, index)) {
        filled++;
      }
    }
    return filled;
  }

  function getFillableProgress(puzzle) {
    const total = countFillableCells(puzzle);
    const filled = countStudentFilledCells(puzzle);
    return {
      filled: filled,
      total: total,
      empty: total - filled,
    };
  }

  function isPuzzleTouched(puzzle) {
    const key = puzzleKey(puzzle);
    return !!(state.answers[key] && Object.keys(state.answers[key]).length) ||
      !!(state.notes[key] && Object.keys(state.notes[key]).length);
  }

  function getProgress() {
    let filledCells = 0;
    let totalCells = 0;
    let totalPuzzles = 0;
    let solved = 0;
    let checked = 0;
    state.gameData.levels.forEach(function(level) {
      if (level.level === 3) {
        return;
      }
      level.puzzles.forEach(function(puzzle) {
        const fillable = getFillableProgress(puzzle);
        filledCells += fillable.filled;
        totalCells += fillable.total;
        totalPuzzles++;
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
      filledCells: filledCells,
      totalCells: totalCells,
      solved: solved,
      checked: checked,
      totalPuzzles: totalPuzzles,
    };
  }

  function getLevelProgress(level) {
    let filledCells = 0;
    let totalCells = 0;
    let solved = 0;
    let checked = 0;
    let touched = 0;
    level.puzzles.forEach(function(puzzle) {
      const fillable = getFillableProgress(puzzle);
      filledCells += fillable.filled;
      totalCells += fillable.total;
      const result = getPuzzleResult(level, puzzle);
      if (result) {
        checked++;
        if (result.solved) {
          solved++;
        }
      }
      if (isPuzzleTouched(puzzle)) {
        touched++;
      }
    });
    return {
      filledCells: filledCells,
      totalCells: totalCells,
      solved: solved,
      checked: checked,
      touched: touched,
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
    dom.boardTitle.textContent = msg('board');
    dom.toolsTitle.textContent = msg('tools');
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
    dom.levelProgress.appendChild(metric(msg('fillableProgress', {
      filled: progress.filledCells,
      total: progress.totalCells,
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
        state.selectedCell = null;
        state.screen = 'puzzles';
        render();
      });

      const top = createEl('div', 'card-topline');
      top.appendChild(createEl('span', 'level-number', String(level.level)));
      top.appendChild(statusBadge(levelProgress.solved === levelProgress.total,
          levelProgress.checked > 0, levelProgress.touched > 0));

      const title = createEl('div', 'card-title');
      title.appendChild(createEl('strong', '', msg('levelLabel', {level: level.level}) + ': ' + t(level.name)));
      title.appendChild(createEl('span', '', t(level.summary)));
      if (level.level === 3) {
        title.appendChild(createEl('span', 'optional-label', msg('optionalNotGraded')));
      }

      const prog = smallProgress(msg('fillableProgress', {
        filled: levelProgress.filledCells,
        total: levelProgress.totalCells,
      }), percent(levelProgress.filledCells, levelProgress.totalCells));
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
    wrap.appendChild(createEl('span', '', label));
    const track = createEl('div', 'small-track');
    const fill = createEl('div');
    fill.style.width = value + '%';
    track.appendChild(fill);
    wrap.appendChild(track);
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
    dom.puzzleProgress.appendChild(metric(msg('fillableProgress', {
      filled: levelProgress.filledCells,
      total: levelProgress.totalCells,
    })));
    dom.puzzleProgress.appendChild(metric(msg('checkedProgress', {
      checked: levelProgress.checked,
      total: levelProgress.total,
    })));

    dom.puzzleGrid.innerHTML = '';
    level.puzzles.forEach(function(puzzle) {
      const result = getPuzzleResult(level, puzzle);
      const fillable = getFillableProgress(puzzle);
      const card = createEl('button', 'puzzle-card');
      card.type = 'button';
      card.addEventListener('click', function() {
        state.currentPuzzleId = puzzle.id;
        state.selectedCell = firstEditableCell(puzzle);
        state.screen = 'game';
        render();
      });

      const top = createEl('div', 'card-topline');
      top.appendChild(createEl('span', 'puzzle-number', String(puzzle.order)));
      top.appendChild(statusBadge(result && result.solved, !!result, isPuzzleTouched(puzzle)));

      const title = createEl('div', 'card-title');
      title.appendChild(createEl('strong', '', msg('puzzleLabel', {order: puzzle.order})));
      title.appendChild(createEl('span', '', msg('givens', {count: puzzle.givens})));

      const prog = smallProgress(msg('fillableProgress', {
        filled: fillable.filled,
        total: fillable.total,
      }), percent(fillable.filled, fillable.total));
      card.append(top, title, prog);
      dom.puzzleGrid.appendChild(card);
    });
  }

  function firstEditableCell(puzzle) {
    for (let index = 0; index < 81; index++) {
      if (!isGiven(puzzle, index)) {
        return index;
      }
    }
    return 0;
  }

  function shouldShowLiveFeedback(level) {
    return level && level.difficulty === 'easy';
  }

  function renderGameScreen() {
    const level = currentLevelData();
    const puzzle = currentPuzzleData();
    if (!level || !puzzle) {
      return;
    }
    const result = getPuzzleResult(level, puzzle);
    const evaluation = evaluatePuzzle(puzzle);
    const canCheck = evaluation.empty === 0;
    const showLiveFeedback = shouldShowLiveFeedback(level);
    dom.gameTitle.textContent = msg('puzzleLabel', {order: puzzle.order});
    dom.gameMeta.textContent = msg('levelLabel', {level: level.level}) + ': ' +
      t(level.name) + ' - ' + msg('givens', {count: puzzle.givens});

    dom.currentStats.innerHTML = '';
    dom.currentStats.appendChild(sideStat(msg('currentStatus'), statusText(result, evaluation)));
    dom.currentStats.appendChild(sideStat(msg('progressWord'), msg('fillableProgress', {
      filled: evaluation.userFilled,
      total: evaluation.totalFillable,
    })));
    dom.currentStats.appendChild(sideStat(msg('selectedNumber'), String(state.selectedNumber)));
    dom.checkButton.disabled = !canCheck;
    dom.checkButton.title = canCheck ? '' : msg('checkLocked');
    dom.checkButton.setAttribute('aria-disabled', String(!canCheck));

    dom.notesToggle.textContent = state.notesMode ? msg('notesOn') : msg('notesOff');
    dom.notesToggle.classList.toggle('is-active', state.notesMode);
    dom.notesToggle.setAttribute('aria-pressed', String(state.notesMode));
    renderStatusLine(evaluation, showLiveFeedback);
    renderBoard(puzzle, evaluation, showLiveFeedback);
    renderNumberPad();
  }

  function statusText(result, evaluation) {
    if (result && result.solved) {
      return msg('statusSolved');
    }
    if (result) {
      return msg('statusChecked');
    }
    if (evaluation.userFilled > 0) {
      return msg('statusOpen');
    }
    return msg('statusNew');
  }

  function renderStatusLine(evaluation, showLiveFeedback) {
    if (showLiveFeedback && evaluation.conflictCells.length) {
      dom.statusLine.textContent = msg('conflicts', {count: evaluation.conflictCells.length});
    } else {
      dom.statusLine.textContent = msg('fillableProgress', {
        filled: evaluation.userFilled,
        total: evaluation.totalFillable,
      });
    }
  }

  function sideStat(label, value) {
    const stat = createEl('div', 'side-stat');
    stat.appendChild(createEl('span', '', label));
    stat.appendChild(createEl('strong', '', value));
    return stat;
  }

  function renderBoard(puzzle, evaluation, showLiveFeedback) {
    const selected = state.selectedCell;
    const selectedValue = selected === null ? '' : getCellValue(puzzle, selected);
    const compareValue = selectedValue || String(state.selectedNumber);
    const conflictSet = showLiveFeedback ? new Set(evaluation.conflictCells) : new Set();
    const wrongSet = new Set(state.lastCheck && state.lastCheck.puzzleId === puzzleKey(puzzle) ?
      state.lastCheck.wrongCells : []);
    const notes = getPuzzleNotes(puzzle);
    dom.sudokuBoard.innerHTML = '';
    dom.sudokuBoard.setAttribute('aria-label', msg('board'));

    for (let index = 0; index < 81; index++) {
      const row = Math.floor(index / 9);
      const col = index % 9;
      const value = getCellValue(puzzle, index);
      let className = 'sudoku-cell';
      if (isGiven(puzzle, index)) {
        className += ' is-given';
      } else if (value) {
        className += ' is-user';
      }
      if (selected === index) {
        className += ' is-selected';
      } else if (selected !== null && isPeer(selected, index)) {
        className += ' is-peer';
      }
      if (compareValue && value === compareValue) {
        className += ' is-same-number';
      }
      if (conflictSet.has(index)) {
        className += ' is-conflict';
      }
      if (wrongSet.has(index)) {
        className += ' is-wrong';
      }
      if (col === 2 || col === 5) {
        className += ' thick-right';
      }
      if (row === 2 || row === 5) {
        className += ' thick-bottom';
      }

      const cell = createEl('button', className);
      cell.type = 'button';
      cell.setAttribute('role', 'gridcell');
      cell.setAttribute('aria-label', msg('cellLabel', {
        row: row + 1,
        col: col + 1,
        value: value || msg('empty'),
      }));
      cell.addEventListener('click', function() {
        state.selectedCell = index;
        renderGameScreen();
      });
      if (value) {
        cell.textContent = value;
      } else if (notes[index]) {
        cell.appendChild(renderNotes(notes[index]));
      }
      dom.sudokuBoard.appendChild(cell);
    }
  }

  function renderNotes(noteString) {
    const grid = createEl('span', 'notes-grid');
    const notes = new Set(noteString.split(''));
    for (let n = 1; n <= 9; n++) {
      grid.appendChild(createEl('span', '', notes.has(String(n)) ? String(n) : ''));
    }
    return grid;
  }

  function renderNumberPad() {
    dom.numberPad.innerHTML = '';
    dom.numberPad.setAttribute('aria-label', msg('numbers'));
    for (let n = 1; n <= 9; n++) {
      const value = String(n);
      const btn = createEl('button', value === String(state.selectedNumber) ? 'is-active' : '', value);
      btn.type = 'button';
      btn.addEventListener('click', function() {
        state.selectedNumber = n;
        if (state.selectedCell !== null) {
          applyNumber(value);
        } else {
          renderGameScreen();
        }
      });
      dom.numberPad.appendChild(btn);
    }
  }

  function isPeer(left, right) {
    const leftRow = Math.floor(left / 9);
    const leftCol = left % 9;
    const rightRow = Math.floor(right / 9);
    const rightCol = right % 9;
    return leftRow === rightRow ||
      leftCol === rightCol ||
      (Math.floor(leftRow / 3) === Math.floor(rightRow / 3) &&
        Math.floor(leftCol / 3) === Math.floor(rightCol / 3));
  }

  function findConflictCells(puzzle) {
    const conflicts = new Set();
    const units = [];
    for (let r = 0; r < 9; r++) {
      units.push(Array.from({length: 9}, function(_, c) {
        return r * 9 + c;
      }));
    }
    for (let c = 0; c < 9; c++) {
      units.push(Array.from({length: 9}, function(_, r) {
        return r * 9 + c;
      }));
    }
    for (let br = 0; br < 3; br++) {
      for (let bc = 0; bc < 3; bc++) {
        const unit = [];
        for (let r = 0; r < 3; r++) {
          for (let c = 0; c < 3; c++) {
            unit.push((br * 3 + r) * 9 + (bc * 3 + c));
          }
        }
        units.push(unit);
      }
    }

    units.forEach(function(unit) {
      const seen = {};
      unit.forEach(function(index) {
        const value = getCellValue(puzzle, index);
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
            conflicts.add(index);
          });
        }
      });
    });
    return Array.from(conflicts);
  }

  function evaluatePuzzle(puzzle) {
    let filled = 0;
    let givens = 0;
    let userFilled = 0;
    let totalFillable = 0;
    const wrongCells = [];
    for (let index = 0; index < 81; index++) {
      if (isGiven(puzzle, index)) {
        givens++;
      } else {
        totalFillable++;
      }
      const value = getCellValue(puzzle, index);
      if (value) {
        filled++;
        if (!isGiven(puzzle, index)) {
          userFilled++;
        }
        if (!isGiven(puzzle, index) && value !== solutionCell(puzzle, index)) {
          wrongCells.push(index);
        }
      }
    }
    const conflictCells = findConflictCells(puzzle);
    return {
      filled: filled,
      givens: givens,
      userFilled: userFilled,
      totalFillable: totalFillable,
      empty: totalFillable - userFilled,
      wrongCells: wrongCells,
      conflictCells: conflictCells,
      solved: userFilled === totalFillable && wrongCells.length === 0,
    };
  }

  function checkCurrentPuzzle() {
    const puzzle = currentPuzzleData();
    if (!puzzle) {
      return;
    }
    const evaluation = evaluatePuzzle(puzzle);
    if (evaluation.empty > 0) {
      showToast(msg('checkLocked'));
      renderGameScreen();
      return;
    }
    const solved = evaluation.solved;
    const result = {
      checkedAt: new Date().toISOString(),
      filled: evaluation.userFilled,
      totalFillable: evaluation.totalFillable,
      empty: evaluation.empty,
      wrong: evaluation.wrongCells.length,
      conflicts: evaluation.conflictCells.length,
      solved: solved,
    };
    state.results[puzzleKey(puzzle)] = result;
    state.lastCheck = {
      puzzleId: puzzleKey(puzzle),
      wrongCells: evaluation.wrongCells.slice(),
    };
    writeJson('results', state.results);
    showResult(result);
    render();
  }

  function showResult(result) {
    dom.resultTitle.textContent = result.solved ? msg('resultSolved') : msg('resultKeep');
    dom.resultMessage.textContent = result.solved ? msg('resultSolvedMessage') : msg('resultKeepMessage', {
      empty: result.empty,
      wrong: result.wrong,
      conflicts: result.conflicts,
    });
    dom.resultBarValue.style.width = percent(
        Math.max(0, result.filled - result.wrong), result.totalFillable) + '%';
    dom.resultPanel.classList.add('is-open');
    dom.resultPanel.setAttribute('aria-hidden', 'false');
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
    delete state.notes[puzzleKey(puzzle)];
    delete state.results[puzzleKey(puzzle)];
    state.lastCheck = null;
    writeJson('answers', state.answers);
    writeJson('notes', state.notes);
    writeJson('results', state.results);
    render();
  }

  function moveSelection(deltaRow, deltaCol) {
    if (state.screen !== 'game') {
      return;
    }
    const puzzle = currentPuzzleData();
    if (!puzzle) {
      return;
    }
    let row = state.selectedCell === null ? 0 : Math.floor(state.selectedCell / 9);
    let col = state.selectedCell === null ? 0 : state.selectedCell % 9;
    row = Math.max(0, Math.min(8, row + deltaRow));
    col = Math.max(0, Math.min(8, col + deltaCol));
    state.selectedCell = row * 9 + col;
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
    if (/^[1-9]$/.test(event.key)) {
      state.selectedNumber = Number(event.key);
      applyNumber(event.key);
      event.preventDefault();
    } else if (event.key === 'Backspace' || event.key === 'Delete') {
      eraseSelectedCell();
      event.preventDefault();
    } else if (event.key === 'ArrowUp') {
      moveSelection(-1, 0);
      event.preventDefault();
    } else if (event.key === 'ArrowDown') {
      moveSelection(1, 0);
      event.preventDefault();
    } else if (event.key === 'ArrowLeft') {
      moveSelection(0, -1);
      event.preventDefault();
    } else if (event.key === 'ArrowRight') {
      moveSelection(0, 1);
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
    const filename = 'lab2-sudoku-game2-' + safeId + '.json';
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
      studentId: studentId,
      fullName: fullName,
      savedAt: new Date().toISOString(),
      language: state.lang,
      progress: {
        filledCells: progress.filledCells,
        totalCells: progress.totalCells,
        solvedPuzzles: progress.solved,
        checkedPuzzles: progress.checked,
        totalPuzzles: progress.totalPuzzles,
      },
      levels: state.gameData.levels.map(function(level) {
        return {
          level: level.level,
          difficulty: level.difficulty,
          name: level.name.en,
          puzzles: level.puzzles.map(function(puzzle) {
            const evaluation = evaluatePuzzle(puzzle);
            return {
              id: puzzle.id,
              order: puzzle.order,
              givens: puzzle.givens,
              puzzle: puzzle.puzzle.slice(),
              studentGrid: buildStudentGrid(puzzle),
              notes: Object.assign({}, state.notes[puzzleKey(puzzle)] || {}),
              result: state.results[puzzleKey(puzzle)] || {
                checkedAt: null,
                filled: evaluation.userFilled,
                totalFillable: evaluation.totalFillable,
                empty: evaluation.empty,
                wrong: evaluation.wrongCells.length,
                conflicts: evaluation.conflictCells.length,
                solved: false,
              },
            };
          }),
        };
      }),
    };
  }

  function buildStudentGrid(puzzle) {
    const rows = [];
    for (let row = 0; row < 9; row++) {
      let value = '';
      for (let col = 0; col < 9; col++) {
        value += getCellValue(puzzle, row * 9 + col) || '.';
      }
      rows.push(value);
    }
    return rows;
  }

  function resetLocalData() {
    if (!window.confirm(msg('resetConfirm'))) {
      return;
    }
    state.answers = {};
    state.notes = {};
    state.results = {};
    state.screen = 'levels';
    state.currentLevel = null;
    state.currentPuzzleId = null;
    state.selectedCell = null;
    state.selectedNumber = 1;
    state.notesMode = false;
    state.lastCheck = null;
    ['answers', 'notes', 'results', 'hints', 'studentId', 'studentName'].forEach(function(key) {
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
      state.selectedCell = null;
      render();
    });
    dom.resetButton.addEventListener('click', resetLocalData);
    dom.saveButton.addEventListener('click', requestCombinedSave);
    dom.puzzleBackButton.addEventListener('click', function() {
      state.screen = 'levels';
      state.currentPuzzleId = null;
      state.selectedCell = null;
      render();
    });
    dom.gameBackButton.addEventListener('click', function() {
      state.screen = 'puzzles';
      state.currentPuzzleId = null;
      state.selectedCell = null;
      render();
    });
    dom.checkButton.addEventListener('click', checkCurrentPuzzle);
    dom.clearPuzzleButton.addEventListener('click', clearCurrentPuzzle);
    dom.notesToggle.addEventListener('click', function() {
      state.notesMode = !state.notesMode;
      renderGameScreen();
    });
    dom.eraseButton.addEventListener('click', eraseSelectedCell);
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
