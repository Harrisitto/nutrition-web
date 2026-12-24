import { useState } from "react";
import { TypesList } from "./list";
import { TypeEditor } from "./editor";

// Tipos de comida: alterna la lista y el editor de un tipo (su id) o de uno nuevo ("new")
export const Types = () => {
  const [selected, setSelected] = useState<number | "new" | null>(null);

  return selected === null ? (
    <TypesList onSelect={setSelected} onNew={() => setSelected("new")} />
  ) : (
    <TypeEditor
      key={selected}
      typeId={selected === "new" ? null : selected}
      onSaved={setSelected}
      goBack={() => setSelected(null)}
    />
  );
};
