import { Cell, Row } from "../@shared/data";

/** Fila del botón de generar las comidas de cada día. Sus celdas no guardan nada */
export class AutoGenerateRow extends Row {
  constructor(label: string) {
    super({ id: "INPUT_AUTO_GENERATE", label });
  }

  protected override createCell(date: string) {
    return new Cell(this, date);
  }
}
