import type { TableActions } from "../../../context/actions";
import { Row, ValueCell, type ALL_IDS, type Cell } from "../@shared/data";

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

/**
 * El entreno de un día: kcal planificadas, las calculadas desde Health o Strava (solo lectura) y los HC de cada hora.
 * Las celdas lo guardan para pasar al guardar los valores anteriores
 */
export type TrainingDay = {
  kcal: number | null;
  calculated: number | null;
  hc: number[];
};

/** Una comida que reajusta el ajuste automático */
export type AdjustedMeal = {
  id: number;
  /** Ya está puesta y sin receta: no la pierde al reajustar */
  isWithoutRecipe: boolean;
};

/** Lo que reciben las dos filas de entreno */
interface TrainingRowProps {
  label: string;
  /** Fecha ("YYYY-MM-DD") -> entreno de ese día */
  days: Map<string, TrainingDay>;
  /** Las comidas que reajusta el ajuste automático */
  mealsOf: (date: string) => AdjustedMeal[];
}

abstract class TrainingRow<C extends NumericCell> extends Row<C> {
  readonly mealsOf: (date: string) => AdjustedMeal[];
  protected days: Map<string, TrainingDay>;

  constructor(id: keyof typeof ALL_IDS, { label, days, mealsOf }: TrainingRowProps) {
    super({ id, label });
    this.days = days;
    this.mealsOf = mealsOf;
  }
}

/** Fila de los HC de UNA hora de entrenamiento a lo largo de la semana */
export class TrainingHcRow extends TrainingRow<TrainingHcCell> {
  readonly trainingHour: number;

  constructor({ trainingHour, ...props }: TrainingRowProps & { trainingHour: number }) {
    super("INPUT_TRAINING_HC", props);
    this.trainingHour = trainingHour;
  }

  override getCellId(date: string) {
    return `${this.getRowId()}.${date}.${this.trainingHour}`;
  }

  protected override createCell(date: string) {
    return new TrainingHcCell(this, date, this.days.get(date));
  }
}

export class TrainingHcCell extends NumericCell {
  declare readonly row: TrainingHcRow;
  // El array de SU día: al guardar una hora se conservan las demás
  private hc: number[];
  private kcal: number;

  constructor(row: TrainingHcRow, date: string, day?: TrainingDay) {
    super(row, date, day?.hc[row.trainingHour]?.toString() ?? "");
    this.hc = day?.hc ?? [];
    this.kcal = day?.kcal ?? 0;
  }

  override save(value: number, actions: TableActions) {
    actions.saveTrainingHc({
      date: this.day,
      hc: this.getUpdatedArray(value),
      previousHc: this.hc.map((hour) => hour ?? 0),
      trainingKcal: this.kcal,
      meals: this.row.mealsOf(this.date),
    });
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

/** Fila de las kcal de entrenamiento planificadas, con las calculadas de cada día debajo */
export class TrainingKcalRow extends TrainingRow<TrainingKcalCell> {
  constructor(props: TrainingRowProps) {
    super("INPUT_TRAINING_KCAL", props);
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
  private previousKcal: number;

  constructor(row: TrainingKcalRow, date: string, day?: TrainingDay) {
    super(row, date, day ? (day.kcal?.toString() ?? "0") : "");
    this.calculated = day?.calculated;
    this.previousKcal = day?.kcal ?? 0;
  }

  // Con el ajuste automático activo también reajusta las comidas del día
  override save(value: number, actions: TableActions) {
    actions.saveTrainingKcal({
      date: this.day,
      kcal: value,
      previousKcal: this.previousKcal,
      meals: this.row.mealsOf(this.date),
    });
  }
}
