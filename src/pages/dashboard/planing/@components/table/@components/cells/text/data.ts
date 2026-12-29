import type { TableActions } from "../../../context/actions";
import { Row, ValueCell, type ALL_IDS, type Cell } from "../@shared/data";

// Solo se aceptan enlaces https; vacío borra el enlace
const isValidHttpsUrl = (value: string) => {
  if (/\s/.test(value)) return false;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && url.hostname.includes(".");
  } catch {
    return false;
  }
};

/** Fila de un texto libre del día (comentario, evento o enlace) */
export class TextRow extends Row<TextCell> {
  readonly placeholder: string;
  /** Columna de user_planing donde se guarda */
  readonly column: "comment" | "event" | "custom_url";
  private values: Map<string, string | null>;

  constructor(props: {
    id: keyof typeof ALL_IDS;
    label: string;
    placeholder: string;
    column: "comment" | "event" | "custom_url";
    values: Map<string, string | null>;
  }) {
    const { id, label, placeholder, column, values } = props;
    super({ id, label });
    this.placeholder = placeholder;
    this.column = column;
    this.values = values;
  }

  protected override createCell(date: string) {
    return new TextCell(this, date, this.values.get(date) ?? "");
  }
}

export class TextCell extends ValueCell {
  declare readonly row: TextRow;

  isValid(value: string) {
    return this.row.column !== "custom_url" || !value || isValidHttpsUrl(value);
  }

  save(value: string, actions: TableActions) {
    const date = this.day;
    switch (this.row.column) {
      case "comment":
        actions.savePlaning({ date, comment: value });
        break;
      case "event":
        actions.savePlaning({ date, event: value });
        break;
      case "custom_url":
        actions.savePlaning({ date, custom_url: value || null });
        break;
    }
  }

  // Guarda cada destino: es el que sabe en qué columna
  override copyTo(targets: Cell[], actions: TableActions) {
    for (const target of targets) {
      if (target instanceof TextCell) target.save(this.value, actions);
    }
  }
}
