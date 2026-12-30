import type { RefObject } from "react";
import FromDate from "@src/helpers/dates";
import type { ConfigState } from "@src/store/slices/config/store";
import type { TableActions } from "../../../context/actions";
import type { CellView } from "../../../context/state";

export const ALL_IDS = {
  INPUT_PRESET: "preset",
  INPUT_AUTO_GENERATE: "autoGenerate",
  INPUT_MEAL: "meal",
  HEADER_TRAINING: "headerTraining",
  INPUT_TRAINING_HC: "trainingHc",
  INPUT_TRAINING_KCAL: "trainingKcal",
  INPUT_RACES: "races",
  HEADER_COMMENTS: "headerComments",
  INPUT_COMMENTS: "inputComments",
  INPUT_EVENTS: "inputEvents",
  INPUT_CUSTOM_URL: "inputCustomUrl",
  INPUT_DOCUMENT: "inputDocument",
} as const;

export type AllIdsValues = (typeof ALL_IDS)[keyof typeof ALL_IDS];

/** Algo que se puede hacer con una celda con una tecla. Lo leen el listener y la leyenda, que así no enseña nada que no funcione */
export interface CellOption {
  /** Su tecla, en `config.keyboardCommands.tableNavigation` */
  command: keyof ConfigState["keyboardCommands"]["tableNavigation"];
  /** Clave i18n de lo que hace, para la leyenda */
  label: string;
  run(actions: TableActions): void;
}

/** Una fila de la tabla: guarda los datos de la semana. Cada día se pide como `Cell` */
export abstract class Row<C extends Cell = Cell> {
  private id: AllIdsValues;
  isFullWidth: boolean;
  label: string;
  // Filas que no abren editor: al abrir la celda se ejecuta esto (p. ej. navegar)
  onAction?: (date: FromDate) => void;
  // Una celda por fecha: con la misma referencia, `memo` evita repintar las celdas que no cambian
  private cells = new Map<string, C>();

  constructor(props: {
    id: keyof typeof ALL_IDS;
    isFullWidth?: boolean;
    label: string;
  }) {
    const { id, isFullWidth = false, label } = props;
    this.id = ALL_IDS[id];
    this.isFullWidth = isFullWidth;
    this.label = label;
  }

  /** Se puede editar o abrir: todas menos las cabeceras */
  get isEditable() {
    return !this.isFullWidth;
  }

  getRowId() {
    return this.id;
  }

  getCellId(date: string) {
    return `${this.id}.${date}`;
  }

  /** Identifica la fila entre refetches: las instancias se reconstruyen, así que no vale la referencia */
  get key() {
    return this.getCellId("");
  }

  /** La celda de un día ("YYYY-MM-DD") */
  cell(date: string): C {
    let cell = this.cells.get(date);
    if (!cell) {
      cell = this.createCell(date);
      this.cells.set(date, cell);
    }
    return cell;
  }

  protected abstract createCell(date: string): C;
}

/**
 * Una fila en un día. Las clases no pueden usar hooks: lo que hay que hacer con la celda lo reciben
 * como `TableActions`. Por defecto no guarda nada que copiar
 */
export class Cell {
  readonly row: Row;
  /** "YYYY-MM-DD" */
  readonly date: string;
  private cachedDay?: FromDate;

  constructor(row: Row, date: string) {
    this.row = row;
    this.date = date;
  }

  get id() {
    return this.row.getCellId(this.date);
  }

  /** La fecha como FromDate; la misma instancia siempre, para usarla en dependencias */
  get day(): FromDate {
    return (this.cachedDay ??= new FromDate(this.date));
  }

  get canCopy() {
    return false;
  }

  /** Qué hace la tecla de abrir, en la leyenda */
  get openLabel() {
    return "data:dashboardTable.legend.open";
  }

  /** Lo que se puede hacer ahora con la celda, además de abrirla, copiarla y pegar. Lo que no se pueda, no sale */
  get options(): CellOption[] {
    return [];
  }

  /** Texto corto que identifica la celda fuera de la tabla (en el portapapeles) */
  get text() {
    return [this.row.label, this.detail].filter(Boolean).join(" · ");
  }

  /** Lo que `text` añade tras la etiqueta de la fila */
  protected get detail(): string {
    return "";
  }

  /**
   * Si `from` guarda el mismo tipo de dato que esta celda (p. ej. para pegar en ella lo copiado). Se compara
   * el id base, así que todas las filas de comida son compatibles entre sí, y lo mismo las horas de HC
   */
  accepts(from: Cell) {
    return this.row.getRowId() === from.row.getRowId();
  }

  /**
   * Copia lo de esta celda (el origen) en `targets`, que ya pasan `accepts(this)`. Lo decide el origen para
   * que varias copias puedan ir en una sola llamada. `withShift`: se ha pegado o soltado con Mayús
   */
  // Los parámetros son para las subclases, que sí copian
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  copyTo(_targets: Cell[], _actions: TableActions, _withShift: boolean): void {}
}

/** Celda con un valor en texto: se copia y sale en `text` */
export abstract class ValueCell extends Cell {
  /** "" si no hay dato */
  readonly value: string;

  constructor(row: Row, date: string, value: string) {
    super(row, date);
    this.value = value;
  }

  override get canCopy() {
    return true;
  }

  protected override get detail() {
    return this.value;
  }
}

/** Cabecera de sección: ocupa todo el ancho, sin datos */
export class HeaderRow extends Row {
  constructor(id: keyof typeof ALL_IDS, label: string) {
    super({ id, isFullWidth: true, label });
  }

  protected override createCell(date: string) {
    return new Cell(this, date);
  }
}

/** Lo que recibe el componente de cada celda */
export interface CellProps<C extends Cell = Cell> {
  cell: C;
  isEditing: boolean;
  isHighlighted: boolean;
}

/** Lo que recibe el editor de cada celda: lo monta DayCell mientras la celda está abierta */
export interface CellEditorProps<C extends Cell = Cell> {
  cell: C;
  /** Qué ha abierto la celda; null: su editor */
  view: CellView | null;
  /** La celda en la tabla, para lo que se abre junto a ella */
  cellRef: RefObject<HTMLElement | null>;
  onClose: () => void;
}
