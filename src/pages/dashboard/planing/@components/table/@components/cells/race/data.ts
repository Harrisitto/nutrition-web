import type FromDate from "@src/helpers/dates";
import { Cell, Row } from "../@shared/data";

/** Fila de las kcal ingeridas en las carreras. Sin editor: abrir la celda ejecuta `onAction` */
export class RaceRow extends Row<RaceCell> {
  // Fecha ("YYYY-MM-DD") -> kcal redondeadas
  private kcal: Map<string, number>;

  constructor(props: { label: string; kcal: Map<string, number>; onAction: (date: FromDate) => void }) {
    const { label, kcal, onAction } = props;
    super({ id: "INPUT_RACES", label });
    this.kcal = kcal;
    this.onAction = onAction;
  }

  protected override createCell(date: string) {
    return new RaceCell(this, date, this.kcal.get(date));
  }
}

export class RaceCell extends Cell {
  /** Kcal ingeridas en la carrera; undefined si ese día no hay carrera */
  readonly kcal?: number;

  constructor(row: RaceRow, date: string, kcal?: number) {
    super(row, date);
    this.kcal = kcal;
  }
}
