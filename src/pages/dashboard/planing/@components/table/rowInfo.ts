import type FromDate from "@src/helpers/dates";
import type PlannedMeal from "@src/helpers/plannedMeal";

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

/**
 * BASE CLASS FOR CREATING SIMPLE INPUTS AND TEXTS
 */
export class RowInfo {
  private id: AllIdsValues;
  isEditable?: "numeric" | "text" | "meals" | "presets" | "action" | "document";
  isFullWidth: boolean = false;
  label: string = "";
  resume?: string;
  map: Map<string, string | number> = new Map();
  // Filas "action" que no abren editor: al abrir la celda se ejecuta esto (p. ej. navegar)
  onAction?: (date: FromDate) => void;
  // Convierte el valor guardado en `map` en texto legible (p. ej. el id de un documento en su nombre)
  private formatValue?: (value: string | number) => string;

  constructor(props: {
    id: keyof typeof ALL_IDS;
    isEditable?: "numeric" | "text" | "meals" | "presets" | "action" | "document";
    isFullWidth?: boolean;
    resume?: string;
    map?: Map<string, string | number>;
  }) {
    const { id, isEditable, isFullWidth = false, resume, map } = props;
    this.id = ALL_IDS[id];
    this.isEditable = isEditable;
    this.isFullWidth = isFullWidth;
    this.resume = resume;
    if (map) this.map = map;
  }

  addLabel(label: string) {
    this.label = label;
    return this;
  }

  addResume(resume: string) {
    this.resume = resume;
    return this;
  }

  addMap(data: Map<string, string | number> | [string, string | number][]) {
    this.map = data instanceof Map ? data : new Map(data);
    return this;
  }

  addAction(onAction: (date: FromDate) => void) {
    this.onAction = onAction;
    return this;
  }

  addDisplayFormat(formatValue: (value: string | number) => string) {
    this.formatValue = formatValue;
    return this;
  }

  /**
   * Texto corto que identifica la celda fuera de la tabla (p. ej. en el portapapeles): la etiqueta de la fila y
   * su valor. En las comidas el valor es el nombre del tipo de comida (CC1...), no su id
   */
  getDisplayText(date: string) {
    const raw = this.map.get(date) ?? "";
    const value = raw === "" ? "" : this.formatValue ? this.formatValue(raw) : String(raw);
    return [this.label, value].filter(Boolean).join(" · ");
  }

  getRowId() {
    return this.id;
  }

  getCellId(date: string) {
    return `${this.id}.${date}`;
  }

  /**
   * Si una celda de `other` guarda el mismo tipo de dato que una de esta fila (p. ej. para pegar en ella lo
   * copiado). Se compara el id base, así que todas las filas de comida (`MealRowInfo`) son compatibles entre sí,
   * y lo mismo las horas de HC (`TrainingHcRowInfo`). Una subclase puede sobrescribirlo para ser más estricta
   */
  isSameCell(other: RowInfo) {
    return this.id === other.getRowId();
  }
}

/**
 * CLASS USED WHEN PROGRAMMATIC ROW CREATION FOR MEALS IS NEEDED
 */
export class MealRowInfo extends RowInfo {
  mealId: number;
  // Fecha ("YYYY-MM-DD") -> comida de ese día
  private meals: Map<string, PlannedMeal>;

  constructor(mealId: number, meals = new Map<string, PlannedMeal>()) {
    super({
      id: "INPUT_MEAL",
      isEditable: "meals",
      isFullWidth: false,
    });
    this.mealId = mealId;
    this.meals = meals;
    // El valor de la celda es el nombre del tipo
    this.addMap(Array.from(meals, ([date, meal]) => [date, meal.typeName]));
  }

  /** La comida de ese día, o undefined si no hay */
  getMeal(date: string) {
    return this.meals.get(date);
  }

  /** Sin un tipo cercano, el nombre de la receta, como en la celda */
  override getDisplayText(date: string) {
    return this.map.get(date)
      ? super.getDisplayText(date)
      : [this.label, this.getMeal(date)?.recipeName].filter(Boolean).join(" · ");
  }

  /** Si algún día de la semana tiene comida, todas las celdas reservan sus dos líneas para que no se descuadren */
  hasMeals() {
    return this.meals.size > 0;
  }

  override getCellId(date: string) {
    return `${this.getRowId()}.${date}.${this.mealId}`;
  }
}

/**
 * CLASS USED WHEN PROGRAMMATIC ROW CREATION FOR TRAINING HC IS NEEDED
 */
export class TrainingHcRowInfo extends RowInfo {
  trainingHour: number;
  // La fila representa UNA hora de entrenamiento a lo largo de las 7 fechas de
  // la semana, mientras que `training_hc` es un array por fecha. Por eso hace
  // falta el array completo de cada día y no un único `number[]`: sin la fecha
  // no se puede saber sobre qué array hay que escribir.
  private trainingByDate: Map<string, number[]>;

  constructor(
    trainingHour: number,
    trainingByDate: Map<string, number[]> = new Map(),
  ) {
    super({
      id: "INPUT_TRAINING_HC",
      isEditable: "numeric",
      isFullWidth: false,
    });
    this.trainingHour = trainingHour;
    this.trainingByDate = trainingByDate;
  }

  override getCellId(date: string) {
    return `${this.getRowId()}.${date}.${this.trainingHour}`;
  }

  getUpdatedArray(date: string, newValue: number) {
    const updatedArray = [...(this.trainingByDate.get(date) ?? [])];
    // Rellena los huecos intermedios para no generar un array disperso
    while (updatedArray.length <= this.trainingHour) updatedArray.push(0);
    updatedArray[this.trainingHour] = newValue;
    // Recorta los ceros finales para que la tabla no acumule filas vacías
    while (updatedArray.length > 0 && !updatedArray[updatedArray.length - 1]) {
      updatedArray.pop();
    }
    return updatedArray.map((val) => (isNaN(val) ? 0 : val));
  }
}

/** Kcal de entreno calculadas desde Health o Strava (solo lectura) */
type CalculatedTraining = {
  kcal: number | null;
};

/** Fila de las kcal de entrenamiento planificadas, con las calculadas de cada día debajo */
export class TrainingKcalRowInfo extends RowInfo {
  // Fecha ("YYYY-MM-DD") -> calculadas de ese día
  private calculatedByDate: Map<string, CalculatedTraining>;

  constructor(calculatedByDate: Map<string, CalculatedTraining>) {
    super({
      id: "INPUT_TRAINING_KCAL",
      isEditable: "numeric",
      isFullWidth: false,
    });
    this.calculatedByDate = calculatedByDate;
  }

  getCalculated(date: string) {
    return this.calculatedByDate.get(date);
  }

  /** Si algún día de la semana tiene calculadas, todas las celdas reservan su línea para que no se descuadren */
  hasCalculatedKcal() {
    return Array.from(this.calculatedByDate.values()).some((day) => day.kcal !== null);
  }
}
