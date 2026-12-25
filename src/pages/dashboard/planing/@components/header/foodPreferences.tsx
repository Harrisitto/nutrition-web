import { useTranslation } from "react-i18next";
import { useFetchFoodPreferences } from "@src/services/tanstack/user/foodPreferences";
import type { Tag } from "@src/services/tanstack/user/foodPreferences";
import { HeaderSection } from "./section";

/** Plegadas, todos los nombres en una línea */
const PreferencesSummary = () => {
  const { t } = useTranslation();
  const preferences = useFetchFoodPreferences().data;
  if (!preferences) return null;

  const names = [...preferences.ingredients, ...preferences.recipes].map((tag) => tag.name).join(", ");

  return (
    <span className="min-w-0 truncate text-xs text-text-muted" title={names || undefined}>
      {names || t("data:planing.header.foodPreferences.empty")}
    </span>
  );
};

const TagGroup = ({ label, tags }: { label: string; tags: Tag[] }) => {
  if (tags.length === 0) return null;

  return (
    <div className="flex flex-col gap-1">
      <span className="text-[10px] font-bold uppercase tracking-wider text-text-muted">{label}</span>
      <ul className="flex flex-wrap gap-1.5">
        {tags.map((tag) => (
          <li
            key={tag.id}
            className="rounded-full border border-nutrition-green/20 bg-white-green px-2.5 py-0.5 text-xs font-semibold text-dark-green"
          >
            {tag.name}
          </li>
        ))}
      </ul>
    </div>
  );
};

const PreferencesList = () => {
  const { t } = useTranslation();
  const preferencesQuery = useFetchFoodPreferences();

  if (preferencesQuery.isError) {
    return (
      <p className="text-sm text-red-500" role="alert">
        {t("data:planing.header.foodPreferences.loadError")}
      </p>
    );
  }
  const preferences = preferencesQuery.data;
  if (!preferences) return null;
  if (preferences.ingredients.length === 0 && preferences.recipes.length === 0) {
    return <p className="text-sm text-text-muted">{t("data:planing.header.foodPreferences.empty")}</p>;
  }

  return (
    <div className="flex flex-col gap-3">
      <TagGroup label={t("data:planing.header.foodPreferences.ingredients")} tags={preferences.ingredients} />
      <TagGroup label={t("data:planing.header.foodPreferences.recipes")} tags={preferences.recipes} />
    </div>
  );
};

/** Preferencias alimenticias del cliente, solo para verlas */
export const FoodPreferencesSection = () => {
  const { t } = useTranslation();

  return (
    <HeaderSection
      sectionKey="foodPreferences"
      title={t("data:planing.header.foodPreferences.title")}
      summary={<PreferencesSummary />}
    >
      <PreferencesList />
    </HeaderSection>
  );
};
