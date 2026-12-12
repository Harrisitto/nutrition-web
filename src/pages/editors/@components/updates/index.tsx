import { useState } from "react";
import { UpdatesList } from "./list";
import { UpdateEditor } from "./editor";

// Novedades de la app: alterna la lista y el editor de una novedad (su id) o de una nueva ("new")
export const Updates = () => {
  const [selected, setSelected] = useState<number | "new" | null>(null);

  return selected === null ? (
    <UpdatesList onSelect={setSelected} onNew={() => setSelected("new")} />
  ) : (
    <UpdateEditor
      key={selected}
      updateId={selected === "new" ? null : selected}
      onSaved={setSelected}
      goBack={() => setSelected(null)}
    />
  );
};
