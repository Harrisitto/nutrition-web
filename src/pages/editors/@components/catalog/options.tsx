import { useTranslation } from "react-i18next";
import type { CatalogKind, EditorCatalogItem } from "@src/services/tanstack/data/editorCatalogs";

/** Opciones de un desplegable: los publicados y el que ya está puesto, aunque se haya retirado */
export const CatalogOptions = ({
  kind,
  items,
  currentId,
}: {
  kind: CatalogKind;
  items: EditorCatalogItem[];
  currentId: number | null;
}) => {
  const { t } = useTranslation();
  return items
    .filter((item) => item.status === "published" || item.id === currentId)
    .map((item) => (
      <option key={item.id} value={item.id}>
        {item.name}
        {item.status === "retired" && ` ${t(`data:databaseEditors.catalog.${kind}.retiredSuffix`)}`}
      </option>
    ));
};
