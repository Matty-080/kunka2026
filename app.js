const STORAGE_KEYS = { quizzes: 'tdk.quizzes.v1', game: 'tdk.game.v2', seenDefaults: 'tdk.seenDefaults.v1' };
const OPTION_LETTERS = ['A', 'B', 'C'];
const CASTLE_ART = String.raw`
                 /\                  
                /  \                 
               /    \                
              /______\               
             [========]              
              |::::::|               
              |::[]::|               
              |::::::|               
      ________|::::::|__________     
     /        |::::::|          \    
    /_________|::::::|___________\   
    | []  []  |::::::|  []   []  |   
    |         |::[]::|           |   
  __|_________|::::::|___________|__ 
 /,.,.,o.,.,. |::::::|.,.,o.,.,.,.\  
/.,.,@.,.,.,. |::::::|.,.,.,.,@.,.,\ `;
const CASTLE_PAINT = String.raw`
                 rr                  
                r  r                 
               r    r                
              rrrrrrrr               
             bbbbbbbbbb              
              -ssssss-               
              -sswwss-               
              -ssssss-               
      rrrrrrrr-ssssss-rrrrrrrrrr     
     r        -ssssss-          r    
    rrrrrrrrrr-ssssss-rrrrrrrrrrrr   
    - ww  ww  -ssssss-  ww   ww  -   
    -         -sswwss-           -   
  -------------ssssss--------------- 
 ggggggtggggg gssssssgggggtgggggggg  
gggggtggggggg gssssssgggggggggtggggg `;
const CASTLE_PAINT_CLASSES = { r: 'castle-roof', b: 'castle-band', s: 'castle-stone', w: 'castle-window', g: 'castle-grass', t: 'castle-tree' };
const PLAYER_LIMITS = { min: 1, max: 30, initial: 4 };
const STANDINGS_ROW_HEIGHT = 58;
const STANDINGS_ANIMATION_DELAY_MS = 350;
const SCORE_COUNT_DELAY_MS = 900;
const TOAST_DURATION_MS = 2200;
const CONFETTI_PIECES = 70;
const QUESTION_LENGTH_CLASSES = [
  { maxLength: 90, className: 'q-xl' },
  { maxLength: 180, className: 'q-l' },
  { maxLength: 320, className: 'q-m' },
  { maxLength: Infinity, className: 'q-s' },
];

const app = document.getElementById('app');
const toastElement = document.getElementById('toast');

const setupDraft = { names: Array(PLAYER_LIMITS.initial).fill(''), shuffle: false, quizId: null };
let adminQuizId = null;

const storage = {
  load(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  },
  save(key, value) {
    localStorage.setItem(key, JSON.stringify(value));
  },
  remove(key) {
    localStorage.removeItem(key);
  },
};

const createId = () => Math.random().toString(36).slice(2, 10);

function escapeHtml(text) {
  const entities = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  return String(text ?? '').replace(/[&<>"']/g, (char) => entities[char]);
}

const multiline = (text) => escapeHtml(text).replace(/\n/g, '<br>');
const optionLetter = (index) => OPTION_LETTERS[index] ?? '?';
const questionSizeClass = (text) => QUESTION_LENGTH_CLASSES.find((rule) => text.length <= rule.maxLength).className;

function normalizeQuestion(raw) {
  return {
    id: raw.id || createId(),
    text: String(raw.text || '').trim(),
    options: OPTION_LETTERS.map((_, index) => String(raw.options?.[index] ?? '').trim()),
    correct: OPTION_LETTERS[raw.correct] ? Number(raw.correct) : 0,
    note: String(raw.note || '').trim(),
  };
}

const isCompleteQuestion = (question) => question.text && question.options.every(Boolean);

function normalizeQuiz(raw) {
  return {
    id: raw.id,
    name: String(raw.name || raw.id),
    description: String(raw.description || ''),
    questions: (raw.questions || []).map(normalizeQuestion),
  };
}

const questionKey = (question) => question.text.trim().toLowerCase();
const defaultQuizzes = () => (window.DEFAULT_QUIZZES || []).map(normalizeQuiz);

const seenDefaults = {
  load: () => new Set(storage.load(STORAGE_KEYS.seenDefaults, [])),
  saveAllCurrent: () => {
    const keys = defaultQuizzes().flatMap((quiz) => quiz.questions.map(questionKey));
    storage.save(STORAGE_KEYS.seenDefaults, keys);
  },
};

function appendUnseenDefaultQuestions(quiz, defaultQuiz, seenKeys) {
  const presentKeys = new Set(quiz.questions.map(questionKey));
  const unseen = defaultQuiz.questions.filter((question) => {
    const key = questionKey(question);
    return !seenKeys.has(key) && !presentKeys.has(key);
  });
  quiz.questions.push(...unseen);
  return unseen.length;
}

function addNewDefaultsTo(quizzes) {
  const seenKeys = seenDefaults.load();
  return defaultQuizzes().reduce((addedCount, defaultQuiz) => {
    const quiz = quizzes.find((candidate) => candidate.id === defaultQuiz.id);
    if (!quiz) {
      quizzes.push(defaultQuiz);
      return addedCount + defaultQuiz.questions.length;
    }
    return addedCount + appendUnseenDefaultQuestions(quiz, defaultQuiz, seenKeys);
  }, 0);
}

const quizStore = {
  all() {
    const stored = storage.load(STORAGE_KEYS.quizzes, null);
    if (stored) return stored;
    const defaults = defaultQuizzes();
    this.saveAll(defaults);
    seenDefaults.saveAllCurrent();
    return defaults;
  },
  saveAll(quizzes) {
    storage.save(STORAGE_KEYS.quizzes, quizzes);
  },
  addNewDefaultQuestions() {
    const quizzes = this.all();
    const addedCount = addNewDefaultsTo(quizzes);
    if (addedCount) this.saveAll(quizzes);
    seenDefaults.saveAllCurrent();
    return addedCount;
  },
  find(quizId) {
    const quizzes = this.all();
    return quizzes.find((quiz) => quiz.id === quizId) ?? quizzes[0];
  },
  changeQuestions(quizId, change) {
    const quizzes = this.all();
    const quiz = quizzes.find((candidate) => candidate.id === quizId);
    quiz.questions = change(quiz.questions);
    this.saveAll(quizzes);
  },
  resetToDefaults(quizId) {
    const original = defaultQuizzes().find((quiz) => quiz.id === quizId);
    if (original) this.changeQuestions(quizId, () => original.questions);
  },
};

const questionStore = {
  find(quizId, id) {
    return quizStore.find(quizId).questions.find((question) => question.id === id);
  },
  upsert(quizId, question) {
    quizStore.changeQuestions(quizId, (questions) => {
      const index = questions.findIndex((existing) => existing.id === question.id);
      if (index === -1) return [...questions, question];
      return questions.map((existing, position) => (position === index ? question : existing));
    });
  },
  remove(quizId, id) {
    quizStore.changeQuestions(quizId, (questions) => questions.filter((question) => question.id !== id));
  },
  move(quizId, id, offset) {
    quizStore.changeQuestions(quizId, (questions) => {
      const reordered = [...questions];
      const from = reordered.findIndex((question) => question.id === id);
      const to = from + offset;
      if (to < 0 || to >= reordered.length) return questions;
      [reordered[from], reordered[to]] = [reordered[to], reordered[from]];
      return reordered;
    });
  },
};

const gameStore = {
  load: () => storage.load(STORAGE_KEYS.game, null),
  save: (game) => storage.save(STORAGE_KEYS.game, game),
  clear: () => storage.remove(STORAGE_KEYS.game),
};

function shuffled(items) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function withShuffledOptions(question) {
  const options = shuffled(question.options.map((text, index) => ({ text, isCorrect: index === question.correct })));
  return { ...question, options: options.map((option) => option.text), correct: options.findIndex((option) => option.isCorrect) };
}

function createGame(names, quiz, shuffle) {
  const orderedQuestions = shuffle ? shuffled(quiz.questions) : [...quiz.questions];
  return {
    quizName: quiz.name,
    players: names.map((name) => ({ id: createId(), name, score: 0 })),
    questions: orderedQuestions.map(withShuffledOptions),
    index: 0,
    phase: 'answer',
    answers: {},
    previousScores: {},
  };
}

const currentQuestion = (game) => game.questions[game.index];
const isLastQuestion = (game) => game.index === game.questions.length - 1;
const answeredCount = (game) => game.players.filter((player) => player.id in game.answers).length;
const isCorrect = (game, player) => game.answers[player.id] === currentQuestion(game).correct;

function standings(players, scoreOf) {
  const sorted = [...players].sort((a, b) => scoreOf(b) - scoreOf(a) || a.name.localeCompare(b.name, 'cs'));
  return sorted.map((player) => ({
    player,
    score: scoreOf(player),
    rank: 1 + players.filter((other) => scoreOf(other) > scoreOf(player)).length,
  }));
}

const currentStandings = (game) => standings(game.players, (player) => player.score);
const previousStandings = (game) => standings(game.players, (player) => game.previousScores[player.id] ?? 0);

function revealAnswer(game) {
  game.previousScores = Object.fromEntries(game.players.map((player) => [player.id, player.score]));
  game.players.forEach((player) => {
    if (isCorrect(game, player)) player.score += 1;
  });
  game.phase = 'reveal';
}

function undoReveal(game) {
  game.players.forEach((player) => {
    player.score = game.previousScores[player.id] ?? player.score;
  });
  game.phase = 'answer';
}

function advanceToNextQuestion(game) {
  game.index += 1;
  game.answers = {};
  game.phase = 'answer';
}

function showToast(message) {
  toastElement.textContent = message;
  toastElement.classList.add('visible');
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => toastElement.classList.remove('visible'), TOAST_DURATION_MS);
}

function navigate(hash) {
  if (location.hash === hash) render();
  else location.hash = hash;
}

function currentRoute() {
  const [, section = '', sub = '', quizId = '', id = ''] = location.hash.split('/');
  return { section, sub, quizId, id };
}

function render({ keepScroll = false } = {}) {
  const { section, sub, quizId, id } = currentRoute();
  const screens = {
    admin: () => (sub === 'edit' ? renderEditor(quizId, id) : renderAdmin()),
    setup: renderSetup,
    game: renderGame,
  };
  app.classList.toggle('still', keepScroll);
  (screens[section] || renderHome)();
  if (!keepScroll) window.scrollTo(0, 0);
  updateWakeLock(section === 'game');
}

function topBar({ title, backHash, extra = '' }) {
  return `
    <header class="topbar">
      <a class="icon-btn" href="${backHash}" aria-label="Zpět">&lt;</a>
      <h1 class="topbar-title">${title}</h1>
      <div class="topbar-extra">${extra}</div>
    </header>`;
}

function renderCastle() {
  const artRows = CASTLE_ART.slice(1).split('\n');
  const paintRows = CASTLE_PAINT.slice(1).split('\n');
  return artRows.map((artRow, rowIndex) => paintRow(artRow, paintRows[rowIndex])).join('\n');
}

function paintRow(artRow, paintRow) {
  const runs = paintRow.match(/(.)\1*/g) ?? [];
  let column = 0;
  return runs.map((run) => {
    const text = escapeHtml(artRow.slice(column, column + run.length));
    column += run.length;
    const className = CASTLE_PAINT_CLASSES[run[0]];
    return className ? `<span class="${className}">${text}</span>` : text;
  }).join('');
}

function renderHome() {
  const quizzes = quizStore.all();
  const savedGame = gameStore.load();
  const resumeLabel = savedGame?.phase === 'final' ? 'Zobrazit výsledky' : `Pokračovat ve hře · otázka ${savedGame?.index + 1}`;
  app.innerHTML = `
    <section class="home">
      <div class="hero">
        <pre class="hero-castle" aria-hidden="true">${renderCastle()}</pre>
        <h1 class="hero-title">TOUR DE <span>KUNKA</span></h1>
        <div class="hero-badge">verze 1.4</div>
        <p class="hero-subtitle">Příběhy, lidé, místa a zajímavosti z&nbsp;Pardubic a okolí. A, B, nebo C?</p>
      </div>
      <div class="stack">
        ${savedGame ? `<a class="btn btn-gold btn-lg" href="#/game">${resumeLabel}</a>` : ''}
        ${savedGame ? '<button class="btn btn-ghost btn-lg danger-text" data-action="delete-saved-game">Smazat rozehranou hru</button>' : ''}
        <a class="btn btn-primary btn-lg" href="#/setup">Nová hra</a>
        <a class="btn btn-ghost btn-lg" href="#/admin">Správa otázek <span class="pill">${quizzes.length}&nbsp;testy</span></a>
      </div>
    </section>`;
}

function quizTabsHtml(quizzes, selectedId) {
  return quizzes.map((quiz) => `
    <button class="tab ${quiz.id === selectedId ? 'active' : ''}" data-action="select-quiz" data-id="${quiz.id}">${escapeHtml(quiz.name)} <span class="tab-count">${quiz.questions.length}</span></button>`).join('');
}

function renderAdmin() {
  const quizzes = quizStore.all();
  const quiz = quizStore.find(adminQuizId);
  adminQuizId = quiz.id;
  const questions = quiz.questions;
  const items = questions.map((question, index) => `
    <li class="q-item">
      <div class="q-item-number">${index + 1}</div>
      <button class="q-item-body" data-action="edit-question" data-id="${question.id}">
        <span class="q-item-text">${escapeHtml(question.text)}</span>
        <span class="answer-badge"><b class="letter letter-${question.correct}">${optionLetter(question.correct)}</b>${escapeHtml(question.options[question.correct])}</span>
      </button>
      <div class="q-item-actions">
        <button class="mini-btn" data-action="move-question" data-id="${question.id}" data-offset="-1" aria-label="Posunout nahoru" ${index === 0 ? 'disabled' : ''}>▲</button>
        <button class="mini-btn" data-action="move-question" data-id="${question.id}" data-offset="1" aria-label="Posunout dolů" ${index === questions.length - 1 ? 'disabled' : ''}>▼</button>
        <button class="mini-btn danger" data-action="delete-question" data-id="${question.id}" aria-label="Smazat">X</button>
      </div>
    </li>`).join('');

  app.innerHTML = `
    ${topBar({ title: 'Správa otázek', backHash: '#/' })}
    <section class="stack">
      <div class="tabs">${quizTabsHtml(quizzes, quiz.id)}</div>
      ${quiz.description ? `<p class="quiz-description">${escapeHtml(quiz.description)}</p>` : ''}
      <a class="btn btn-primary" href="#/admin/edit/${quiz.id}/new">+ Přidat otázku</a>
      ${questions.length ? `<ol class="q-list">${items}</ol>` : '<p class="empty">V tomto testu zatím nejsou žádné otázky.</p>'}
      <div class="card tools">
        <h2 class="card-title">Záloha a přenos</h2>
        <p class="muted">Otázky se ukládají v tomto prohlížeči. Export, import i výchozí sada se týkají jen testu „${escapeHtml(quiz.name)}“.</p>
        <div class="tool-buttons">
          <button class="btn btn-ghost" data-action="export-questions"><kbd>F2</kbd> Export</button>
          <label class="btn btn-ghost"><kbd>F3</kbd> Import<input type="file" accept="application/json,.json" data-input="import-questions" hidden></label>
          <button class="btn btn-ghost danger-text" data-action="reset-questions"><kbd>F8</kbd> Výchozí</button>
        </div>
      </div>
    </section>`;
}

function renderEditor(quizId, id) {
  const isNew = id === 'new';
  const quiz = quizStore.find(quizId);
  const question = isNew ? normalizeQuestion({}) : questionStore.find(quiz.id, id);
  if (!question) return navigate('#/admin');
  adminQuizId = quiz.id;
  const position = isNew ? quiz.questions.length + 1 : quiz.questions.findIndex((candidate) => candidate.id === id) + 1;

  app.innerHTML = `
    ${topBar({ title: isNew ? 'Nová otázka' : `Otázka ${position}`, backHash: '#/admin' })}
    <form class="stack" data-form="question" data-id="${question.id}" data-quiz="${quiz.id}">
      <p class="quiz-description">Test: ${escapeHtml(quiz.name)}</p>
      <label class="field">
        <span class="field-label">Znění otázky</span>
        <textarea name="text" class="textarea-question" rows="8" required placeholder="Např. Kde se narodil…">${escapeHtml(question.text)}</textarea>
      </label>
      <fieldset class="field">
        <legend class="field-label">Možnosti <em>(kolečkem označ správnou)</em></legend>
        <div class="option-inputs">${optionInputsHtml(question)}</div>
      </fieldset>
      <label class="field">
        <span class="field-label">Zajímavost k odpovědi <em>(nepovinné, ukáže se po odhalení)</em></span>
        <textarea name="note" rows="4" placeholder="Doplňující příběh nebo vysvětlení…">${escapeHtml(question.note)}</textarea>
      </label>
      <div class="actionbar">
        <button type="submit" class="btn btn-primary btn-lg">Uložit otázku</button>
      </div>
    </form>`;
}

function optionInputsHtml(question) {
  return OPTION_LETTERS.map((letter, index) => `
    <div class="option-input">
      <label class="option-radio" aria-label="Správná odpověď ${letter}">
        <input type="radio" name="correct" value="${index}" ${question.correct === index ? 'checked' : ''}>
        <span class="letter letter-${index}">${letter}</span>
      </label>
      <input type="text" name="option-${index}" value="${escapeHtml(question.options[index])}" placeholder="Možnost ${letter}" required autocomplete="off">
    </div>`).join('');
}

function quizChoicesHtml(quizzes, selectedId) {
  return quizzes.map((quiz) => `
    <label class="quiz-choice">
      <input type="radio" name="quiz" value="${quiz.id}" data-input="quiz" ${quiz.id === selectedId ? 'checked' : ''}>
      <span class="quiz-card">
        <span class="quiz-card-title">${escapeHtml(quiz.name)} · ${quiz.questions.length} ${pluralizeQuestions(quiz.questions.length)}</span>
        <span class="muted">${escapeHtml(quiz.description)}</span>
      </span>
    </label>`).join('');
}

function renderSetup() {
  const quizzes = quizStore.all();
  const quiz = quizStore.find(setupDraft.quizId);
  setupDraft.quizId = quiz.id;
  const questionCount = quiz.questions.length;
  const nameInputs = setupDraft.names.map((name, index) => `
    <label class="player-input">
      <span class="player-input-number">${index + 1}</span>
      <input type="text" value="${escapeHtml(name)}" placeholder="Hráč ${index + 1}" data-input="player-name" data-index="${index}" autocomplete="off" enterkeyhint="next">
    </label>`).join('');

  app.innerHTML = `
    ${topBar({ title: 'Nová hra', backHash: '#/' })}
    <section class="stack">
      <div class="card">
        <h2 class="card-title">Test</h2>
        <div class="quiz-choices">${quizChoicesHtml(quizzes, quiz.id)}</div>
      </div>
      <div class="card">
        <h2 class="card-title">Počet účastníků</h2>
        <div class="stepper">
          <button class="stepper-btn" data-action="change-player-count" data-offset="-1" ${setupDraft.names.length <= PLAYER_LIMITS.min ? 'disabled' : ''} aria-label="Ubrat">−</button>
          <span class="stepper-value">${setupDraft.names.length}</span>
          <button class="stepper-btn" data-action="change-player-count" data-offset="1" ${setupDraft.names.length >= PLAYER_LIMITS.max ? 'disabled' : ''} aria-label="Přidat">+</button>
        </div>
      </div>
      <div class="card">
        <h2 class="card-title">Jména</h2>
        <div class="player-inputs">${nameInputs}</div>
      </div>
      <label class="card toggle">
        <span><strong>Zamíchat otázky</strong><br><span class="muted">${questionCount} ${pluralizeQuestions(questionCount)} v náhodném pořadí</span></span>
        <input type="checkbox" data-input="shuffle" ${setupDraft.shuffle ? 'checked' : ''}>
        <span class="switch" aria-hidden="true"></span>
      </label>
      <div class="actionbar">
        <button class="btn btn-primary btn-lg" data-action="start-game" ${questionCount ? '' : 'disabled'}>
          ${questionCount ? `Spustit kvíz · ${questionCount} ${pluralizeQuestions(questionCount)}` : 'Nejdřív přidej otázky'}
        </button>
      </div>
    </section>`;
}

function gameHeader(game) {
  const progress = ((game.index + (game.phase === 'answer' ? 0 : 1)) / game.questions.length) * 100;
  return `
    <header class="game-header">
      <div class="game-header-row">
        <span class="game-counter">Otázka <strong>${game.index + 1}</strong> / ${game.questions.length}</span>
        <button class="icon-btn" data-action="quit-game" aria-label="Ukončit hru">X</button>
      </div>
      <div class="progress"><div class="progress-bar" style="width:${progress}%"></div></div>
    </header>`;
}

function renderGame() {
  const game = gameStore.load();
  if (!game) return navigate('#/');
  const phases = { answer: renderAnswerPhase, reveal: renderRevealPhase, standings: renderStandingsPhase, final: renderFinal };
  phases[game.phase](game);
}

function renderAnswerPhase(game) {
  const question = currentQuestion(game);
  const rows = game.players.map((player) => `
      <li class="answer-row ${player.id in game.answers ? 'answered' : ''}">
        <span class="answer-name">${escapeHtml(player.name)}</span>
        <div class="answer-buttons">
          ${OPTION_LETTERS.map((letter, index) => `
            <button class="choice choice-${index} ${game.answers[player.id] === index ? 'selected' : ''}" data-action="set-answer" data-player="${player.id}" data-value="${index}">${letter}</button>`).join('')}
        </div>
      </li>`).join('');
  const remaining = game.players.length - answeredCount(game);

  app.innerHTML = `
    ${gameHeader(game)}
    <section class="stack">
      <article class="question-card ${questionSizeClass(question.text)}">
        <p>${multiline(question.text)}</p>
      </article>
      <ol class="option-list">${optionListHtml(question)}</ol>
      <h2 class="section-title">Odpovědi <span class="muted">${answeredCount(game)}/${game.players.length}</span></h2>
      <ul class="answer-list">${rows}</ul>
      <div class="actionbar">
        <button class="btn btn-gold btn-lg" data-action="reveal" ${remaining ? 'disabled' : ''}>
          ${remaining ? `Chybí ještě ${remaining} ${pluralizeAnswers(remaining)}` : 'Odhalit správnou odpověď'}
        </button>
      </div>
    </section>`;
}

function optionListHtml(question, { revealed = false, votes = [] } = {}) {
  return question.options.map((option, index) => {
    const state = revealed ? (index === question.correct ? 'is-correct' : 'is-wrong') : '';
    const voteBadge = revealed ? `<span class="option-votes">${votes[index] || 0}×</span>` : '';
    return `
      <li class="option ${state}" style="animation-delay:${0.15 + index * 0.1}s">
        <span class="letter letter-${index}">${optionLetter(index)}</span>
        <span class="option-text">${escapeHtml(option)}</span>
        ${voteBadge}
      </li>`;
  }).join('');
}

function votesPerOption(game) {
  return OPTION_LETTERS.map((_, index) => game.players.filter((player) => game.answers[player.id] === index).length);
}

function pluralizeQuestions(count) {
  if (count === 1) return 'otázka';
  if (count >= 2 && count <= 4) return 'otázky';
  return 'otázek';
}

function pluralizeAnswers(count) {
  if (count === 1) return 'odpověď';
  if (count < 5) return 'odpovědi';
  return 'odpovědí';
}

function renderRevealPhase(game) {
  const question = currentQuestion(game);
  const correctCount = game.players.filter((player) => isCorrect(game, player)).length;
  const rows = game.players.map((player, index) => {
    const correct = isCorrect(game, player);
    return `
      <li class="result-row ${correct ? 'correct' : 'wrong'}" style="animation-delay:${0.6 + index * 0.08}s">
        <span class="result-icon">${correct ? '√' : 'x'}</span>
        <span class="answer-name">${escapeHtml(player.name)}</span>
        <span class="letter letter-${game.answers[player.id]} small">${optionLetter(game.answers[player.id])}</span>
        <span class="result-points">${correct ? '+1' : '0'}</span>
      </li>`;
  }).join('');

  app.innerHTML = `
    ${gameHeader(game)}
    <section class="stack">
      <div class="reveal">
        <span class="reveal-label">Správná odpověď</span>
        <span class="reveal-value">${optionLetter(question.correct)}</span>
        <span class="reveal-text">${escapeHtml(question.options[question.correct])}</span>
      </div>
      <details class="question-recap">
        <summary>Znění otázky</summary>
        <p>${multiline(question.text)}</p>
      </details>
      <ol class="option-list">${optionListHtml(question, { revealed: true, votes: votesPerOption(game) })}</ol>
      ${question.note ? `<article class="note-card"><span class="note-label">Zajímavost</span><p>${multiline(question.note)}</p></article>` : ''}
      <h2 class="section-title">Trefilo se <span class="muted">${correctCount}/${game.players.length}</span></h2>
      <ul class="result-list">${rows}</ul>
      <div class="actionbar actionbar-split">
        <button class="btn btn-ghost" data-action="undo-reveal">Opravit</button>
        <button class="btn btn-primary btn-lg" data-action="show-standings">Pořadí &gt;&gt;</button>
      </div>
    </section>`;
}

function standingsRows(game) {
  const previous = previousStandings(game);
  const previousIndex = Object.fromEntries(previous.map((entry, index) => [entry.player.id, index]));
  const previousRank = Object.fromEntries(previous.map((entry) => [entry.player.id, entry.rank]));

  return currentStandings(game).map((entry, index) => {
    const movement = previousRank[entry.player.id] - entry.rank;
    const gained = entry.score - (game.previousScores[entry.player.id] ?? 0);
    const movementBadge = movement > 0 ? `<span class="move up">▲${movement}</span>` : movement < 0 ? `<span class="move down">▼${-movement}</span>` : '<span class="move same">–</span>';
    return `
      <li class="standing-row rank-${entry.rank}" data-from="${previousIndex[entry.player.id]}" data-to="${index}"
          style="transform:translateY(${previousIndex[entry.player.id] * STANDINGS_ROW_HEIGHT}px)">
        <span class="standing-rank">${entry.rank}.</span>
        <span class="standing-name">${escapeHtml(entry.player.name)}</span>
        ${movementBadge}
        ${gained ? '<span class="gain">+1</span>' : ''}
        <span class="standing-score" data-from-score="${entry.score - gained}" data-to-score="${entry.score}">${entry.score - gained}</span>
      </li>`;
  }).join('');
}

function renderStandingsPhase(game) {
  app.innerHTML = `
    ${gameHeader(game)}
    <section class="stack">
      <h2 class="screen-title">Pořadí po ${game.index + 1}. otázce</h2>
      <ol class="standings" style="height:${game.players.length * STANDINGS_ROW_HEIGHT}px">${standingsRows(game)}</ol>
      <div class="actionbar">
        <button class="btn btn-primary btn-lg" data-action="next-question">
          ${isLastQuestion(game) ? '*** Konečné výsledky ***' : 'Další otázka &gt;&gt;'}
        </button>
      </div>
    </section>`;
  animateStandings();
}

function animateStandings() {
  setTimeout(() => {
    app.querySelectorAll('.standing-row').forEach((row) => {
      row.style.transform = `translateY(${row.dataset.to * STANDINGS_ROW_HEIGHT}px)`;
    });
  }, STANDINGS_ANIMATION_DELAY_MS);
  setTimeout(() => {
    app.querySelectorAll('.standing-score').forEach((score) => {
      if (score.dataset.fromScore === score.dataset.toScore) return;
      score.textContent = score.dataset.toScore;
      score.classList.add('bump');
    });
  }, SCORE_COUNT_DELAY_MS);
}

function podiumHtml(entries) {
  const podiumOrder = [entries[1], entries[0], entries[2]].filter(Boolean);
  return podiumOrder.map((entry) => `
    <div class="podium-step place-${entry.rank}">
      <span class="podium-name">${escapeHtml(entry.player.name)}</span>
      <span class="podium-score">${entry.score} b.</span>
      <div class="podium-block">${entry.rank}</div>
    </div>`).join('');
}

function renderFinal(game) {
  const entries = currentStandings(game);
  const rest = entries.slice(3).map((entry) => `
    <li class="final-row"><span class="standing-rank">${entry.rank}.</span><span class="standing-name">${escapeHtml(entry.player.name)}</span><span class="standing-score">${entry.score}</span></li>`).join('');
  const winners = entries.filter((entry) => entry.rank === 1).map((entry) => escapeHtml(entry.player.name)).join(' & ');

  app.innerHTML = `
    <section class="stack final">
      <div class="confetti" aria-hidden="true">${confettiHtml()}</div>
      <div class="hero-badge">Konec kvízu</div>
      <h1 class="screen-title big">Vítěz Tour de Kunka</h1>
      <p class="winner-name">${winners}</p>
      <div class="podium">${podiumHtml(entries)}</div>
      ${rest ? `<ol class="final-list">${rest}</ol>` : ''}
      <div class="actionbar actionbar-split">
        <button class="btn btn-ghost" data-action="finish-game">Domů</button>
        <button class="btn btn-primary btn-lg" data-action="restart-game">Nová hra</button>
      </div>
    </section>`;
}

function confettiHtml() {
  const colors = ['#f5b700', '#e3263b', '#22c55e', '#38bdf8', '#ffffff'];
  return Array.from({ length: CONFETTI_PIECES }, (_, index) => `
    <i style="left:${Math.random() * 100}%;background:${colors[index % colors.length]};animation-delay:${Math.random() * 2.5}s;animation-duration:${2.5 + Math.random() * 2.5}s"></i>`).join('');
}

function updateGame(mutate) {
  const game = gameStore.load();
  const phaseBefore = game.phase;
  mutate(game);
  gameStore.save(game);
  render({ keepScroll: game.phase === phaseBefore });
}

function saveQuestionForm(form) {
  const data = new FormData(form);
  const question = normalizeQuestion({
    id: form.dataset.id,
    text: data.get('text'),
    options: OPTION_LETTERS.map((_, index) => data.get(`option-${index}`)),
    correct: Number(data.get('correct')),
    note: data.get('note'),
  });
  if (!isCompleteQuestion(question)) return showToast('Vyplň otázku i všechny tři možnosti');
  questionStore.upsert(form.dataset.quiz, question);
  showToast('Otázka uložena');
  navigate('#/admin');
}

function exportQuestions() {
  const quiz = quizStore.find(adminQuizId);
  const payload = quiz.questions.map(({ text, options, correct, note }) => ({ text, options, correct, note }));
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const link = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: `tour-de-kunka-${quiz.id}.json` });
  link.click();
  URL.revokeObjectURL(link.href);
}

async function importQuestions(input) {
  const [file] = input.files;
  if (!file) return;
  try {
    const parsed = JSON.parse(await file.text());
    if (!Array.isArray(parsed)) throw new Error('not an array');
    const questions = parsed.map(normalizeQuestion).filter(isCompleteQuestion);
    if (!confirm(`Načíst ${questions.length} otázek a nahradit stávající otázky tohoto testu?`)) return;
    quizStore.changeQuestions(adminQuizId, () => questions);
    showToast(`Naimportováno ${questions.length} otázek`);
    render();
  } catch {
    showToast('Soubor se nepodařilo načíst');
  } finally {
    input.value = '';
  }
}

function startGame() {
  const names = setupDraft.names.map((name, index) => name.trim() || `Hráč ${index + 1}`);
  if (gameStore.load() && !confirm('Rozehraná hra bude přepsána. Pokračovat?')) return;
  gameStore.save(createGame(names, quizStore.find(setupDraft.quizId), setupDraft.shuffle));
  navigate('#/game');
}

function resizePlayerCount(offset) {
  const count = Math.min(PLAYER_LIMITS.max, Math.max(PLAYER_LIMITS.min, setupDraft.names.length + offset));
  setupDraft.names = Array.from({ length: count }, (_, index) => setupDraft.names[index] ?? '');
  render({ keepScroll: true });
}

const clickActions = {
  'select-quiz': (el) => { adminQuizId = el.dataset.id; render({ keepScroll: true }); },
  'edit-question': (el) => navigate(`#/admin/edit/${adminQuizId}/${el.dataset.id}`),
  'move-question': (el) => { questionStore.move(adminQuizId, el.dataset.id, Number(el.dataset.offset)); render({ keepScroll: true }); },
  'delete-question': (el) => {
    if (!confirm('Opravdu smazat tuto otázku?')) return;
    questionStore.remove(adminQuizId, el.dataset.id);
    render({ keepScroll: true });
  },
  'export-questions': exportQuestions,
  'reset-questions': () => {
    if (!confirm('Nahradit otázky tohoto testu výchozí sadou? Vlastní úpravy v něm se ztratí.')) return;
    quizStore.resetToDefaults(adminQuizId);
    render();
  },
  'change-player-count': (el) => resizePlayerCount(Number(el.dataset.offset)),
  'start-game': startGame,
  'set-answer': (el) => updateGame((game) => { game.answers[el.dataset.player] = Number(el.dataset.value); }),
  reveal: () => updateGame(revealAnswer),
  'undo-reveal': () => updateGame(undoReveal),
  'show-standings': () => updateGame((game) => { game.phase = 'standings'; }),
  'next-question': () => updateGame((game) => {
    if (isLastQuestion(game)) game.phase = 'final';
    else advanceToNextQuestion(game);
  }),
  'quit-game': () => {
    if (!confirm('Ukončit hru? Postup zůstane uložený a můžeš se k němu vrátit.')) return;
    navigate('#/');
  },
  'finish-game': () => { gameStore.clear(); navigate('#/'); },
  'delete-saved-game': () => {
    if (!confirm('Smazat rozehranou hru? Postup se nenávratně ztratí.')) return;
    gameStore.clear();
    render();
  },
  'restart-game': () => {
    const game = gameStore.load();
    setupDraft.names = game.players.map((player) => player.name);
    gameStore.clear();
    navigate('#/setup');
  },
};

const inputActions = {
  'player-name': (el) => { setupDraft.names[Number(el.dataset.index)] = el.value; },
  shuffle: (el) => { setupDraft.shuffle = el.checked; },
  quiz: (el) => { setupDraft.quizId = el.value; render({ keepScroll: true }); },
};

app.addEventListener('click', (event) => {
  const target = event.target.closest('[data-action]');
  if (target && !target.disabled) clickActions[target.dataset.action]?.(target);
});

app.addEventListener('input', (event) => inputActions[event.target.dataset.input]?.(event.target));

app.addEventListener('change', (event) => {
  if (event.target.dataset.input === 'import-questions') importQuestions(event.target);
});

app.addEventListener('submit', (event) => {
  event.preventDefault();
  if (event.target.dataset.form === 'question') saveQuestionForm(event.target);
});

app.addEventListener('keydown', (event) => {
  if (event.key !== 'Enter' || event.target.dataset.input !== 'player-name') return;
  event.preventDefault();
  const next = app.querySelector(`[data-input="player-name"][data-index="${Number(event.target.dataset.index) + 1}"]`);
  if (next) next.focus();
  else event.target.blur();
});

let wakeLock = null;

async function updateWakeLock(shouldHold) {
  if (!('wakeLock' in navigator)) return;
  try {
    if (shouldHold && !wakeLock) {
      wakeLock = await navigator.wakeLock.request('screen');
      wakeLock.addEventListener('release', () => { wakeLock = null; });
    } else if (!shouldHold && wakeLock) {
      await wakeLock.release();
    }
  } catch {
    wakeLock = null;
  }
}

document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') updateWakeLock(currentRoute().section === 'game');
});

const CLOCK_TICK_MS = 10000;
const clockElement = document.getElementById('clock');
const updateClock = () => { clockElement.textContent = new Date().toLocaleTimeString('cs-CZ', { hour: '2-digit', minute: '2-digit' }); };
updateClock();
setInterval(updateClock, CLOCK_TICK_MS);

window.addEventListener('hashchange', () => render());
const addedQuestionCount = quizStore.addNewDefaultQuestions();
render();
if (addedQuestionCount) showToast(`Přibyly nové otázky: ${addedQuestionCount}`);
