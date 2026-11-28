import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';
import { GameCell, GameField, GameResult, Sign } from '../../core/models/game.models';
import { GameFieldStartState, GameResultInitValue, Player } from '../../app.config';
import { LoaderService } from '../../core/components/loader/loader.service';
import { Difficulty, isDraw, selectBotMove, winner, winningLine } from './game-ai';

@Injectable({ providedIn: 'root' })
export class GameService {
  private gameField$$ = new BehaviorSubject<GameField>(this.freshBoard());
  private playerSymbol$$ = new BehaviorSubject<string>('X');
  private horizontalLine$$ = new BehaviorSubject<string>('');
  private diagonalLine$$ = new BehaviorSubject<string>('');
  private isEndGame$$ = new BehaviorSubject<boolean>(false);
  private isBotThinking$$ = new BehaviorSubject<boolean>(false);
  private gameResult$$ = new BehaviorSubject<GameResult>({ ...GameResultInitValue });

  readonly gameField$: Observable<GameField> = this.gameField$$.asObservable();
  readonly playerSymbol$: Observable<string> = this.playerSymbol$$.asObservable();
  readonly diagonalLine$: Observable<string> = this.diagonalLine$$.asObservable();
  readonly horizontalLine$: Observable<string> = this.horizontalLine$$.asObservable();
  readonly isEndGame$: Observable<boolean> = this.isEndGame$$.asObservable();
  readonly isBotThinking$: Observable<boolean> = this.isBotThinking$$.asObservable();
  readonly gameResult$: Observable<GameResult> = this.gameResult$$.asObservable();

  playerRole: Sign = '';
  difficulty: Difficulty = 'medium';
  private gameActive = false;
  private botTimer: ReturnType<typeof setTimeout> | null = null;

  constructor(private loaderService: LoaderService) {}

  private freshBoard(): GameField {
    return GameFieldStartState.map(cell => ({ ...cell }));
  }

  startGameWithRobot(): void {
    this.gameActive = true;
    this.playerRole = Player.player1;
    this.playAgain();
  }

  changePlayerSymbol(symbol: string): void {
    if (symbol === 'X' || symbol === 'O') this.playerSymbol$$.next(symbol);
  }

  setDifficulty(difficulty: Difficulty): void {
    if (!['easy', 'medium', 'hard'].includes(difficulty)) return;
    if (this.difficulty === difficulty) return;
    this.difficulty = difficulty;
    this.playAgain(); // Changing difficulty starts a fresh round.
  }

  playerMove({ id }: GameCell): void {
    const board = this.gameField$$.value;
    // Validate against CURRENT game state, not a possibly stale cell passed by the UI.
    if (!this.gameActive || this.isBotThinking$$.value || this.isEndGame$$.value ||
        !Number.isInteger(id) || id < 0 || id >= board.length || board[id].sign !== '') return;

    this.placeMove(id, Player.player1);
    if (this.finishIfNeeded()) return;

    // Lock synchronously so even two taps in the same browser frame cannot both play.
    this.isBotThinking$$.next(true);
    this.loaderService.showLoader();
    this.botTimer = setTimeout(() => this.completeBotTurn(), 500);
  }

  private completeBotTurn(): void {
    this.botTimer = null;
    if (!this.gameActive || !this.isBotThinking$$.value || this.isEndGame$$.value) return;

    try {
      const board = this.gameField$$.value.map(cell => cell.sign);
      const move = selectBotMove(board, this.difficulty);
      if (move !== null && this.gameField$$.value[move].sign === '') {
        this.placeMove(move, Player.player2);
      }
      this.finishIfNeeded();
    } finally {
      this.isBotThinking$$.next(false);
      this.loaderService.hideLoader();
    }
  }

  private placeMove(id: number, player: Player): void {
    const next = this.gameField$$.value.map(cell =>
      cell.id === id ? { ...cell, sign: player } : { ...cell }
    );
    this.gameField$$.next(next);
  }

  private finishIfNeeded(): boolean {
    const board = this.gameField$$.value.map(cell => cell.sign);
    const winningPlayer = winner(board);
    const draw = isDraw(board);
    if (!winningPlayer && !draw) return false;

    const result: GameResult = {
      isP1Win: winningPlayer === Player.player1,
      isP2Win: winningPlayer === Player.player2,
      isDraw: draw
    };
    const line = winningLine(board);
    if (line) this.markWinningLine(line);
    this.gameResult$$.next(result);
    this.isEndGame$$.next(true);
    return true;
  }

  private markWinningLine(line: readonly [number, number, number]): void {
    const key = line.join(',');
    const horizontal: { [key: string]: string } = {
      '0,1,2': 'line1', '3,4,5': 'line2', '6,7,8': 'line3',
      '0,3,6': 'line6', '1,4,7': 'line7', '2,5,8': 'line8'
    };
    if (horizontal[key]) this.horizontalLine$$.next(horizontal[key]);
    else this.diagonalLine$$.next(key === '0,4,8' ? 'line4' : 'line5');
  }

  private cancelBotTurn(): void {
    if (this.botTimer !== null) {
      clearTimeout(this.botTimer);
      this.botTimer = null;
    }
    this.isBotThinking$$.next(false);
    this.loaderService.hideLoader();
  }

  playAgain(): void {
    this.cancelBotTurn();
    this.gameField$$.next(this.freshBoard());
    this.horizontalLine$$.next('');
    this.diagonalLine$$.next('');
    this.gameResult$$.next({ ...GameResultInitValue });
    this.isEndGame$$.next(false);
  }

  stopGame(): void {
    this.gameActive = false;
    this.playAgain();
  }
}
