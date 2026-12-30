import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ChevronLeft } from "lucide-react";
import useAppNavigation from "@src/hooks/navigation";
import { APP_ROUTES } from "@src/hooks/navigation/routes";
import type { EditorRecipe } from "@src/services/tanstack/data/editorRecipes";
import { RecipesList } from "./@components/list";
import { RecipeEditor } from "./@components/editor";
import { Updates } from "./@components/updates";
import { Types } from "./@components/types";
import { Ingredients } from "./@components/ingredients";

const SECTIONS = ["recipes", "ingredients", "types", "updates"] as const;

// Página de los editores de la base de datos. ProtectedRoute (databaseEditorRequired) ya deja fuera al resto.
// Cuatro secciones: recetas, ingredientes, tipos de comida y novedades de la app. En recetas alterna la lista de recetas
// y el editor de una receta (su id), de una nueva ("new") o de la copia de otra (la receta copiada)
const PageDatabaseEditors = () => {
  const { t } = useTranslation();
  const { navigateTo } = useAppNavigation();
  const [section, setSection] = useState<(typeof SECTIONS)[number]>("recipes");
  const [selected, setSelected] = useState<number | "new" | EditorRecipe | null>(null);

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

      <div role="tablist" className="flex gap-1 rounded-xl bg-white-green/60 p-1">
        {SECTIONS.map((value) => (
          <button
            key={value}
            type="button"
            role="tab"
            aria-selected={section === value}
            onClick={() => setSection(value)}
            className={`rounded-lg px-4 py-1.5 text-sm font-medium transition ${
              section === value ? "bg-white text-dark-green shadow-sm" : "text-text-muted hover:text-dark-green"
            }`}
          >
            {t(`data:databaseEditors.sections.${value}`)}
          </button>
        ))}
      </div>

      {section === "updates" ? (
        <Updates />
      ) : section === "ingredients" ? (
        <Ingredients />
      ) : section === "types" ? (
        <Types />
      ) : selected === null ? (
        <RecipesList onSelectRecipe={setSelected} onNewRecipe={() => setSelected("new")} />
      ) : (
        <RecipeEditor
          recipeId={typeof selected === "number" ? selected : null}
          copyOf={typeof selected === "object" ? selected : undefined}
          onSaved={setSelected}
          onDuplicate={setSelected}
          goBack={() => setSelected(null)}
        />
      )}
    </div>
  );
};

export default PageDatabaseEditors;
