import type { TableActions } from "../../../context/actions";
import { Cell, Row } from "../@shared/data";

/** Fila del documento adjunto a cada día */
export class DocumentRow extends Row<DocumentCell> {
  // Nombre del documento, para el texto de lo copiado
  readonly nameOf: (id: string) => string;
  // Fecha ("YYYY-MM-DD") -> user_planning_days.document_id
  private documents: Map<string, string | null>;

  constructor(props: {
    label: string;
    documents: Map<string, string | null>;
    nameOf: (id: string) => string;
  }) {
    const { label, documents, nameOf } = props;
    super({ id: "INPUT_DOCUMENT", label });
    this.documents = documents;
    this.nameOf = nameOf;
  }

  protected override createCell(date: string) {
    return new DocumentCell(this, date, this.documents.get(date) || null);
  }
}

export class DocumentCell extends Cell {
  declare readonly row: DocumentRow;
  readonly documentId: string | null;

  constructor(row: DocumentRow, date: string, documentId: string | null) {
    super(row, date);
    this.documentId = documentId;
  }

  override get canCopy() {
    return true;
  }

  protected override get detail() {
    return this.documentId ? this.row.nameOf(this.documentId) : "";
  }

  override copyTo(targets: Cell[], actions: TableActions) {
    for (const target of targets) {
      if (!(target instanceof DocumentCell)) continue;
      actions.savePlaning({ date: target.day, document_id: this.documentId });
    }
  }
}
