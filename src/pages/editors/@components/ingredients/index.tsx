import { useState } from "react";
import { IngredientsList } from "./list";
import { IngredientEditor } from "./editor";

// Ingredientes: alterna la lista y el editor de un ingrediente (su id) o de uno nuevo ("new")
export const Ingredients = () => {
  const [selected, setSelected] = useState<number | "new" | null>(null);

  return selected === null ? (
    <IngredientsList onSelect={setSelected} onNew={() => setSelected("new")} />
  ) : (
    <IngredientEditor
      key={selected}
      ingredientId={selected === "new" ? null : selected}
      onSaved={setSelected}
      goBack={() => setSelected(null)}
    />
  );
};
