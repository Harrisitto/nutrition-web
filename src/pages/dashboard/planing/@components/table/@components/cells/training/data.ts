import type { TableActions } from "../../../context/actions";
import { Cell, Row, ValueCell } from "../@shared/data";

/** Celda de un número de entreno */
export abstract class NumericCell extends ValueCell {
  abstract save(value: number, actions: TableActions): void;

  // Guarda cada destino: es el que sabe dónde va su número
  override copyTo(targets: Cell[], actions: TableActions) {
    for (const target of targets) {
      if (target instanceof NumericCell) target.save(Number(this.value) || 0, actions);
    }
  }
}

/** Fila de los HC de UNA hora de entrenamiento a lo largo de la semana */
export class TrainingHcRow extends Row<TrainingHcCell> {
  readonly trainingHour: number;
  // `training_hc` es un array por fecha: hace falta el array completo de cada día y no un único
  // `number[]`, porque sin la fecha no se puede saber sobre qué array hay que escribir
  private trainingByDate: Map<string, number[]>;

  constructor(trainingHour: number, label: string, trainingByDate: Map<string, number[]>) {
    super({ id: "INPUT_TRAINING_HC", label });
    this.trainingHour = trainingHour;
    this.trainingByDate = trainingByDate;
  }

  override getCellId(date: string) {
    return `${this.getRowId()}.${date}.${this.trainingHour}`;
  }

  protected override createCell(date: string) {
    return new TrainingHcCell(this, date, this.trainingByDate.get(date) ?? []);
  }
}

export class TrainingHcCell extends NumericCell {
  declare readonly row: TrainingHcRow;
  // El array de SU día: al guardar una hora se conservan las demás
  private hc: number[];

  constructor(row: TrainingHcRow, date: string, hc: number[]) {
    super(row, date, hc[row.trainingHour]?.toString() ?? "");
    this.hc = hc;
  }

  override save(value: number, actions: TableActions) {
    actions.saveTrainingHc(this.day, this.getUpdatedArray(value));
  }

  private getUpdatedArray(newValue: number) {
    const { trainingHour } = this.row;
    const updatedArray = [...this.hc];
    // Rellena los huecos intermedios para no generar un array disperso
    while (updatedArray.length <= trainingHour) updatedArray.push(0);
    updatedArray[trainingHour] = newValue;
    // Recorta los ceros finales para que la tabla no acumule filas vacías
    while (updatedArray.length > 0 && !updatedArray[updatedArray.length - 1]) {
      updatedArray.pop();
    }
    return updatedArray.map((val) => (isNaN(val) ? 0 : val));
  }
}

/** Kcal de entreno de un día: las planificadas y las calculadas desde Health o Strava (solo lectura) */
type TrainingDay = {
  kcal: number | null;
  calculated: number | null;
};

/** Fila de las kcal de entrenamiento planificadas, con las calculadas de cada día debajo */
export class TrainingKcalRow extends Row<TrainingKcalCell> {
  // Fecha ("YYYY-MM-DD") -> kcal de ese día
  private days: Map<string, TrainingDay>;

  constructor(label: string, days: Map<string, TrainingDay>) {
    super({ id: "INPUT_TRAINING_KCAL", label });
    this.days = days;
  }

  /** Si algún día de la semana tiene calculadas, todas las celdas reservan su línea para que no se descuadren */
  hasCalculatedKcal() {
    return Array.from(this.days.values()).some((day) => day.calculated !== null);
  }

  protected override createCell(date: string) {
    return new TrainingKcalCell(this, date, this.days.get(date));
  }
}

export class TrainingKcalCell extends NumericCell {
  declare readonly row: TrainingKcalRow;
  readonly calculated?: number | null;

  constructor(row: TrainingKcalRow, date: string, day?: TrainingDay) {
    super(row, date, day ? (day.kcal?.toString() ?? "0") : "");
    this.calculated = day?.calculated;
  }

  // Con el ajuste automático activo también reajusta las comidas del día
  override save(value: number, actions: TableActions) {
    actions.saveTrainingKcal(this.day, value);
  }
}
