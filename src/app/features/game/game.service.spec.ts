import { fakeAsync, tick } from '@angular/core/testing';
import { LoaderService } from '../../core/components/loader/loader.service';
import { GameField } from '../../core/models/game.models';
import { GameService } from './game.service';

describe('GameService: turn order and lifecycle', () => {
  let game: GameService;
  let latest: GameField;
  let thinking: boolean;
  let loader: boolean;

  beforeEach(() => {
    const loading = new LoaderService();
    game = new GameService(loading);
    game.gameField$.subscribe(value => latest = value);
    game.isBotThinking$.subscribe(value => thinking = value);
    loading.isLoaderVisible$.subscribe(value => loader = value);
    game.startGameWithRobot();
  });

  afterEach(() => game.stopGame());

  it('locks immediately after the first human move', fakeAsync(() => {
    game.playerMove({ id: 0, sign: '' });
    game.playerMove({ id: 1, sign: '' });
    game.playerMove({ id: 2, sign: '' });

    expect(latest.filter(cell => !!cell.sign).length).toBe(1);
    expect(latest[0].sign).toBe('player1');
    expect(latest[1].sign).toBe('');
    expect(thinking).toBeTrue();
    expect(loader).toBeTrue();

    tick(500);
    expect(thinking).toBeFalse();
    expect(loader).toBeFalse();
    expect(latest.filter(cell => !!cell.sign).length).toBe(2);
    expect(latest.filter(cell => cell.sign === 'player2').length).toBe(1);
  }));

  it('rejects clicks on an occupied cell', fakeAsync(() => {
    game.playerMove({ id: 4, sign: '' });
    tick(500);
    game.playerMove({ id: 4, sign: '' });
    expect(latest[4].sign).toBe('player1');
    expect(latest.filter(cell => !!cell.sign).length).toBe(2);
  }));

  it('cancels an obsolete bot move when restarting', fakeAsync(() => {
    game.playerMove({ id: 0, sign: '' });
    game.playAgain();
    tick(800);
    expect(latest.every(cell => !cell.sign)).toBeTrue();
    expect(thinking).toBeFalse();
    expect(loader).toBeFalse();
  }));

  it('cancels an obsolete bot move when leaving the game', fakeAsync(() => {
    game.playerMove({ id: 0, sign: '' });
    game.stopGame();
    tick(800);
    expect(latest.every(cell => !cell.sign)).toBeTrue();
    game.playerMove({ id: 0, sign: '' });
    expect(latest.every(cell => !cell.sign)).toBeTrue();
  }));

  it('changing difficulty resets the round without leaving the game', fakeAsync(() => {
    game.playerMove({ id: 1, sign: '' });
    game.setDifficulty('hard');
    expect(game.difficulty).toBe('hard');
    expect(latest.every(cell => !cell.sign)).toBeTrue();
    tick(600);
    expect(latest.every(cell => !cell.sign)).toBeTrue();
    game.playerMove({ id: 0, sign: '' });
    expect(latest[0].sign).toBe('player1');
    tick(500);
    expect(latest.filter(cell => !!cell.sign).length).toBe(2);
  }));

  it('ignores out-of-range and stale coordinates', () => {
    game.playerMove({ id: -1, sign: '' });
    game.playerMove({ id: 9, sign: '' });
    game.playerMove({ id: 1.5, sign: '' });
    expect(latest.every(cell => !cell.sign)).toBeTrue();
  });
});
