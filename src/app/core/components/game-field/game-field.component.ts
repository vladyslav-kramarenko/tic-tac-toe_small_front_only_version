import { Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
import { Observable } from 'rxjs';
import { GameCell, GameField } from '../../models/game.models';
import { GameService } from '../../../features/game/game.service';

@Component({
  selector: 'app-game-field',
  templateUrl: './game-field.component.html',
  styleUrls: ['./game-field.component.scss']
})
export class GameFieldComponent implements OnInit {
  @Input() gameField$!: Observable<GameField>;
  @Input() playerSymbol$!: Observable<string>;
  @Input() locked = false;
  @Output() playersMove = new EventEmitter<GameCell>();

  horizontalLine$!: Observable<string>;
  diagonalLine$!: Observable<string>;
  playersSymbol$!: Observable<string>;

  constructor(private gameService: GameService) {}

  ngOnInit(): void {
    this.playersSymbol$ = this.gameService.playerSymbol$;
    this.horizontalLine$ = this.gameService.horizontalLine$;
    this.diagonalLine$ = this.gameService.diagonalLine$;
  }

  onCellHandler(cell: GameCell): void {
    if (!this.locked && !cell.sign) this.playersMove.emit(cell);
  }
}
