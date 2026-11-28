import { Component, EventEmitter, Input, Output } from '@angular/core';
import { GameCell } from '../../../models/game.models';
import { Observable } from 'rxjs';

@Component({
  selector: 'app-game-cell',
  templateUrl: './game-cell.component.html',
  styleUrls: ['./game-cell.component.scss']
})
export class GameCellComponent {
  @Input() cell!: GameCell;
  @Input() playerSymbol$!: Observable<string>;
  @Input() locked = false;
  @Output() playerMove = new EventEmitter<GameCell>();

  get cellLabel(): string {
    const row = Math.floor(this.cell.id / 3) + 1;
    const column = (this.cell.id % 3) + 1;
    const occupant = this.cell.sign === 'player1' ? 'your move'
      : this.cell.sign === 'player2' ? 'bot move' : 'empty';
    return `Row ${row}, column ${column}, ${occupant}`;
  }

  onCellClickHandler(): void {
    if (!this.locked && !this.cell.sign) this.playerMove.emit(this.cell);
  }
}
