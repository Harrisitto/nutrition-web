import { useTranslation } from "react-i18next";
import { useEditorIngredientOptions } from "@src/services/tanstack/data/editorIngredients";
import { CatalogDialog } from "../catalog/catalogDialog";
import { MAX_UNITS } from "./form";

export type IngredientCatalogKind = "units" | "weighingStates" | "sources";

// La ventana de unidades, de estados de pesaje o de fuentes, con su lista: al abrirla se vuelve a pedir
export const IngredientCatalogDialog = ({
  kind,
  assignedIds,
  onAssign,
  onClose,
}: {
  kind: IngredientCatalogKind;
  assignedIds: number[];
  onAssign: (id: number) => void;
  onClose: () => void;
}) => {
  const { t } = useTranslation();
  const options = useEditorIngredientOptions();

  return (
    <CatalogDialog
      kind={kind}
      items={options.data?.[kind]}
      loadError={options.isError}
      assignedIds={assignedIds}
      fullMessage={
        kind === "units" && assignedIds.length >= MAX_UNITS
          ? t("data:databaseEditors.catalog.units.maxReached", { max: MAX_UNITS })
          : undefined
      }
      onAssign={onAssign}
      onClose={onClose}
    />
  );
};
