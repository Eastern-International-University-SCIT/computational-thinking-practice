'use strict';

(function() {
  const ACTIVITY_ID = 'game3';
  const ACTIVITY_HOST_ID = 'combined-game3-host';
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
    const total = progress.topicsTotal;
    return {
      solved: progress.solved,
      checked: progress.checked,
      total: total,
      percentSolved: percent(progress.solved, total),
      factsOpened: progress.factsOpened, totalFacts: progress.factsTotal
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
      throw new Error('Invalid Truth Detectives progress');
    }
    const answers = {};
    const openedFacts = {};
    const results = {};
    payload.levels.forEach(function(level) {
      if (!Array.isArray(level.topics)) { return; }
      level.topics.forEach(function(topic) {
        if (TOPICS.indexOf(topic.topic) === -1) { return; }
        (topic.statements || []).forEach(function(statement) {
          if (statement.selectedFalse) {
            answers[statementKey(level.level, topic.topic, statement.id)] = true;
          }
        });
        (topic.scenarios || []).forEach(function(scenario) {
          (scenario.facts || []).forEach(function(fact) {
            if (fact.opened) {
              openedFacts[factKey(level.level, topic.topic, scenario.scenario, fact.id)] = true;
            }
          });
        });
        if (topic.result && topic.result.checkedAt) {
          results[topicKey(level.level, topic.topic)] = topic.result;
        }
      });
    });
    state.answers = answers;
    state.openedFacts = openedFacts;
    state.results = results;
    state.statementOrders = {};
    writeJson('answers', answers);
    writeJson('openedFacts', openedFacts);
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

  const STORAGE_PREFIX = 'lab2.combined.game3.truthDetectives';
  const TOPICS = ['school', 'work', 'environment', 'business'];
  const SUPPORTED_LANGS = ['en', 'vi'];
  const TOPIC_META = {
    school: {order: 1, icon: 'S', label: {en: 'School', vi: 'Trường học'}},
    work: {order: 2, icon: 'W', label: {en: 'Work', vi: 'Công việc'}},
    environment: {order: 3, icon: 'E', label: {en: 'Environment', vi: 'Môi trường'}},
    business: {order: 4, icon: 'B', label: {en: 'Business', vi: 'Kinh doanh'}},
  };
  const FEMALE_NAMES = new Set(['Chau', 'Ha', 'Huong', 'Lan', 'Mai', 'Ngoc', 'Thao', 'Yen']);
  const MALE_NAMES = new Set(['An', 'Binh', 'Duc', 'Huy', 'Kien', 'Minh', 'Phong', 'Tung']);

  const MSG = {
    en: {
      appTitle: 'Truth Detectives',
      levelKicker: 'Level Selection',
      levelTitle: 'Choose a level',
      topicKicker: 'Topic Selection',
      topicTitle: 'Choose a topic',
      puzzleKicker: 'Puzzle',
      levels: 'Levels',
      topics: 'Topics',
      facts: 'Facts',
      statements: 'Statements',
      save: 'Save answers',
      reset: 'Reset',
      resetConfirm: 'Clear all local answers, progress, and saved student details for this game?',
      resetDone: 'Progress reset',
      check: 'Check puzzle',
      continue: 'Continue',
      cancel: 'Cancel',
      saveConfirm: 'Save & download',
      identityTitle: 'Student details',
      studentId: 'Student ID',
      fullName: 'Full name',
      identityRequired: 'Please enter both Student ID and full name.',
      solvedProgress: '{solved}/{total} solved',
      checkedProgress: '{checked}/{total} checked',
      progressWord: 'Progress',
      statusSolved: 'Solved',
      statusChecked: 'Checked',
      statusOpen: 'Open',
      statusNew: 'New',
      levelLabel: 'Level {level}',
      topicPuzzle: 'Puzzle {order}: {topic}',
      scenario: 'Scenario {n}',
      envelopeClosed: 'Open fact {n}',
      openAllFacts: 'Open all facts',
      allFactsOpened: 'All facts open',
      factLabel: 'Fact {n}',
      statementPrompt: 'Select a person to read the statement.',
      markFalse: 'Mark as lying',
      markedFalse: 'Selected as false',
      notMarked: 'Mark false',
      checkLocked: 'Select exactly {needed} false statements to check.',
      resultSolved: 'Puzzle solved',
      resultKeep: 'Keep investigating',
      resultSolvedMessage: 'Puzzle solved.',
      resultKeepMessage: 'Puzzle not solved yet.',
      saved: 'Saved {file}',
      loadError: 'The game data could not be loaded. Reopen index.html from the combined game folder.',
      currentScore: 'Status',
      selectedFalse: 'Selected false',
      noScore: 'Not checked',
      fileApp: 'Truth Detectives',
      optionalNotGraded: 'Optional · not graded',
    },
    vi: {
      appTitle: 'Thám tử Sự thật',
      levelKicker: 'Chọn cấp độ',
      levelTitle: 'Chọn một cấp độ',
      topicKicker: 'Chọn chủ đề',
      topicTitle: 'Chọn một chủ đề',
      puzzleKicker: 'Câu đố',
      levels: 'Cấp độ',
      topics: 'Chủ đề',
      facts: 'Dữ kiện',
      statements: 'Phát biểu',
      save: 'Lưu bài làm',
      reset: 'Đặt lại',
      resetConfirm: 'Xóa toàn bộ đáp án, tiến trình và thông tin sinh viên đã lưu cho game này?',
      resetDone: 'Đã đặt lại tiến trình',
      check: 'Kiểm tra câu đố',
      continue: 'Tiếp tục',
      cancel: 'Hủy',
      saveConfirm: 'Lưu & tải về',
      identityTitle: 'Thông tin sinh viên',
      studentId: 'Mã số sinh viên',
      fullName: 'Họ và tên',
      identityRequired: 'Vui lòng nhập Mã số sinh viên và Họ tên.',
      solvedProgress: '{solved}/{total} đã hoàn thành',
      checkedProgress: '{checked}/{total} đã kiểm tra',
      progressWord: 'Tiến trình',
      statusSolved: 'Hoàn thành',
      statusChecked: 'Đã kiểm tra',
      statusOpen: 'Đang làm',
      statusNew: 'Mới',
      levelLabel: 'Cấp độ {level}',
      topicPuzzle: 'Câu đố {order}: {topic}',
      scenario: 'Tình huống {n}',
      envelopeClosed: 'Mở dữ kiện {n}',
      openAllFacts: 'Mở tất cả dữ kiện',
      allFactsOpened: 'Đã mở tất cả dữ kiện',
      factLabel: 'Dữ kiện {n}',
      statementPrompt: 'Chọn một người để đọc phát biểu.',
      markFalse: 'Đánh dấu nói sai',
      markedFalse: 'Đã chọn là sai',
      notMarked: 'Chọn sai',
      checkLocked: 'Chọn đúng {needed} phát biểu sai để kiểm tra.',
      resultSolved: 'Đã giải xong',
      resultKeep: 'Tiếp tục suy luận',
      resultSolvedMessage: 'Câu đố đã hoàn thành.',
      resultKeepMessage: 'Câu đố chưa hoàn thành.',
      saved: 'Đã lưu {file}',
      loadError: 'Không tải được dữ liệu game. Hãy mở lại index.html trong thư mục combined game.',
      currentScore: 'Trạng thái',
      selectedFalse: 'Đã chọn sai',
      noScore: 'Chưa kiểm tra',
      fileApp: 'Truth Detectives',
      optionalNotGraded: 'Tùy chọn · không tính điểm',
    },
  };

  const dom = {};
  const state = {
    lang: getStoredLang(),
    screen: 'levels',
    gameData: null,
    currentLevel: null,
    currentTopic: null,
    activeTab: 'facts',
    activeScenario: 0,
    activeStatementKey: null,
    answers: readJson('answers', {}),
    openedFacts: readJson('openedFacts', {}),
    results: readJson('results', {}),
    statementOrders: {},
  };

  function initDom() {
    [
      'homeButton', 'appTitle', 'progressSummary', 'resetButton', 'saveButton',
      'langToggle', 'levelScreen', 'topicScreen', 'gameScreen', 'levelKicker',
      'levelTitle', 'levelProgress', 'levelGrid', 'topicBackButton',
      'topicBackLabel', 'topicKicker', 'topicTitle', 'topicProgress',
      'topicGrid', 'gameBackButton', 'gameBackLabel', 'gameKicker',
      'gameTitle', 'gameMeta', 'topicDescription', 'currentStats', 'checkButton',
      'statementsPanelTitle', 'factsPanelTitle', 'scenarioTabs', 'factsGrid', 'activeSpeech',
      'peopleGrid', 'identityPanel', 'identityTitle', 'studentIdLabel',
      'studentNameLabel', 'studentId', 'studentName', 'identityError',
      'identityCancel', 'identityConfirm', 'resultPanel', 'resultClose',
      'resultTitle', 'resultMessage', 'resultBarValue', 'resultSave',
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

  function shuffled(items) {
    const copy = items.slice();
    for (let index = copy.length - 1; index > 0; index--) {
      const other = Math.floor(Math.random() * (index + 1));
      const temp = copy[index];
      copy[index] = copy[other];
      copy[other] = temp;
    }
    return copy;
  }

  function shuffleStatementsForTopic(level, topic) {
    const levelData = state.gameData.levels.find(function(item) {
      return item.level === level;
    });
    if (!levelData || !levelData.topics[topic]) {
      return;
    }
    const key = topicKey(level, topic);
    const originalOrder = levelData.topics[topic].statements.map(function(statement) {
      return statement.id;
    });
    const previousOrder = state.statementOrders[key] || [];
    let nextOrder = shuffled(originalOrder);
    if (originalOrder.length > 1) {
      for (let attempt = 0; attempt < 8 &&
          (sameOrder(nextOrder, previousOrder) || sameOrder(nextOrder, originalOrder)); attempt++) {
        nextOrder = shuffled(originalOrder);
      }
      if (sameOrder(nextOrder, previousOrder) || sameOrder(nextOrder, originalOrder)) {
        nextOrder = originalOrder.slice(1).concat(originalOrder[0]);
      }
    }
    state.statementOrders[key] = nextOrder;
  }

  function sameOrder(left, right) {
    return left.length === right.length && left.every(function(value, index) {
      return value === right[index];
    });
  }

  function orderedStatements(topicData) {
    const order = state.statementOrders[topicKey(state.currentLevel, state.currentTopic)] || [];
    if (!order.length) {
      return topicData.statements;
    }
    const byId = {};
    topicData.statements.forEach(function(statement) {
      byId[statement.id] = statement;
    });
    const ordered = [];
    order.forEach(function(id) {
      if (byId[id]) {
        ordered.push(byId[id]);
        delete byId[id];
      }
    });
    topicData.statements.forEach(function(statement) {
      if (byId[statement.id]) {
        ordered.push(statement);
      }
    });
    return ordered;
  }

  function percent(part, total) {
    return total ? Math.round((part / total) * 100) : 0;
  }


  async function loadGameData() {
    const data = getCombinedData();
    const plan = data.plan ? Object.assign({}, data.plan) : null;
    if (plan && Array.isArray(plan.levels)) {
      plan.levels = plan.levels.filter(function(level) {
        return level.level !== 5;
      });
    }
    state.gameData = {
      plan: plan,
      levels: data.levels.filter(function(level) {
        return level.level !== 5;
      }),
      schema: data.schema,
      generatedAt: data.generatedAt,
    };
  }

  function currentLevelData() {
    return state.gameData.levels.find(function(level) {
      return level.level === state.currentLevel;
    });
  }

  function currentTopicData() {
    const level = currentLevelData();
    return level ? level.topics[state.currentTopic] : null;
  }

  function topicKey(level, topic) {
    return 'L' + level + ':' + topic;
  }

  function statementKey(level, topic, statementId) {
    return topicKey(level, topic) + ':S' + statementId;
  }

  function factKey(level, topic, scenarioName, factId) {
    return topicKey(level, topic) + ':' + scenarioName + ':' + factId;
  }

  function getSelectedFalse(level, topic, statementId) {
    return !!state.answers[statementKey(level, topic, statementId)];
  }

  function setSelectedFalse(level, topic, statementId, selected) {
    const key = statementKey(level, topic, statementId);
    if (selected) {
      state.answers[key] = true;
    } else {
      delete state.answers[key];
    }
    delete state.results[topicKey(level, topic)];
    writeJson('answers', state.answers);
    writeJson('results', state.results);
  }

  function isFactOpened(level, topic, scenarioName, factId) {
    return !!state.openedFacts[factKey(level, topic, scenarioName, factId)];
  }

  function openFact(level, topic, scenarioName, factId) {
    state.openedFacts[factKey(level, topic, scenarioName, factId)] = true;
    writeJson('openedFacts', state.openedFacts);
  }

  function openAllFacts(level, topic) {
    const data = state.gameData.levels.find(function(item) {
      return item.level === level;
    }).topics[topic];
    data.scenarios.forEach(function(scenario) {
      scenario.facts.forEach(function(fact) {
        state.openedFacts[factKey(level, topic, scenario.scenario, fact.id)] = true;
      });
    });
    writeJson('openedFacts', state.openedFacts);
  }

  function ensureFactsOpenForTopic(level, topic) {
    const facts = countOpenedFactsForTopic(level, topic);
    if (facts.opened < facts.total) {
      openAllFacts(level, topic);
    }
  }

  function getTopicScore(level, topic) {
    const data = state.gameData.levels.find(function(item) {
      return item.level === level;
    }).topics[topic];
    let correct = 0;
    let selected = 0;
    data.statements.forEach(function(statement) {
      const selectedFalse = getSelectedFalse(level, topic, statement.id);
      if (selectedFalse) {
        selected++;
      }
      if (selectedFalse && statement.value === false) {
        correct++;
      }
    });
    return {correct: correct, total: data.falseCount, selectedFalse: selected};
  }

  function getTopicResult(level, topic) {
    return state.results[topicKey(level, topic)] || null;
  }

  function countOpenedFactsForTopic(level, topic) {
    const data = state.gameData.levels.find(function(item) {
      return item.level === level;
    }).topics[topic];
    let opened = 0;
    let total = 0;
    data.scenarios.forEach(function(scenario) {
      scenario.facts.forEach(function(fact) {
        total++;
        if (isFactOpened(level, topic, scenario.scenario, fact.id)) {
          opened++;
        }
      });
    });
    return {opened: opened, total: total};
  }

  function getProgress() {
    let solved = 0;
    let checked = 0;
    let topicsTotal = 0;
    let factsOpened = 0;
    let factsTotal = 0;
    state.gameData.levels.forEach(function(level) {
      if (level.level === 4) {
        return;
      }
      TOPICS.forEach(function(topic) {
        topicsTotal++;
        const result = getTopicResult(level.level, topic);
        if (result) {
          checked++;
          if (result.solved) {
            solved++;
          }
        }
        const facts = countOpenedFactsForTopic(level.level, topic);
        factsOpened += facts.opened;
        factsTotal += facts.total;
      });
    });
    return {
      solved: solved,
      checked: checked,
      topicsTotal: topicsTotal,
      factsOpened: factsOpened,
      factsTotal: factsTotal,
    };
  }

  function render() {
    if (!state.gameData) {
      return;
    }
    document.documentElement.lang = state.lang;
    dom.appTitle.textContent = msg('appTitle');
    dom.resetButton.textContent = msg('reset');
    dom.saveButton.textContent = msg('save');
    dom.levelKicker.textContent = msg('levelKicker');
    dom.levelTitle.textContent = msg('levelTitle');
    dom.topicBackLabel.textContent = msg('levels');
    dom.topicKicker.textContent = msg('topicKicker');
    dom.gameBackLabel.textContent = msg('topics');
    dom.gameKicker.textContent = msg('puzzleKicker');
    dom.checkButton.textContent = msg('check');
    dom.factsPanelTitle.textContent = msg('facts');
    dom.statementsPanelTitle.textContent = msg('statements');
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
      renderTopicScreen();
    }
    if (state.currentLevel && state.currentTopic) {
      renderGameScreen();
    }
    notifyCombinedProgress();
  }

  function renderScreens() {
    dom.levelScreen.classList.toggle('is-active', state.screen === 'levels');
    dom.topicScreen.classList.toggle('is-active', state.screen === 'topics');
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
        msg('solvedProgress', {solved: progress.solved, total: progress.topicsTotal}),
        percent(progress.solved, progress.topicsTotal)));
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
    dom.levelProgress.appendChild(metric(msg('solvedProgress', {
      solved: progress.solved,
      total: progress.topicsTotal,
    })));
    dom.levelProgress.appendChild(metric(msg('checkedProgress', {
      checked: progress.checked,
      total: progress.topicsTotal,
    })));

    dom.levelGrid.innerHTML = '';
    state.gameData.levels.forEach(function(level) {
      const card = createEl('button', 'level-card');
      card.type = 'button';
      card.addEventListener('click', function() {
        state.currentLevel = level.level;
        state.currentTopic = null;
        state.screen = 'topics';
        render();
      });

      const solved = TOPICS.filter(function(topic) {
        const result = getTopicResult(level.level, topic);
        return result && result.solved;
      }).length;
      const checked = TOPICS.filter(function(topic) {
        return !!getTopicResult(level.level, topic);
      }).length;
      const top = createEl('div', 'card-topline');
      top.appendChild(createEl('span', 'level-number', String(level.level)));
      top.appendChild(statusBadge(solved === TOPICS.length, checked > 0));

      const title = createEl('div', 'card-title');
      title.appendChild(createEl('strong', '', msg('levelLabel', {level: level.level})));
      if (level.level === 4) {
        title.appendChild(createEl('span', 'optional-label', msg('optionalNotGraded')));
      }

      const prog = smallProgress(msg('solvedProgress', {solved: solved, total: TOPICS.length}),
          percent(solved, TOPICS.length));
      card.append(top, title, prog);
      dom.levelGrid.appendChild(card);
    });
  }

  function statusBadge(isSolved, isChecked) {
    let label = msg('statusNew');
    let className = 'card-status';
    if (isSolved) {
      label = msg('statusSolved');
      className += ' is-solved';
    } else if (isChecked) {
      label = msg('statusChecked');
      className += ' is-checked';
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

  function renderTopicScreen() {
    const level = currentLevelData();
    if (!level) {
      return;
    }
    dom.topicTitle.textContent = msg('levelLabel', {level: level.level});
    const solved = TOPICS.filter(function(topic) {
      const result = getTopicResult(level.level, topic);
      return result && result.solved;
    }).length;
    const checked = TOPICS.filter(function(topic) {
      return !!getTopicResult(level.level, topic);
    }).length;
    dom.topicProgress.innerHTML = '';
    dom.topicProgress.appendChild(metric(msg('solvedProgress', {solved: solved, total: TOPICS.length})));
    dom.topicProgress.appendChild(metric(msg('checkedProgress', {checked: checked, total: TOPICS.length})));

    dom.topicGrid.innerHTML = '';
    TOPICS.forEach(function(topic) {
      const result = getTopicResult(level.level, topic);
      const card = createEl('button', 'topic-card');
      card.type = 'button';
      card.addEventListener('click', function() {
        state.currentTopic = topic;
        state.activeTab = 'facts';
        state.activeScenario = 0;
        state.activeStatementKey = null;
        state.screen = 'game';
        shuffleStatementsForTopic(level.level, topic);
        render();
      });

      const top = createEl('div', 'card-topline');
      top.appendChild(createEl('span', 'topic-icon', TOPIC_META[topic].icon));
      top.appendChild(statusBadge(result && result.solved, !!result));

      const title = createEl('div', 'card-title');
      title.appendChild(createEl('strong', '', msg('topicPuzzle', {
        order: TOPIC_META[topic].order,
        topic: t(TOPIC_META[topic].label),
      })));

      card.append(top, title);
      if (result) {
        card.appendChild(createEl('span', 'card-status ' + (result.solved ? 'is-solved' : 'is-checked'),
            result.solved ? msg('resultSolved') : msg('resultKeep')));
      }
      dom.topicGrid.appendChild(card);
    });
  }

  function renderGameScreen() {
    const topic = currentTopicData();
    if (!topic) {
      return;
    }
    ensureFactsOpenForTopic(state.currentLevel, state.currentTopic);
    const result = getTopicResult(state.currentLevel, state.currentTopic);
    const selectedFalse = topic.statements.filter(function(statement) {
      return getSelectedFalse(state.currentLevel, state.currentTopic, statement.id);
    }).length;
    const canCheck = selectedFalse === topic.falseCount;
    const description = t(topic.description || topic.desciption || topic.activityDescription);

    dom.gameTitle.textContent = msg('topicPuzzle', {
      order: TOPIC_META[state.currentTopic].order,
      topic: t(TOPIC_META[state.currentTopic].label),
    });
    dom.gameMeta.textContent = msg('levelLabel', {level: state.currentLevel});
    dom.topicDescription.textContent = description;
    dom.topicDescription.hidden = !description;
    dom.currentStats.innerHTML = '';
    dom.currentStats.appendChild(sideStat(msg('currentScore'),
        result ? (result.solved ? msg('resultSolved') : msg('resultKeep')) : msg('noScore')));
    dom.currentStats.appendChild(sideStat(msg('selectedFalse'), selectedFalse + '/' + topic.falseCount));
    dom.checkButton.disabled = !canCheck;
    dom.checkButton.title = canCheck ? '' : msg('checkLocked', {needed: topic.falseCount});
    dom.checkButton.setAttribute('aria-disabled', String(!canCheck));

    renderFacts();
    renderStatements();
  }

  function sideStat(label, value) {
    const stat = createEl('div', 'side-stat');
    stat.appendChild(createEl('span', '', label));
    stat.appendChild(createEl('strong', '', value));
    return stat;
  }

  function renderFacts() {
    const topic = currentTopicData();
    dom.scenarioTabs.innerHTML = '';
    topic.scenarios.forEach(function(scenario, index) {
      const btn = createEl('button', index === state.activeScenario ? 'is-active' : '',
          msg('scenario', {n: index + 1}));
      btn.type = 'button';
      btn.addEventListener('click', function() {
        state.activeScenario = index;
        renderFacts();
      });
      dom.scenarioTabs.appendChild(btn);
    });
    const scenario = topic.scenarios[state.activeScenario];
    dom.factsGrid.innerHTML = '';
    scenario.facts.forEach(function(fact, index) {
      const card = createEl('article', 'fact-card is-open');
      const body = createEl('div', 'fact-button');
      const letter = createEl('div', 'letter');
      letter.appendChild(createEl('small', '', msg('factLabel', {n: index + 1})));
      letter.appendChild(createEl('span', 'fact-text', quoted(t(fact))));
      body.appendChild(letter);
      card.appendChild(body);
      dom.factsGrid.appendChild(card);
    });
  }

  function renderStatements() {
    const topic = currentTopicData();
    const active = findActiveStatement(topic);
    dom.activeSpeech.innerHTML = '';
    if (active) {
      dom.activeSpeech.appendChild(renderSpeech(active));
    } else {
      dom.activeSpeech.appendChild(createEl('div', 'empty-speech', msg('statementPrompt')));
    }
    dom.peopleGrid.innerHTML = '';
    orderedStatements(topic).forEach(function(statement) {
      dom.peopleGrid.appendChild(renderPersonCard(statement));
    });
  }

  function findActiveStatement(topic) {
    if (!state.activeStatementKey) {
      return null;
    }
    const id = Number(state.activeStatementKey.split(':S').pop());
    return topic.statements.find(function(statement) {
      return statement.id === id;
    }) || null;
  }

  function renderSpeech(statement) {
    const gender = inferGender(statement.author);
    const selected = getSelectedFalse(state.currentLevel, state.currentTopic, statement.id);
    const wrap = createEl('div', 'speech-card');
    const img = document.createElement('img');
    img.src = avatarSrc(gender);
    img.alt = '';
    const copy = createEl('div', 'speech-copy');
    copy.appendChild(createEl('strong', '', t(statement.author)));
    const paragraphWrap = createEl('div', 'speech-paragraphs');
    statementParagraphs(statement).forEach(function(paragraph) {
      paragraphWrap.appendChild(createEl('p', '', paragraph));
    });
    copy.appendChild(paragraphWrap);
    const toggle = createEl('button', 'lie-toggle' + (selected ? ' is-selected' : ''),
        selected ? msg('markedFalse') : msg('markFalse'));
    toggle.type = 'button';
    toggle.addEventListener('click', function() {
      setSelectedFalse(state.currentLevel, state.currentTopic, statement.id, !selected);
      state.activeStatementKey = statementKey(state.currentLevel, state.currentTopic, statement.id);
      render();
    });
    copy.appendChild(toggle);
    wrap.append(img, copy);
    return wrap;
  }

  function renderPersonCard(statement) {
    const selected = getSelectedFalse(state.currentLevel, state.currentTopic, statement.id);
    const key = statementKey(state.currentLevel, state.currentTopic, statement.id);
    let className = 'person-card' + (selected ? ' is-selected' : '');
    if (state.activeStatementKey === key) {
      className += ' is-active';
    }

    const card = createEl('article', className);
    const open = createEl('button', 'person-open');
    open.type = 'button';
    open.addEventListener('click', function() {
      state.activeStatementKey = key;
      renderStatements();
    });
    const avatar = createEl('span', 'avatar-wrap');
    const img = document.createElement('img');
    img.src = avatarSrc(inferGender(statement.author));
    img.alt = '';
    avatar.appendChild(img);
    open.appendChild(avatar);
    open.appendChild(createEl('span', 'person-name', t(statement.author)));

    const badgeText = selected ? msg('markedFalse') : msg('notMarked');
    const toggle = createEl('button', 'person-badge', badgeText);
    toggle.type = 'button';
    toggle.addEventListener('click', function() {
      setSelectedFalse(state.currentLevel, state.currentTopic, statement.id, !selected);
      state.activeStatementKey = key;
      render();
    });
    card.append(open, toggle);
    return card;
  }

  function quoted(text) {
    const value = String(text || '').trim();
    if (!value) {
      return '';
    }
    if (value.charAt(0) === '"' && value.charAt(value.length - 1) === '"') {
      return value;
    }
    return '"' + value + '"';
  }

  function statementParagraphs(statement) {
    const natural = statement && statement.natural ? t(statement.natural) : null;
    if (Array.isArray(natural)) {
      return natural.map(function(paragraph) {
        return String(paragraph || '').trim();
      }).filter(Boolean);
    }
    if (typeof natural === 'string' && natural.trim()) {
      return natural.split(/\n\s*\n/).map(function(paragraph) {
        return paragraph.trim();
      }).filter(Boolean);
    }
    const fallback = t(statement);
    return String(fallback || '').split(/\n\s*\n/).map(function(paragraph) {
      return paragraph.trim();
    }).filter(Boolean);
  }

  function inferGender(author) {
    const english = author && author.en ? author.en : '';
    const first = english.split(' ')[0];
    if (FEMALE_NAMES.has(first)) {
      return 'female';
    }
    if (MALE_NAMES.has(first)) {
      return 'male';
    }
    return 'neutral';
  }

  function avatarSrc(gender) {
    if (gender === 'female') {
      return 'assets/avatar-female.svg';
    }
    if (gender === 'male') {
      return 'assets/avatar-male.svg';
    }
    return 'assets/avatar-neutral.svg';
  }

  function checkCurrentTopic() {
    if (!state.currentLevel || !state.currentTopic) {
      return;
    }
    const score = getTopicScore(state.currentLevel, state.currentTopic);
    if (score.selectedFalse !== score.total) {
      showToast(msg('checkLocked', {needed: score.total}));
      return;
    }
    const solved = score.correct === score.total;
    state.results[topicKey(state.currentLevel, state.currentTopic)] = {
      checkedAt: new Date().toISOString(),
      correct: score.correct,
      total: score.total,
      selectedFalse: score.selectedFalse,
      solved: solved,
    };
    writeJson('results', state.results);
    showResult(solved);
    render();
  }

  function showResult(solved) {
    dom.resultTitle.textContent = solved ? msg('resultSolved') : msg('resultKeep');
    dom.resultMessage.textContent = solved ? msg('resultSolvedMessage') : msg('resultKeepMessage');
    dom.resultPanel.classList.add('is-open');
    dom.resultPanel.setAttribute('aria-hidden', 'false');
    dom.resultBarValue.parentElement.hidden = true;
  }

  function hideResult() {
    dom.resultPanel.classList.remove('is-open');
    dom.resultPanel.setAttribute('aria-hidden', 'true');
  }

  function showIdentityDialog() {
    dom.studentId.value = readIdentity().id;
    dom.studentName.value = readIdentity().name;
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
    exportAnswers(id, name);
  }

  function exportAnswers(studentId, fullName) {
    const payload = buildExportPayload(studentId, fullName);
    const safeId = (studentId || 'student').replace(/[^a-z0-9_-]+/gi, '-').replace(/^-+|-+$/g, '') || 'student';
    const filename = 'lab2-truth-detectives-' + safeId + '.json';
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
    const levels = state.gameData.levels.map(function(level) {
      return {
        level: level.level,
        topics: TOPICS.map(function(topic) {
          const data = level.topics[topic];
          const result = getTopicResult(level.level, topic);
          const facts = countOpenedFactsForTopic(level.level, topic);
          const score = getTopicScore(level.level, topic);
          return {
            topic: topic,
            puzzle: TOPIC_META[topic].order,
            label: TOPIC_META[topic].label.en,
            result: result || {
              checkedAt: null,
              correct: score.correct,
              total: score.total,
              selectedFalse: score.selectedFalse,
              solved: false,
            },
            factsOpened: facts,
            scenarios: data.scenarios.map(function(scenario) {
              return {
                scenario: scenario.scenario,
                facts: scenario.facts.map(function(fact) {
                  return {
                    id: fact.id,
                    opened: isFactOpened(level.level, topic, scenario.scenario, fact.id),
                  };
                }),
              };
            }),
            statements: data.statements.map(function(statement) {
              const selectedFalse = getSelectedFalse(level.level, topic, statement.id);
              return {
                id: statement.id,
                author: statement.author,
                selectedFalse: selectedFalse,
                selectedValue: selectedFalse ? false : true,
                natural: statement.natural || null,
                structure: statement.structure || null,
                expression: statement.expression,
              };
            }),
          };
        }),
      };
    });

    return {
      app: msg('fileApp'),
      version: 1,
      studentId: studentId,
      fullName: fullName,
      savedAt: new Date().toISOString(),
      language: state.lang,
      progress: {
        solvedTopics: progress.solved,
        checkedTopics: progress.checked,
        totalTopics: progress.topicsTotal,
        openedFacts: progress.factsOpened,
        totalFacts: progress.factsTotal,
      },
      levels: levels,
    };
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

  function wireEvents() {
    dom.homeButton.addEventListener('click', function() {
      state.screen = 'levels';
      state.currentLevel = null;
      state.currentTopic = null;
      render();
    });
    dom.resetButton.addEventListener('click', resetLocalData);
    dom.saveButton.addEventListener('click', requestCombinedSave);
    dom.topicBackButton.addEventListener('click', function() {
      state.screen = 'levels';
      state.currentTopic = null;
      render();
    });
    dom.gameBackButton.addEventListener('click', function() {
      state.screen = 'topics';
      state.currentTopic = null;
      render();
    });
    dom.checkButton.addEventListener('click', checkCurrentTopic);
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
  }

  function resetLocalData() {
    if (!window.confirm(msg('resetConfirm'))) {
      return;
    }
    state.answers = {};
    state.openedFacts = {};
    state.results = {};
    state.screen = 'levels';
    state.currentLevel = null;
    state.currentTopic = null;
    state.activeTab = 'facts';
    state.activeScenario = 0;
    state.activeStatementKey = null;
    ['answers', 'openedFacts', 'results', 'studentId', 'studentName'].forEach(function(key) {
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

  function showLoadError(error) {
    console.error(error);
    dom.levelGrid.innerHTML = '';
    dom.levelGrid.appendChild(createEl('div', 'load-error', msg('loadError')));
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
