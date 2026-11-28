import { GameController } from './controller.mjs';
import { normalizeLanguage, supportedLanguages, translate } from './i18n.mjs';

const root = document.documentElement;
const game = document.querySelector('#game-screen');
const about = document.querySelector('#about-screen');
const missing = document.querySelector('#not-found-screen');
const path = location.pathname.replace(/\/+$/, '') || '/';
const gamePaths = new Set(['/', '/game_room', '/game_room/start', '/game_room/bot_confrontation']);
const languageSelect = document.querySelector('#language-select');
const themeSelect = document.querySelector('#theme-select');
const themeIcon = document.querySelector('#theme-icon');
const colorMeta = document.querySelector('meta[name="theme-color"]');
const systemTheme = window.matchMedia('(prefers-color-scheme: dark)');
let language = 'en';
let themePreference = 'system';
let refreshGame = () => {};

function readSetting(key) {
  try { return localStorage.getItem(key); } catch (_) { return null; }
}
function storeSetting(key, value) {
  try { localStorage.setItem(key, value); } catch (_) {}
}
const t = (key, values) => translate(language, key, values);

function renderTheme() {
  const dark = themePreference === 'dark' ||
    (themePreference === 'system' && systemTheme.matches);
  const effective = dark ? 'dark' : 'light';
  root.dataset.theme = effective;
  root.style.colorScheme = effective;
  themeSelect.value = themePreference;
  themeIcon.textContent = { system: '◐', light: '☀', dark: '☾' }[themePreference];
  themeSelect.setAttribute('title', t('themeLabel') + ': ' + t('theme' + themePreference[0].toUpperCase() + themePreference.slice(1)));
  if (colorMeta) colorMeta.setAttribute('content', dark ? '#101624' : '#f8f7f2');
}

function changeTheme(next, save = true) {
  if (!['system', 'light', 'dark'].includes(next)) return;
  themePreference = next;
  if (save) storeSetting('ttt-theme', next);
  renderTheme();
}

function renderLanguage() {
  root.lang = language;
  languageSelect.value = language;
  for (const el of document.querySelectorAll('[data-i18n]')) {
    el.textContent = t(el.dataset.i18n);
  }
  for (const el of document.querySelectorAll('[data-i18n-aria]')) {
    el.setAttribute('aria-label', t(el.dataset.i18nAria));
  }
  const titleKey = path === '/terms_and_conditions'
    ? 'aboutPageTitle'
    : gamePaths.has(path) ? 'pageTitle' : 'notFoundPageTitle';
  document.title = t(titleKey);
  const description = document.querySelector('meta[name="description"]');
  if (description) description.setAttribute('content', t('pageDescription'));
  const ogTitle = document.querySelector('meta[property="og:title"]');
  if (ogTitle) ogTitle.setAttribute('content', t('pageTitle'));
  const ogDescription = document.querySelector('meta[property="og:description"]');
  if (ogDescription) ogDescription.setAttribute('content', t('pageDescription'));
  renderTheme();
  refreshGame();
}

function changeLanguage(next, save = true) {
  if (!supportedLanguages.includes(next)) return;
  language = next;
  if (save) storeSetting('ttt-language', next);
  renderLanguage();
}
languageSelect.addEventListener('input', () => changeLanguage(languageSelect.value));
languageSelect.addEventListener('change', () => changeLanguage(languageSelect.value));
themeSelect.addEventListener('input', () => changeTheme(themeSelect.value));
themeSelect.addEventListener('change', () => changeTheme(themeSelect.value));
systemTheme.addEventListener('change', () => {
  if (themePreference === 'system') renderTheme();
});

const storedLang = readSetting('ttt-language');
const preferredLanguages = navigator.languages || [navigator.language || 'en'];
const firstSupported = preferredLanguages
  .map(value => String(value).toLowerCase().split(/[-_]/)[0])
  .find(value => supportedLanguages.includes(value)) || 'en';
language = storedLang && supportedLanguages.includes(storedLang)
  ? storedLang : normalizeLanguage(firstSupported);
const storedTheme = readSetting('ttt-theme');
themePreference = ['system', 'light', 'dark'].includes(storedTheme) ? storedTheme : 'system';

document.querySelector('#footer-year').textContent = String(new Date().getFullYear());
game.hidden = !gamePaths.has(path);
about.hidden = path !== '/terms_and_conditions';
missing.hidden = gamePaths.has(path) || path === '/terms_and_conditions';
renderLanguage();

if (gamePaths.has(path)) mountGame();

function mountGame() {
  const tiles = [...document.querySelectorAll('[data-cell]')];
  const levels = [...document.querySelectorAll('[data-difficulty]')];
  const marks = [...document.querySelectorAll('input[name="mark"]')];
  const quickMarks = [...document.querySelectorAll('button[data-mark]')];
  const status = document.querySelector('#arena-title');
  const description = document.querySelector('#turn-description');
  const turnLight = document.querySelector('#turn-light');
  const difficultyDescription = document.querySelector('#difficulty-description');
  const playerSymbol = document.querySelector('#player-symbol');
  const botSymbol = document.querySelector('#bot-symbol');
  let lastState = null;

  const controller = new GameController({ onChange: render });
  refreshGame = () => { if (lastState) render(lastState); };
  for (const tile of tiles) {
    tile.addEventListener('click', () => controller.play(Number(tile.dataset.cell)));
  }
  for (const level of levels) {
    level.addEventListener('click', () => controller.setDifficulty(level.dataset.difficulty));
  }
  for (const mark of marks) {
    mark.addEventListener('change', () => {
      if (mark.checked) controller.setMark(mark.value);
    });
  }
  for (const mark of quickMarks) {
    mark.addEventListener('click', () => controller.setMark(mark.dataset.mark));
  }
  document.querySelector('#reset-button').addEventListener('click', () => controller.reset());
  window.addEventListener('pagehide', () => controller.dispose());

  function render(state) {
    lastState = state;
    const humanSymbol = state.mark === 'X' ? '×' : '○';
    const otherSymbol = state.mark === 'X' ? '○' : '×';
    playerSymbol.textContent = humanSymbol;
    botSymbol.textContent = otherSymbol;

    for (const tile of tiles) {
      const index = Number(tile.dataset.cell);
      const player = state.board[index];
      const symbol = player === 'human' ? humanSymbol : player === 'bot' ? otherSymbol : '';
      const row = Math.floor(index / 3) + 1;
      const col = (index % 3) + 1;
      tile.dataset.value = player || '';
      tile.querySelector('span').textContent = symbol;
      tile.disabled = state.phase !== 'human' || player !== null;
      const key = player === null ? 'rowEmpty' : player === 'human' ? 'rowHuman' : 'rowBot';
      tile.setAttribute('aria-label', t(key, { row, col, mark: symbol }));
      tile.classList.toggle('winner', state.winningCells.includes(index));
    }

    for (const level of levels) {
      level.setAttribute('aria-pressed', String(level.dataset.difficulty === state.difficulty));
    }
    for (const mark of marks) mark.checked = mark.value === state.mark;
    for (const mark of quickMarks) {
      mark.setAttribute('aria-pressed', String(mark.dataset.mark === state.mark));
    }
    difficultyDescription.textContent = t(state.difficulty + 'Hint');
    for (const key of ['wins', 'draws', 'losses']) {
      for (const score of document.querySelectorAll('[data-score="' + key + '"]')) {
        score.textContent = String(state.score[key]);
      }
    }

    const waiting = state.phase === 'bot';
    const finished = state.phase === 'finished';
    turnLight.classList.toggle('waiting', waiting);
    turnLight.classList.toggle('finished', finished);

    if (finished) {
      status.textContent = t(state.result === 'win' ? 'turnWin' : state.result === 'loss' ? 'turnLoss' : 'turnDraw');
      description.textContent = t('turnFinishHint');
    } else if (waiting) {
      status.textContent = t('turnBot');
      description.textContent = t('turnBotHint');
    } else {
      status.textContent = t('turnYour');
      description.textContent = t(state.board.every(cell => cell === null) ? 'turnStart' : 'turnPick');
    }
  }
}
