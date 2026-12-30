import type { Preset } from "@src/services/tanstack/user/preset";
import type { PlannedDay } from "@src/pages/dashboard/preset/components/form/hook";
import type { TableActions } from "../../../context/actions";
import { Cell, Row, type CellOption } from "../@shared/data";

/** Fila de los días de la semana: cabecera de cada columna y preset del día */
export class PresetRow extends Row<PresetCell> {
  // Fecha ("YYYY-MM-DD") -> lo planificado ese día, si tiene comidas
  private days: Map<string, PlannedDay>;

  constructor({ label, days }: { label: string; days: Map<string, PlannedDay> }) {
    super({ id: "INPUT_PRESET", label });
    this.days = days;
  }

  protected override createCell(date: string) {
    return new PresetCell(this, date, this.days.get(date));
  }
}

export class PresetCell extends Cell {
  /** Lo que se guarda en un preajuste. undefined: el día no tiene comidas, o aún no han llegado */
  readonly planned?: PlannedDay;

  constructor(row: PresetRow, date: string, planned?: PlannedDay) {
    super(row, date);
    this.planned = planned;
  }

  override get canCopy() {
    return true;
  }

  override get options(): CellOption[] {
    if (!this.planned) return [];
    return [
      {
        command: "createPreset",
        label: "data:dashboardTable.legend.createPreset",
        run: (actions) => this.saveAsPreset(actions),
      },
    ];
  }

  /** Pone en el día las comidas, el comentario y los HC del preset */
  apply(preset: Preset, actions: TableActions) {
    return actions.applyPreset({ date: this.day, preset });
  }

  /** Lleva el día al formulario de preajustes, para guardarlo como uno nuevo */
  saveAsPreset(actions: TableActions) {
    if (this.planned) actions.openPresetForm(this.planned);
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
