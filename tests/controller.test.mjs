import test from 'node:test';
import assert from 'node:assert/strict';
import { GameController } from '../site/controller.mjs';

function harness() {
  const scheduled = new Map();
  const states = [];
  let id = 0;
  const game = new GameController({
    onChange: state => states.push(state),
    schedule: fn => { scheduled.set(++id, fn); return id; },
    cancel: key => scheduled.delete(key),
    random: () => 0,
    botDelay: 500
  });
  const flush = () => {
    const tasks = [...scheduled.entries()];
    scheduled.clear();
    tasks.forEach(([, fn]) => fn());
  };
  return { game, states, scheduled, flush };
}

test('rapid taps do not give the player two turns', () => {
  const { game, flush } = harness();
  assert.equal(game.play(0), true);
  assert.equal(game.snapshot().phase, 'bot');
  assert.equal(game.play(1), false);
  assert.equal(game.play(2), false);
  assert.equal(game.snapshot().board.filter(Boolean).length, 1);
  flush();
  assert.equal(game.snapshot().phase, 'human');
  assert.equal(game.snapshot().board.filter(Boolean).length, 2);
});

test('occupied and out-of-range cells are rejected', () => {
  const { game, flush } = harness();
  for (const id of [-1, 9, 1.5, NaN]) assert.equal(game.play(id), false);
  assert.equal(game.play(0), true);
  flush();
  assert.equal(game.play(0), false);
});

test('reset cancels pending bot moves and clears the board', () => {
  const { game, scheduled, flush } = harness();
  game.play(0);
  assert.equal(scheduled.size, 1);
  game.reset();
  assert.equal(scheduled.size, 0);
  flush();
  assert.deepEqual(game.snapshot().board, Array(9).fill(null));
  assert.equal(game.snapshot().phase, 'human');
});

test('changing difficulty or symbol starts a clean round', () => {
  const { game, scheduled } = harness();
  game.play(0);
  assert.equal(game.setDifficulty('hard'), true);
  assert.equal(game.snapshot().difficulty, 'hard');
  assert.equal(scheduled.size, 0);
  assert.equal(game.snapshot().board.filter(Boolean).length, 0);
  game.play(4);
  assert.equal(game.setMark('O'), true);
  assert.equal(game.snapshot().mark, 'O');
  assert.equal(scheduled.size, 0);
  assert.equal(game.snapshot().phase, 'human');
});

test('finishing a round increments score once and locks further moves', () => {
  const { game } = harness();
  game.board = ['human', 'human', null, 'bot', 'bot', null, null, null, null];
  assert.equal(game.play(2), true);
  const final = game.snapshot();
  assert.equal(final.result, 'win');
  assert.equal(final.phase, 'finished');
  assert.deepEqual(final.winningCells, [0, 1, 2]);
  assert.equal(final.score.wins, 1);
  assert.equal(game.play(5), false);
  assert.equal(game.snapshot().score.wins, 1);
  game.reset();
  assert.equal(game.snapshot().score.wins, 1);
});

test('disposing cancels callbacks and prevents further game actions', () => {
  const { game, scheduled, flush } = harness();
  game.play(0);
  game.dispose();
  assert.equal(scheduled.size, 0);
  flush();
  assert.equal(game.play(1), false);
  assert.equal(game.setDifficulty('hard'), false);
});

test('callbacks receive immutable snapshots, not the original board', () => {
  const { game, states } = harness();
  const copy = game.snapshot();
  copy.board[0] = 'bot';
  copy.score.wins = 123;
  assert.equal(game.snapshot().board[0], null);
  assert.equal(game.snapshot().score.wins, 0);
  assert.ok(states.length > 0);
});

test('invalid difficulty and symbol choices do not change the game', () => {
  const { game } = harness();
  assert.equal(game.setDifficulty('impossible'), false);
  assert.equal(game.setMark('Z'), false);
  assert.equal(game.snapshot().difficulty, 'medium');
  assert.equal(game.snapshot().mark, 'X');
});
