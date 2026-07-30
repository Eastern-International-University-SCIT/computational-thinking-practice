'use strict';

(function() {
  const STORAGE_PREFIX = 'lab2.combined';
  const SUPPORTED_LANGS = ['en', 'vi'];
  const ORDER = ['game1', 'game2', 'game3'];
  const MSG = {
    en: {
      appTitle: 'Logic Games',
      resetAll: 'Reset all',
      resetAllConfirm: 'Clear all progress, answers, notes, and saved student details for the full assignment?',
      saveAll: 'Save all work',
      loadProgress: 'Load Progress',
      loaded: 'Progress loaded from {file}',
      loadError: 'This file is not a valid Logic Games progress file.',
      saved: 'Saved {file}',
      games: 'Games',
      solved: '{solved}/{total} solved',
      gradeSoFar: 'Your grade so far: {grade}%',
      openGame: 'Open game',
      identityRequired: 'Please enter both Student ID and full name.',
    },
    vi: {
      appTitle: 'Logic Games',
      resetAll: 'Đặt lại tất cả',
      resetAllConfirm: 'Xóa toàn bộ tiến trình, câu trả lời, ghi chú và thông tin sinh viên đã lưu cho bài này?',
      saveAll: 'Lưu bài làm',
      loadProgress: 'Tải tiến trình',
      loaded: 'Đã tải tiến trình từ {file}',
      loadError: 'Tệp này không phải là tệp tiến trình Logic Games hợp lệ.',
      saved: 'Đã lưu {file}',
      games: 'Trò chơi',
      solved: '{solved}/{total} đã hoàn thành',
      gradeSoFar: 'Điểm hiện tại: {grade}%',
      openGame: 'Mở trò chơi',
      identityRequired: 'Vui lòng nhập Mã số sinh viên và Họ tên.',
    },
  };
  const META = {
    game1: {
      title: 'Codebreaker Logic Lab',
      name: {en: 'Codebreaker Logic Lab', vi: 'Phòng luyện Codebreaker'},
      subtitle: {en: 'Crack secret codes from exact and misplaced digit clues.', vi: 'Phá mã bí mật bằng gợi ý đúng vị trí và sai vị trí.'},
      icon: 'assets/codebreaker-mark.svg',
    },
    game2: {
      title: 'Sudoku Logic Lab',
      name: {en: 'Sudoku Logic Lab', vi: 'Phòng luyện Sudoku'},
      subtitle: {en: 'Complete Sudoku boards with structured logical deduction.', vi: 'Hoàn thành bảng Sudoku bằng suy luận logic.'},
      icon: 'assets/sudoku-mark.svg',
    },
    game3: {
      title: 'Truth Detectives',
      name: {en: 'Truth Detectives', vi: 'Thám tử Sự thật'},
      subtitle: {en: 'Decide which statements are false by comparing them with the facts.', vi: 'Xác định phát biểu sai bằng cách đối chiếu với dữ kiện.'},
      icon: null,
    },
  };

  const activities = {};
  const dom = {};
  const state = {
    lang: getStoredLang(),
  };
  let activeActivityId = null;
  let toastTimer = null;

  function storageKey(key) {
    return STORAGE_PREFIX + '.' + key;
  }

  function initDom() {
    [
      'combinedHomeButton', 'combinedProgress', 'combinedResetButton',
      'combinedLangToggle', 'combinedSaveButton', 'combinedLoadButton',
      'combinedLoadInput', 'combinedHomeScreen',
      'combinedHomeTitle', 'combinedActivityGrid', 'combinedActivityScreen',
      'combinedBackButton', 'combinedBackLabel',
      'combinedIdentityPanel', 'combinedStudentId', 'combinedStudentName',
      'combinedIdentityError', 'combinedIdentityCancel',
      'combinedIdentityConfirm', 'combinedToast',
    ].forEach(function(id) {
      dom[id] = document.getElementById(id);
    });
  }

  function registerActivity(id, api) {
    activities[id] = api;
    if (api.setLanguage) {
      api.setLanguage(state.lang);
    }
    if (api.setActive) {
      api.setActive(activeActivityId === id);
    }
    render();
  }

  function isActiveActivity(id) {
    return activeActivityId === id;
  }

  function requestSave() {
    showIdentityDialog();
  }

  function getStoredLang() {
    try {
      const lang = window.localStorage.getItem(storageKey('lang'));
      return SUPPORTED_LANGS.indexOf(lang) === -1 ? 'en' : lang;
    } catch (error) {
      return 'en';
    }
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

  function setLang(lang) {
    state.lang = SUPPORTED_LANGS.indexOf(lang) === -1 ? 'en' : lang;
    try {
      window.localStorage.setItem(storageKey('lang'), state.lang);
    } catch (error) {
      // Ignore storage errors.
    }
    Object.keys(activities).forEach(function(id) {
      if (activities[id].setLanguage) {
        activities[id].setLanguage(state.lang);
      }
    });
    render();
  }

  function updateActivity() {
    render();
  }

  function getProgress(id) {
    if (!activities[id] || !activities[id].getProgress) {
      return {
        solved: 0,
        checked: 0,
        total: 0,
      };
    }
    return activities[id].getProgress();
  }

  function getTotalProgress() {
    return ORDER.reduce(function(total, id) {
      const progress = getProgress(id);
      total.solved += progress.solved || 0;
      total.checked += progress.checked || 0;
      total.total += progress.total || 0;
      return total;
    }, {solved: 0, checked: 0, total: 0});
  }

  function percent(part, total) {
    return total ? Math.round((part / total) * 100) : 0;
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

  function render() {
    if (!dom.combinedProgress) {
      return;
    }
    document.documentElement.lang = state.lang;
    document.title = msg('appTitle');
    dom.combinedHomeTitle.textContent = msg('appTitle');
    dom.combinedResetButton.textContent = msg('resetAll');
    dom.combinedSaveButton.textContent = msg('saveAll');
    dom.combinedLoadButton.textContent = msg('loadProgress');
    dom.combinedBackLabel.textContent = msg('games');
    renderLanguageToggle();
    renderGlobalProgress();
    renderActivityCards();
    renderScreens();
  }

  function renderGlobalProgress() {
    const progress = getTotalProgress();
    const grade = percent(progress.solved, progress.total);
    dom.combinedProgress.innerHTML = '';
    dom.combinedProgress.appendChild(createEl('span', 'combined-solved-pill', msg('solved', {
      solved: progress.solved,
      total: progress.total,
    })));
    dom.combinedProgress.appendChild(createEl('span', 'combined-grade-pill', msg('gradeSoFar', {
      grade: grade,
    })));
  }

  function renderLanguageToggle() {
    dom.combinedLangToggle.innerHTML = '';
    SUPPORTED_LANGS.forEach(function(lang) {
      const btn = createEl('button', lang === state.lang ? 'is-active' : '', lang.toUpperCase());
      btn.type = 'button';
      btn.addEventListener('click', function() {
        setLang(lang);
      });
      dom.combinedLangToggle.appendChild(btn);
    });
  }

  function renderActivityCards() {
    dom.combinedActivityGrid.innerHTML = '';
    ORDER.forEach(function(id) {
      const meta = META[id];
      const card = createEl('button', 'combined-card');
      card.type = 'button';
      card.dataset.activityId = id;
      card.addEventListener('click', function() {
        showActivity(id);
      });

      const top = createEl('div', 'combined-card-top');
      const icon = createEl('span', 'combined-game-icon');
      if (meta.icon) {
        const img = document.createElement('img');
        img.src = meta.icon;
        img.alt = '';
        icon.appendChild(img);
      } else {
        icon.appendChild(createEl('span', 'combined-truth-icon'));
      }
      top.appendChild(icon);

      const title = createEl('div', 'combined-title');
      title.appendChild(createEl('strong', '', t(meta.name)));
      title.appendChild(createEl('span', '', t(meta.subtitle)));

      card.append(top, title, createEl('span', 'combined-card-cta', msg('openGame')));
      dom.combinedActivityGrid.appendChild(card);
    });
  }

  function renderScreens() {
    const onHome = !activeActivityId;
    dom.combinedHomeScreen.classList.toggle('is-active', onHome);
    dom.combinedActivityScreen.classList.toggle('is-active', !onHome);
    dom.combinedBackButton.classList.toggle('is-visible', !onHome);
    ORDER.forEach(function(id) {
      const host = document.getElementById('combined-' + id + '-host');
      if (host) {
        host.classList.toggle('is-active', activeActivityId === id);
      }
      if (activities[id] && activities[id].setActive) {
        activities[id].setActive(activeActivityId === id);
      }
    });
  }

  function showActivity(id) {
    activeActivityId = id;
    render();
    window.scrollTo({top: 0, behavior: 'auto'});
  }

  function showHome() {
    activeActivityId = null;
    render();
    window.scrollTo({top: 0, behavior: 'auto'});
  }

  function resetAllWork() {
    if (!window.confirm(msg('resetAllConfirm'))) {
      return;
    }
    try {
      const keys = [];
      for (let index = 0; index < window.localStorage.length; index++) {
        const key = window.localStorage.key(index);
        if (key && key.indexOf(STORAGE_PREFIX) === 0) {
          keys.push(key);
        }
      }
      keys.forEach(function(key) {
        window.localStorage.removeItem(key);
      });
    } catch (error) {
      // Ignore storage errors.
    }
    window.location.reload();
  }

  function readIdentity() {
    try {
      return {
        id: window.localStorage.getItem(storageKey('studentId')) || '',
        name: window.localStorage.getItem(storageKey('studentName')) || '',
      };
    } catch (error) {
      return {id: '', name: ''};
    }
  }

  function writeIdentity(id, name) {
    try {
      window.localStorage.setItem(storageKey('studentId'), id);
      window.localStorage.setItem(storageKey('studentName'), name);
    } catch (error) {
      // Ignore storage errors.
    }
  }

  function showIdentityDialog() {
    const identity = readIdentity();
    dom.combinedStudentId.value = identity.id;
    dom.combinedStudentName.value = identity.name;
    dom.combinedIdentityError.hidden = true;
    dom.combinedIdentityPanel.classList.add('is-open');
    dom.combinedIdentityPanel.setAttribute('aria-hidden', 'false');
    window.setTimeout(function() {
      dom.combinedStudentId.focus();
    }, 0);
  }

  function hideIdentityDialog() {
    dom.combinedIdentityPanel.classList.remove('is-open');
    dom.combinedIdentityPanel.setAttribute('aria-hidden', 'true');
  }

  function confirmIdentityAndSave() {
    const id = dom.combinedStudentId.value.trim();
    const name = dom.combinedStudentName.value.trim();
    if (!id || !name) {
      dom.combinedIdentityError.textContent = msg('identityRequired');
      dom.combinedIdentityError.hidden = false;
      return;
    }
    writeIdentity(id, name);
    hideIdentityDialog();
    exportCombinedWork(id, name);
  }

  function buildExportPayload(studentId, fullName) {
    const progress = getTotalProgress();
    return {
      app: 'Logic Games',
      version: 1,
      studentId: studentId,
      fullName: fullName,
      savedAt: new Date().toISOString(),
      progress: {
        solvedPuzzles: progress.solved,
        checkedPuzzles: progress.checked,
        totalPuzzles: progress.total,
        percentSolved: percent(progress.solved, progress.total),
      },
      activityOrder: ORDER.slice(),
      activities: ORDER.map(function(id) {
        const meta = META[id];
        const api = activities[id];
        return {
          id: id,
          name: t(meta.name),
          progress: getProgress(id),
          work: api && api.buildExportPayload ? api.buildExportPayload(studentId, fullName) : null,
        };
      }),
    };
  }

  function exportCombinedWork(studentId, fullName) {
    const payload = buildExportPayload(studentId, fullName);
    const safeId = (studentId || 'student').replace(/[^a-z0-9_-]+/gi, '-').replace(/^-+|-+$/g, '') || 'student';
    const filename = 'logic-games-' + safeId + '.json';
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

  function showToast(text) {
    dom.combinedToast.textContent = text;
    dom.combinedToast.classList.add('is-visible');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function() {
      dom.combinedToast.classList.remove('is-visible');
    }, 2600);
  }

  function requestLoad() {
    dom.combinedLoadInput.value = '';
    dom.combinedLoadInput.click();
  }

  function loadProgressFile(event) {
    const file = event.target.files && event.target.files[0];
    if (!file) {
      return;
    }
    const reader = new FileReader();
    reader.onload = function() {
      try {
        const payload = JSON.parse(String(reader.result || ''));
        if (!payload || payload.app !== 'Logic Games' || !Array.isArray(payload.activities)) {
          throw new Error('Invalid combined progress file');
        }
        const savedById = {};
        payload.activities.forEach(function(activity) {
          if (activity && activity.id) {
            savedById[activity.id] = activity;
          }
        });
        ORDER.forEach(function(id) {
          const api = activities[id];
          const saved = savedById[id];
          if (!api || !api.loadProgress || !saved || !saved.work) {
            throw new Error('Missing activity progress: ' + id);
          }
          api.loadProgress(saved.work);
        });
        writeIdentity(String(payload.studentId || ''), String(payload.fullName || ''));
        const savedLanguage = payload.activities[0] && payload.activities[0].work &&
          payload.activities[0].work.language;
        if (SUPPORTED_LANGS.indexOf(savedLanguage) !== -1) {
          setLang(savedLanguage);
        } else {
          render();
        }
        showHome();
        showToast(msg('loaded', {file: file.name}));
      } catch (error) {
        showToast(msg('loadError'));
      }
    };
    reader.onerror = function() {
      showToast(msg('loadError'));
    };
    reader.readAsText(file);
  }

  function wireEvents() {
    dom.combinedHomeButton.addEventListener('click', showHome);
    dom.combinedBackButton.addEventListener('click', showHome);
    dom.combinedResetButton.addEventListener('click', resetAllWork);
    dom.combinedSaveButton.addEventListener('click', showIdentityDialog);
    dom.combinedLoadButton.addEventListener('click', requestLoad);
    dom.combinedLoadInput.addEventListener('change', loadProgressFile);
    dom.combinedIdentityCancel.addEventListener('click', hideIdentityDialog);
    dom.combinedIdentityConfirm.addEventListener('click', confirmIdentityAndSave);
    dom.combinedStudentName.addEventListener('keydown', function(event) {
      if (event.key === 'Enter') {
        confirmIdentityAndSave();
      }
    });
  }

  window.CombinedLab = {
    registerActivity: registerActivity,
    updateActivity: updateActivity,
    requestSave: requestSave,
    isActiveActivity: isActiveActivity,
  };

  window.addEventListener('DOMContentLoaded', function() {
    initDom();
    wireEvents();
    render();
  });
})();
