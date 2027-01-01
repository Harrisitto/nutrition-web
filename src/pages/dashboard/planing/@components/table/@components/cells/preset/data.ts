import type { PlannedDay } from "@src/pages/dashboard/preset/components/form/hook";
import type { Preset } from "@src/services/tanstack/user/preset";
import type { TableActions } from "../../../context/actions";
import type { CellView } from "../../../context/state";
import { Cell, Row, type CellOption } from "../@shared/data";

/** Lo que abre un día además de la lista de preajustes */
export const PRESET_VIEWS = {
  /** Guardar el día como preajuste */
  create: { isBesideCell: false },
} satisfies Record<string, CellView>;

/** Lo que un preajuste guarda de un día */
export interface PresetDay {
  /** Las comidas planificadas. Se guarda su tipo, el más parecido a lo pautado; sin tipo (null) se quedan fuera */
  meals: PlannedDay["meals"];
  comment: string;
  trainingHc: number[];
}

/** Fila de los días de la semana: cabecera de cada columna y preset del día */
export class PresetRow extends Row<PresetCell> {
  // Fecha ("YYYY-MM-DD") -> lo planificado ese día
  private days: Map<string, PresetDay>;

  constructor({ label, days }: { label: string; days: Map<string, PresetDay> }) {
    super({ id: "INPUT_PRESET", label });
    this.days = days;
  }

  protected override createCell(date: string) {
    return new PresetCell(this, date, this.days.get(date));
  }
}

export class PresetCell extends Cell {
  /** undefined: el día no tiene nada, o aún no ha llegado */
  readonly planned?: PresetDay;

  constructor(row: PresetRow, date: string, planned?: PresetDay) {
    super(row, date);
    this.planned = planned;
  }

  override get canCopy() {
    return true;
  }

  /** Hay algo que un preajuste pueda guardar */
  private get canCreatePreset() {
    const { planned } = this;
    if (!planned) return false;
    return planned.meals.some(({ type }) => type) || !!planned.comment || planned.trainingHc.some((hc) => hc > 0);
  }

  override get options(): CellOption[] {
    if (!this.canCreatePreset) return [];
    return [
      {
        command: "createPreset",
        label: "data:dashboardTable.legend.createPreset",
        run: (actions) => actions.open(this, PRESET_VIEWS.create),
      },
    ];
  }

  /** Pone en el día las comidas, el comentario y los HC del preset; false si falla */
  apply(preset: Preset, actions: TableActions) {
    return actions.applyPreset({ date: this.day, preset });
  }

  /** Guarda el día como preajuste, del cliente o de todos; false si falla */
  createPreset({ name, isForAll }: { name: string; isForAll: boolean }, actions: TableActions) {
    if (!this.planned) return Promise.resolve(false);
    const { comment, trainingHc } = this.planned;
    const meals = this.planned.meals.flatMap(({ meal_id, type }) => (type ? [{ meal_id, type_id: type.id }] : []));
    return actions.createPreset({ isForAll, preset: { name, comment, meals, training_hc: trainingHc } });
  }

  /** Borra las comidas y el resto de lo planificado en el día; false si falla */
  clear(actions: TableActions) {
    return actions.clearDay(this.day);
  }

  // Día en día: clona todas sus comidas
  override copyTo(targets: Cell[], actions: TableActions) {
    actions.cloneDay({
      from: this.date,
      to: targets.filter((target) => target instanceof PresetCell).map((target) => target.date),
    });
  }
}
