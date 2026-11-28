import { Sign } from '../../core/models/game.models';

export type Difficulty = 'easy' | 'medium' | 'hard';
type PlayerSign = Exclude<Sign, ''>;

export const WIN_LINES: ReadonlyArray<readonly [number, number, number]> = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8],
  [0, 3, 6], [1, 4, 7], [2, 5, 8],
  [0, 4, 8], [2, 4, 6]
];

const MOVE_PREFERENCE = [4, 0, 2, 6, 8, 1, 3, 5, 7];

export function winningLine(board: ReadonlyArray<Sign>): readonly [number, number, number] | null {
  for (const line of WIN_LINES) {
    const [a, b, c] = line;
    if (board[a] !== '' && board[a] === board[b] && board[b] === board[c]) {
      return line;
    }
  }
  return null;
}

export function winner(board: ReadonlyArray<Sign>): Sign {
  const line = winningLine(board);
  return line ? board[line[0]] : '';
}

export function isDraw(board: ReadonlyArray<Sign>): boolean {
  return !winner(board) && board.every(cell => cell !== '');
}

function legalMoves(board: ReadonlyArray<Sign>): number[] {
  return MOVE_PREFERENCE.filter(index => board[index] === '');
}

function randomMove(board: ReadonlyArray<Sign>, random: () => number): number | null {
  const moves = legalMoves(board);
  if (!moves.length) return null;
  const sample = random();
  const index = Number.isFinite(sample) ? Math.min(moves.length - 1, Math.max(0, Math.floor(sample * moves.length))) : 0;
  return moves[index];
}

function winningMove(board: ReadonlyArray<Sign>, player: PlayerSign): number | null {
  for (const move of legalMoves(board)) {
    const next = [...board];
    next[move] = player;
    if (winner(next) === player) return move;
  }
  return null;
}

function minimax(board: Sign[], turn: PlayerSign, depth: number, alpha: number, beta: number): number {
  const victorious = winner(board);
  if (victorious === 'player2') return 10 - depth;
  if (victorious === 'player1') return depth - 10;
  if (board.every(cell => cell !== '')) return 0;

  if (turn === 'player2') {
    let best = -Infinity;
    for (const move of legalMoves(board)) {
      board[move] = 'player2';
      best = Math.max(best, minimax(board, 'player1', depth + 1, alpha, beta));
      board[move] = '';
      alpha = Math.max(alpha, best);
      if (beta <= alpha) break;
    }
    return best;
  }

  let best = Infinity;
  for (const move of legalMoves(board)) {
    board[move] = 'player1';
    best = Math.min(best, minimax(board, 'player2', depth + 1, alpha, beta));
    board[move] = '';
    beta = Math.min(beta, best);
    if (beta <= alpha) break;
  }
  return best;
}

/**
 * The human always plays player1; the bot is player2.
 * Easy: random legal move.
 * Medium: win now, block an immediate loss, otherwise favor the center/corners.
 * Hard: alpha-beta minimax; cannot lose against a legal sequence of human moves.
 * The original board is never mutated.
 */
export function selectBotMove(
  board: ReadonlyArray<Sign>,
  difficulty: Difficulty,
  random: () => number = Math.random
): number | null {
  if (board.length !== 9) throw new Error('A Tic Tac Toe board must have nine cells.');
  if (winner(board) || isDraw(board)) return null;

  if (difficulty === 'easy') return randomMove(board, random);

  if (difficulty === 'medium') {
    const finish = winningMove(board, 'player2');
    if (finish !== null) return finish;
    const block = winningMove(board, 'player1');
    if (block !== null) return block;
    return legalMoves(board)[0] ?? null;
  }

  const workingBoard = [...board];
  let bestMove: number | null = null;
  let bestScore = -Infinity;
  for (const move of legalMoves(workingBoard)) {
    workingBoard[move] = 'player2';
    const score = minimax(workingBoard, 'player1', 1, -Infinity, Infinity);
    workingBoard[move] = '';
    if (score > bestScore) {
      bestScore = score;
      bestMove = move;
    }
  }
  return bestMove;
}
