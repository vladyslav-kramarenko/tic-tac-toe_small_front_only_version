import { Difficulty, isDraw, selectBotMove, winner, winningLine } from './game-ai';
import { Sign } from '../../core/models/game.models';

type Board = Sign[];

function board(cells: string): Board {
  const chars: { [key: string]: Sign } = { X: 'player1', O: 'player2', '.': '' };
  return cells.split('').map(char => chars[char]);
}

describe('Tic Tac Toe bot strategy', () => {
  it('finds horizontal, vertical and diagonal winners', () => {
    expect(winner(board('XXX......'))).toBe('player1');
    expect(winner(board('O..O..O..'))).toBe('player2');
    expect(winningLine(board('X...X...X'))).toEqual([0, 4, 8]);
  });

  it('recognizes a draw without inventing a winner', () => {
    const state = board('XOXXOOOXX');
    expect(winner(state)).toBe('');
    expect(isDraw(state)).toBeTrue();
    expect(selectBotMove(state, 'hard')).toBeNull();
  });

  it('never plays into an occupied cell', () => {
    const state = board('XXXXXXXX.');
    // Terminal boards must not allow any further moves.
    expect(selectBotMove(state, 'easy')).toBeNull();
    const legal = board('XO.XO....');
    for (const difficulty of ['easy', 'medium', 'hard'] as Difficulty[]) {
      const move = selectBotMove(legal, difficulty, () => 0);
      expect(move).not.toBeNull();
      expect(legal[move!]).toBe('');
    }
  });

  it('easy uses randomness over the empty squares', () => {
    const state = board('XO.......');
    expect(selectBotMove(state, 'easy', () => 0)).toBe(4); // center first
    expect(selectBotMove(state, 'easy', () => 0.999)).toBe(7); // last available
  });

  it('medium finishes a winning line before doing anything else', () => {
    expect(selectBotMove(board('OO.XX....'), 'medium')).toBe(2);
  });

  it('medium blocks an immediate human victory', () => {
    expect(selectBotMove(board('XX..O....'), 'medium')).toBe(2);
  });

  it('medium prefers the center when no tactics are urgent', () => {
    expect(selectBotMove(board('X........'), 'medium')).toBe(4);
  });

  it('hard blocks a forced immediate win', () => {
    expect(selectBotMove(board('XX..O....'), 'hard')).toBe(2);
  });

  it('hard cannot lose from any legal human-first line', () => {
    const visit = (state: Board): void => {
      const result = winner(state);
      expect(result).not.toBe('player1');
      if (result || isDraw(state)) return;

      // It is always the human's turn at the start of this recursive step.
      for (let i = 0; i < 9; i++) {
        if (state[i]) continue;
        const afterHuman = [...state];
        afterHuman[i] = 'player1';
        expect(winner(afterHuman)).not.toBe('player1');
        if (isDraw(afterHuman)) continue;
        const botMove = selectBotMove(afterHuman, 'hard');
        expect(botMove).not.toBeNull();
        expect(afterHuman[botMove!]).toBe('');
        afterHuman[botMove!] = 'player2';
        visit(afterHuman);
      }
    };
    visit(board('.........'));
  });

  it('does not mutate the board while searching', () => {
    const initial = board('X...O....');
    const before = [...initial];
    selectBotMove(initial, 'hard');
    expect(initial).toEqual(before);
  });

  it('rejects invalid board sizes', () => {
    expect(() => selectBotMove([], 'hard')).toThrowError(/nine cells/);
  });
});
