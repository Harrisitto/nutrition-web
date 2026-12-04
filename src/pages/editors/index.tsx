import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ChevronLeft } from "lucide-react";
import useAppNavigation from "@src/hooks/navigation";
import { APP_ROUTES } from "@src/hooks/navigation/routes";
import { RecipesList } from "./@components/list";
import { RecipeEditor } from "./@components/editor";

// Página de los editores de la base de datos. ProtectedRoute (databaseEditorRequired) ya deja fuera al resto.
// Alterna la lista de recetas y el editor de una receta (su id) o de una nueva ("new")
const PageDatabaseEditors = () => {
  const { t } = useTranslation();
  const { navigateTo } = useAppNavigation();
  const [selected, setSelected] = useState<number | "new" | null>(null);

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 p-4 sm:p-6">
      <button
        type="button"
        onClick={() => navigateTo(APP_ROUTES.DASHBOARD)}
        className="inline-flex items-center gap-1 rounded-lg p-2 text-sm font-medium text-nutrition-green transition-colors hover:bg-white-green/60"
      >
        <ChevronLeft size={18} />
        {t("data:databaseEditors.back")}
      </button>

      <header className="animate-fade-in border-l-4 border-nutrition-green pl-4">
        <h1 className="text-2xl font-bold text-text-title md:text-3xl">{t("data:databaseEditors.title")}</h1>
        <p className="mt-1 text-sm leading-relaxed text-text-muted">{t("data:databaseEditors.description")}</p>
      </header>

      {selected === null ? (
        <RecipesList onSelectRecipe={setSelected} onNewRecipe={() => setSelected("new")} />
      ) : (
        <RecipeEditor
          recipeId={selected === "new" ? null : selected}
          onSaved={setSelected}
          goBack={() => setSelected(null)}
        />
      )}
    </div>
  );
};

export default PageDatabaseEditors;
