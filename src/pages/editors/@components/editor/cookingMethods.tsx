import { useEditorCookingMethods } from "@src/services/tanstack/data/editorRecipes";
import { CatalogDialog } from "../catalog/catalogDialog";

// La ventana de métodos de cocinado de una línea de la receta, con su lista: al abrirla se vuelve a pedir
export const CookingMethodsDialog = ({
  assignedId,
  onAssign,
  onClose,
}: {
  assignedId: number;
  onAssign: (id: number) => void;
  onClose: () => void;
}) => {
  const methods = useEditorCookingMethods();

  return (
    <CatalogDialog
      kind="cookingMethods"
      items={methods.data}
      loadError={methods.isError}
      assignedIds={[assignedId]}
      onAssign={onAssign}
      onClose={onClose}
    />
  );
};
