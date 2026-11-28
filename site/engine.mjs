/** Pure game rules. No DOM, Angular, packages, or remote calls. */
export const WIN_LINES = Object.freeze([
  [0, 1, 2], [3, 4, 5], [6, 7, 8],
  [0, 3, 6], [1, 4, 7], [2, 5, 8],
  [0, 4, 8], [2, 4, 6]
]);

// Prefer center, then corners, then edges when equally good.
const PREFERRED_MOVES = [4, 0, 2, 6, 8, 1, 3, 5, 7];
const ROLES = ['human', 'bot', null];

function validateBoard(board) {
  if (!Array.isArray(board) || board.length !== 9 ||
      board.some(cell => !ROLES.includes(cell))) {
    throw new TypeError('Board must have nine human, bot or empty cells');
  }
}

export function winningLine(board) {
  validateBoard(board);
  return WIN_LINES.find(([a, b, c]) =>
    board[a] !== null && board[a] === board[b] && board[b] === board[c]
  ) ?? null;
}

export function winner(board) {
  const line = winningLine(board);
  return line ? board[line[0]] : null;
}

export function isDraw(board) {
  return winner(board) === null && board.every(cell => cell !== null);
}

export function availableMoves(board) {
  validateBoard(board);
  return PREFERRED_MOVES.filter(index => board[index] === null);
}

function winningMove(board, role) {
  for (const move of availableMoves(board)) {
    const next = [...board];
    next[move] = role;
    if (winner(next) === role) return move;
  }
  return null;
}

function minimax(board, turn, depth, alpha, beta) {
  const victor = winner(board);
  if (victor === 'bot') return 10 - depth;
  if (victor === 'human') return depth - 10;
  if (board.every(cell => cell !== null)) return 0;

  if (turn === 'bot') {
    let best = -Infinity;
    for (const move of availableMoves(board)) {
      board[move] = 'bot';
      best = Math.max(best, minimax(board, 'human', depth + 1, alpha, beta));
      board[move] = null;
      alpha = Math.max(alpha, best);
      if (beta <= alpha) break;
    }
    return best;
  }
  let best = Infinity;
  for (const move of availableMoves(board)) {
    board[move] = 'human';
    best = Math.min(best, minimax(board, 'bot', depth + 1, alpha, beta));
    board[move] = null;
    beta = Math.min(beta, best);
    if (beta <= alpha) break;
  }
  return best;
}

/** Returns the index of an empty cell, or null if the game has ended. */
export function chooseBotMove(board, difficulty = 'medium', random = Math.random) {
  validateBoard(board);
  if (!['easy', 'medium', 'hard'].includes(difficulty)) {
    throw new RangeError('Unknown difficulty');
  }
  if (winner(board) !== null || isDraw(board)) return null;

  const moves = availableMoves(board);
  if (difficulty === 'easy') {
    const sample = Number(random());
    const index = Number.isFinite(sample)
      ? Math.max(0, Math.min(moves.length - 1, Math.floor(sample * moves.length)))
      : 0;
    return moves[index];
  }
  if (difficulty === 'medium') {
    return winningMove(board, 'bot') ??
      winningMove(board, 'human') ??
      moves[0];
  }

  let best = -Infinity;
  let selected = null;
  const working = [...board];
  for (const move of moves) {
    working[move] = 'bot';
    const score = minimax(working, 'human', 1, -Infinity, Infinity);
    working[move] = null;
    if (score > best) {
      best = score;
      selected = move;
    }
  }
  return selected;
}
