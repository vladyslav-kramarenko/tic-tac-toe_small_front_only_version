import test from 'node:test';
import assert from 'node:assert/strict';
import { WIN_LINES, winningLine, winner, isDraw, chooseBotMove, availableMoves } from '../site/engine.mjs';

const board = pattern => [...pattern].map(char =>
  char === 'X' ? 'human' : char === 'O' ? 'bot' : null
);

test('checks horizontal, vertical and diagonal wins', () => {
  assert.equal(winner(board('XXX......')), 'human');
  assert.equal(winner(board('O..O..O..')), 'bot');
  assert.deepEqual(winningLine(board('X...X...X')), [0, 4, 8]);
  assert.equal(WIN_LINES.length, 8);
});

test('recognizes a draw and prevents any terminal move', () => {
  const drawn = board('XOXXOOOXX');
  assert.equal(winner(drawn), null);
  assert.equal(isDraw(drawn), true);
  for (const difficulty of ['easy', 'medium', 'hard']) {
    assert.equal(chooseBotMove(drawn, difficulty), null);
  }
  assert.equal(chooseBotMove(board('XXX......'), 'hard'), null);
});

test('always chooses a legal, empty cell', () => {
  const state = board('XO.XO....');
  for (const difficulty of ['easy', 'medium', 'hard']) {
    const move = chooseBotMove(state, difficulty, () => 0.5);
    assert.ok(availableMoves(state).includes(move));
    assert.equal(state[move], null);
  }
});

test('easy mode uses deterministic injectable randomness', () => {
  assert.equal(chooseBotMove(board('XO.......'), 'easy', () => 0), 4);
  assert.equal(chooseBotMove(board('XO.......'), 'easy', () => 0.999), 7);
  assert.equal(chooseBotMove(board('XO.......'), 'easy', () => 5), 7);
});

test('medium wins before blocking an opponent', () => {
  assert.equal(chooseBotMove(board('OO.XX....'), 'medium'), 2);
  assert.equal(chooseBotMove(board('XX..O....'), 'medium'), 2);
  assert.equal(chooseBotMove(board('X........'), 'medium'), 4);
});

test('hard blocks threats and wins whenever it can', () => {
  assert.equal(chooseBotMove(board('XX..O....'), 'hard'), 2);
  assert.equal(chooseBotMove(board('OO.XX....'), 'hard'), 2);
});

test('hard never loses across every legal human-first game tree', () => {
  let terminalGames = 0;
  const visitHumanTurn = state => {
    for (const humanMove of availableMoves(state)) {
      const afterHuman = [...state];
      afterHuman[humanMove] = 'human';
      assert.notEqual(winner(afterHuman), 'human',
        'Hard bot must not allow a human win');
      if (isDraw(afterHuman)) {
        terminalGames++;
        continue;
      }
      const move = chooseBotMove(afterHuman, 'hard');
      assert.ok(availableMoves(afterHuman).includes(move));
      afterHuman[move] = 'bot';
      if (winner(afterHuman) === 'bot' || isDraw(afterHuman)) {
        terminalGames++;
        continue;
      }
      visitHumanTurn(afterHuman);
    }
  };
  visitHumanTurn(Array(9).fill(null));
  assert.ok(terminalGames >= 20);
});

test('strategy never mutates caller board', () => {
  const original = board('X...O....');
  const snapshot = [...original];
  chooseBotMove(original, 'hard');
  assert.deepEqual(original, snapshot);
});

test('fails clearly on malformed input or difficulty', () => {
  assert.throws(() => chooseBotMove([], 'hard'), /nine/);
  assert.throws(() => chooseBotMove(Array(9).fill('wrong'), 'easy'), /nine/);
  assert.throws(() => chooseBotMove(Array(9).fill(null), 'impossible'), /difficulty/);
});
