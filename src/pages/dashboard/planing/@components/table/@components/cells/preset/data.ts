import type { Preset } from "@src/services/tanstack/user/preset";
import type { TableActions } from "../../../context/actions";
import { Cell, Row } from "../@shared/data";

/** Fila de los días de la semana: cabecera de cada columna y preset del día */
export class PresetRow extends Row<PresetCell> {
  constructor(label: string) {
    super({ id: "INPUT_PRESET", label });
  }

  protected override createCell(date: string) {
    return new PresetCell(this, date);
  }
}

export class PresetCell extends Cell {
  override get canCopy() {
    return true;
  }

  /** Pone en el día las comidas, el comentario y los HC del preset */
  apply(preset: Preset, actions: TableActions) {
    return actions.applyPreset({ date: this.day, preset });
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
