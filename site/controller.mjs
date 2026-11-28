import { chooseBotMove, isDraw, winner, winningLine } from './engine.mjs';

const DIFFICULTIES = ['easy', 'medium', 'hard'];
const MARKS = ['X', 'O'];

/**
 * Framework-independent state machine. Scheduler is injected for deterministic tests.
 * A bot response is delayed for UX, but human input is locked immediately.
 */
export class GameController {
  constructor({
    onChange = () => {},
    schedule = (fn, ms) => setTimeout(fn, ms),
    cancel = id => clearTimeout(id),
    random = Math.random,
    botDelay = 500
  } = {}) {
    this.onChange = onChange;
    this.schedule = schedule;
    this.cancel = cancel;
    this.random = random;
    this.botDelay = botDelay;
    this.difficulty = 'medium';
    this.mark = 'X';
    this.score = { wins: 0, draws: 0, losses: 0 };
    this.disposed = false;
    this.pending = null;
    this.reset();
  }

  snapshot() {
    return {
      board: [...this.board],
      difficulty: this.difficulty,
      mark: this.mark,
      phase: this.phase,
      result: this.result,
      winningCells: this.winningCells ? [...this.winningCells] : [],
      score: { ...this.score }
    };
  }

  emit() {
    if (!this.disposed) this.onChange(this.snapshot());
  }

  cancelPending() {
    if (this.pending !== null) {
      this.cancel(this.pending);
      this.pending = null;
    }
  }

  reset() {
    if (this.disposed) return;
    this.cancelPending();
    this.board = Array(9).fill(null);
    this.phase = 'human';
    this.result = null;
    this.winningCells = null;
    this.emit();
  }

  setDifficulty(next) {
    if (!DIFFICULTIES.includes(next) || this.disposed) return false;
    if (this.difficulty !== next) {
      this.difficulty = next;
      this.reset();
    }
    return true;
  }

  setMark(next) {
    if (!MARKS.includes(next) || this.disposed) return false;
    if (this.mark !== next) {
      this.mark = next;
      this.reset();
    }
    return true;
  }

  finishIfTerminal() {
    const victor = winner(this.board);
    if (victor === null && !isDraw(this.board)) return false;
    this.phase = 'finished';
    this.result = victor === 'human' ? 'win' : victor === 'bot' ? 'loss' : 'draw';
    this.winningCells = winningLine(this.board);
    if (this.result === 'win') this.score.wins++;
    else if (this.result === 'loss') this.score.losses++;
    else this.score.draws++;
    return true;
  }

  play(index) {
    if (this.disposed || this.phase !== 'human' ||
        !Number.isInteger(index) || index < 0 || index > 8 ||
        this.board[index] !== null) return false;

    this.board[index] = 'human';
    if (this.finishIfTerminal()) {
      this.emit();
      return true;
    }

    // Synchronous lock prevents rapid double taps during the bot delay.
    this.phase = 'bot';
    this.emit();
    this.pending = this.schedule(() => {
      this.pending = null;
      if (this.disposed || this.phase !== 'bot') return;
      const choice = chooseBotMove(this.board, this.difficulty, this.random);
      if (choice !== null && this.board[choice] === null) this.board[choice] = 'bot';
      if (!this.finishIfTerminal()) this.phase = 'human';
      this.emit();
    }, this.botDelay);
    return true;
  }

  dispose() {
    this.cancelPending();
    this.disposed = true;
    this.onChange = () => {};
  }
}
