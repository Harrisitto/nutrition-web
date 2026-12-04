import { useTranslation } from "react-i18next";
import { useEditorRecipeGroups, useEditorRecipeTags } from "@src/services/tanstack/data/editorRecipes";
import { sectionTitleStyle } from "../styles";

const Chips = ({
  options,
  selected,
  onChange,
}: {
  options: { id: number; name: string }[];
  selected: number[];
  onChange: (ids: number[]) => void;
}) => (
  <div className="flex flex-wrap gap-2">
    {options.map((option) => {
      const isOn = selected.includes(option.id);
      return (
        <button
          key={option.id}
          type="button"
          aria-pressed={isOn}
          onClick={() => onChange(isOn ? selected.filter((id) => id !== option.id) : [...selected, option.id])}
          className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
            isOn
              ? "border-nutrition-green bg-nutrition-green text-white"
              : "border-nutrition-green/30 bg-white text-dark-green hover:bg-white-green/60"
          }`}
        >
          {option.name}
        </button>
      );
    })}
  </div>
);

// Grupos y etiquetas de receta, de los que ya existen (crearlos queda fuera del editor de recetas)
export const GroupsTags = ({
  groupIds,
  tagIds,
  onChangeGroups,
  onChangeTags,
}: {
  groupIds: number[];
  tagIds: number[];
  onChangeGroups: (ids: number[]) => void;
  onChangeTags: (ids: number[]) => void;
}) => {
  const { t } = useTranslation();
  const { data: groups } = useEditorRecipeGroups();
  const { data: tags } = useEditorRecipeTags();
  return (
    <section className="grid gap-6 md:grid-cols-2">
      <div>
        <h3 className={sectionTitleStyle}>{t("data:databaseEditors.editor.groups")}</h3>
        <Chips options={groups ?? []} selected={groupIds} onChange={onChangeGroups} />
      </div>
      <div>
        <h3 className={sectionTitleStyle}>{t("data:databaseEditors.editor.tags")}</h3>
        <Chips options={tags ?? []} selected={tagIds} onChange={onChangeTags} />
      </div>
    </section>
  );
};
