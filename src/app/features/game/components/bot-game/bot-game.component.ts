import { Component, OnDestroy, OnInit } from '@angular/core';
import { ButtonName, RouterLinks } from '../../../../app.config';
import { GameService } from '../../game.service';
import { Difficulty } from '../../game-ai';
import { Observable } from 'rxjs';
import { GameCell, GameField, GameResult, Sign } from '../../../../core/models/game.models';
import { CanComponentDeactivate } from '../../../../core/models/can-component-deactivate.interface';

@Component({
  selector: 'app-bot-game',
  templateUrl: './bot-game.component.html',
  styleUrls: ['./bot-game.component.scss']
})
export class BotGameComponent implements OnInit, CanComponentDeactivate, OnDestroy {
  readonly buttonName = ButtonName;
  readonly routerLinks = RouterLinks;
  readonly linkForBackButton = ['/', RouterLinks.gameRoom, RouterLinks.start];

  gameField$!: Observable<GameField>;
  playerSymbol$!: Observable<string>;
  isEndGame$!: Observable<boolean>;
  isBotThinking$!: Observable<boolean>;
  gameResult$!: Observable<GameResult>;
  playerRole: Sign = '';
  difficulty: Difficulty = 'medium';

  constructor(private gameService: GameService) {}

  ngOnInit(): void {
    this.gameService.startGameWithRobot();
    this.gameField$ = this.gameService.gameField$;
    this.playerSymbol$ = this.gameService.playerSymbol$;
    this.isEndGame$ = this.gameService.isEndGame$;
    this.isBotThinking$ = this.gameService.isBotThinking$;
    this.gameResult$ = this.gameService.gameResult$;
    this.playerRole = this.gameService.playerRole;
    this.difficulty = this.gameService.difficulty;
  }

  onCellHandler(cell: GameCell): void {
    this.gameService.playerMove(cell);
  }

  onDifficultyChange(next: Difficulty): void {
    this.gameService.setDifficulty(next);
    this.difficulty = this.gameService.difficulty;
  }

  onPreferredSymbol(symbol: string): void {
    this.gameService.changePlayerSymbol(symbol);
  }

  onPlayAgain(): void {
    this.gameService.playAgain();
  }

  canDeactivate(): boolean {
    this.gameService.stopGame();
    return true;
  }

  ngOnDestroy(): void {
    this.gameService.stopGame();
  }
}
