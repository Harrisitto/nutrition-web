import { useState } from "react";
import { UtensilsCrossed } from "lucide-react";

// Foto de la receta (receta_<id>.jpg) o un icono si no tiene: las recetas propias no suelen tenerla
export const RecipeThumb = ({ url }: { url: string | null }) => {
  const [failed, setFailed] = useState(false);

  if (!url || failed) {
    return (
      <span className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-white-green text-nutrition-green`}>
        <UtensilsCrossed size={14} />
      </span>
    );
  }
  return (
    <img
      src={url}
      alt=""
      loading="lazy"
      draggable={false}
      onError={() => setFailed(true)}
      className="h-9 w-9 shrink-0 rounded-md object-cover"
    />
  );
};
