import { GameController } from './controller.mjs';

const game = document.querySelector('#game-screen');
const about = document.querySelector('#about-screen');
const missing = document.querySelector('#not-found-screen');
const path = location.pathname.replace(/\/+$/, '') || '/';
const gamePaths = new Set(['/', '/game_room', '/game_room/start', '/game_room/bot_confrontation']);

document.querySelector('#footer-year').textContent = String(new Date().getFullYear());

if (gamePaths.has(path)) {
  game.hidden = false;
  about.hidden = true;
  missing.hidden = true;
  mountGame();
} else if (path === '/terms_and_conditions') {
  game.hidden = true;
  about.hidden = false;
  missing.hidden = true;
  document.title = 'About & privacy — Tic Tac Toe';
} else {
  game.hidden = true;
  about.hidden = true;
  missing.hidden = false;
  document.title = 'Page not found — Tic Tac Toe';
}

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

  const difficultyCopy = {
    easy: 'Just for fun. The bot picks a random empty square.',
    medium: 'A clever opponent that sees the obvious moves.',
    hard: 'The bot thinks ahead. Can you force a draw?'
  };

  const controller = new GameController({ onChange: render });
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
      tile.setAttribute('aria-label',
        'Row ' + row + ', column ' + col + ', ' +
        (player === null ? 'empty' : symbol + (player === 'human' ? ' (your mark)' : ' (bot mark)'))
      );
      tile.classList.toggle('winner', state.winningCells.includes(index));
    }

    for (const level of levels) {
      level.setAttribute('aria-pressed', String(level.dataset.difficulty === state.difficulty));
    }
    for (const mark of marks) mark.checked = mark.value === state.mark;
    for (const mark of quickMarks) {
      mark.setAttribute('aria-pressed', String(mark.dataset.mark === state.mark));
    }
    difficultyDescription.textContent = difficultyCopy[state.difficulty];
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
      status.textContent = state.result === 'win' ? 'You win!' :
        state.result === 'loss' ? 'Bot wins!' : "It's a draw!";
      description.textContent = 'Play another round? The board is yours.';
    } else if (waiting) {
      status.textContent = 'Bot is thinking…';
      description.textContent = 'Your next move is coming up.';
    } else {
      status.textContent = 'Your turn';
      description.textContent = state.board.every(cell => cell === null)
        ? 'Choose an empty square to begin.'
        : 'Pick any empty square.';
    }
  }
}
