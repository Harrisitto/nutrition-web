import { useMemo, useState, type KeyboardEvent } from "react";
import { Lock } from "lucide-react";
import { useTranslation } from "react-i18next";
import FromDate from "@src/helpers/dates";
import { useDaysOfWeek, useLanguageCode } from "@src/hooks/helpers/language";
import { useFetchMeals } from "@src/services/tanstack/data/meals";
import {
  useFetchPlaningMealsForDate,
  type MealRecipeToSet,
} from "@src/services/tanstack/user/meals";
import ModalShell from "../table/@components/inputs/default/portal";

interface CloneDialogProps {
  /** Clonar la semana entera de `from`; si no, solo ese día */
  isWeek?: boolean;
  from: FromDate;
  to: FromDate[];
  /** Recetas sin fijar que se mantienen, con su fecha de origen */
  onConfirm: (keep: MealRecipeToSet[]) => Promise<unknown>;
  onClose: () => void;
}

const linkStyle = "text-xs font-semibold text-nutrition-green underline underline-offset-2";

/**
 * Antes de clonar una semana o un día: qué recetas se mantienen. La base de datos solo conserva las fijas y
 * vuelve a elegir las demás, también las que puso el nutricionista sin fijar, porque no las distingue de las
 * que eligió ella. Por eso se marcan aquí, y se abre sin ninguna marcada (lo que hacía hasta ahora)
 */
const CloneDialog = ({ isWeek = false, from, to, onConfirm, onClose }: CloneDialogProps) => {
  const { t } = useTranslation();
  const language = useLanguageCode();
  const daysOfWeek = useDaysOfWeek();
  const { data: weekMeals, isLoading } = useFetchPlaningMealsForDate({ date: from });
  const { data: mealSlots } = useFetchMeals({ onlyVisible: false });
  const [keptIds, setKeptIds] = useState<ReadonlySet<string>>(new Set());
  const [isSaving, setIsSaving] = useState(false);

  const day = from.save();
  const slotOrder = (mealId: number) => mealSlots?.findIndex((slot) => slot.id === mealId) ?? 0;
  // Comidas con receta, por día y en el orden de la tabla. Las libres no tienen nada que elegir
  const rows = useMemo(() => {
    const order = new Map(mealSlots?.map((slot, index) => [slot.id, index]));
    const names = new Map(mealSlots?.map((slot) => [slot.id, slot.name]));
    return (weekMeals ?? [])
      .flatMap((meal) =>
        meal.recipe && (isWeek || meal.date === day)
          ? [
              {
                id: `${meal.date}-${meal.meal_id}`,
                date: meal.date,
                mealId: meal.meal_id,
                mealName: names.get(meal.meal_id) ?? "",
                typeName: meal.recipe_type?.name ?? "",
                recipeId: meal.recipe.id,
                recipeName: meal.recipe.name ?? meal.recipe_type?.name ?? "",
                isFixed: meal.is_fixed_recipe,
              },
            ]
          : [],
      )
      .sort(
        (a, b) =>
          a.date.localeCompare(b.date) ||
          (order.get(a.mealId) ?? 0) - (order.get(b.mealId) ?? 0),
      );
  }, [weekMeals, mealSlots, isWeek, day]);
  const selectable = rows.filter((row) => !row.isFixed);
  // Comidas que se pueden marcar de golpe en toda la semana (p.ej. el mismo desayuno todos los días)
  const slots = isWeek
    ? [...new Map(selectable.map((row) => [row.mealId, row.mealName]))]
        .map(([mealId, name]) => ({
          mealId,
          name,
          ids: selectable.filter((row) => row.mealId === mealId).map((row) => row.id),
        }))
        .sort((a, b) => slotOrder(a.mealId) - slotOrder(b.mealId))
    : [];

  const formatDate = (date: FromDate) =>
    date.toLocaleDateString(language, { day: "numeric", month: "long" });
  const title = t(`data:dashboardTable.cloneDialog.${isWeek ? "weekTitle" : "dayTitle"}`, {
    from: formatDate(isWeek ? from.thisMonday() : from),
    to: to.map((date) => formatDate(isWeek ? date.thisMonday() : date)).join(", "),
  });

  const toggle = (id: string) =>
    setKeptIds((prev) => {
      const next = new Set(prev);
      if (!next.delete(id)) next.add(id);
      return next;
    });

  const toggleAll = (ids: string[], isKept: boolean) =>
    setKeptIds((prev) => {
      const next = new Set(prev);
      ids.forEach((id) => (isKept ? next.add(id) : next.delete(id)));
      return next;
    });

  const confirm = async () => {
    setIsSaving(true);
    // Los errores los avisa quien clona
    await onConfirm(
      selectable
        .filter((row) => keptIds.has(row.id))
        .map((row) => ({ date: row.date, meal_id: row.mealId, recipe_id: row.recipeId })),
    );
    onClose();
  };

  const handleKeyDown = (e: KeyboardEvent) => {
    // Las teclas no llegan a la navegación de la tabla
    e.stopPropagation();
    if (e.key === "Escape") {
      e.preventDefault();
      onClose();
    }
  };

  return (
    <ModalShell title={title} onClose={onClose}>
      <div className="space-y-3" onKeyDown={handleKeyDown}>
        <p className="text-xs text-text-muted">
          {t(`data:dashboardTable.cloneDialog.${isWeek ? "weekWarning" : "dayWarning"}`)}
        </p>

        {isLoading && <p className="text-xs text-text-muted">{t("system:messages.loading")}</p>}
        {!isLoading && !rows.length && (
          <p className="text-xs text-text-muted">{t("data:dashboardTable.cloneDialog.empty")}</p>
        )}

        {rows.length > 0 && (
          <>
            <div className="flex items-end justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-dark-green">
                  {t("data:dashboardTable.cloneDialog.question")}
                </p>
                <p className="text-[11px] text-text-muted">
                  {t("data:dashboardTable.cloneDialog.hint")}
                </p>
              </div>
              <div className="flex shrink-0 gap-3">
                <button
                  type="button"
                  className={linkStyle}
                  onClick={() => setKeptIds(new Set(selectable.map((row) => row.id)))}
                >
                  {t("data:dashboardTable.cloneDialog.all")}
                </button>
                <button
                  type="button"
                  className={linkStyle}
                  onClick={() => setKeptIds(new Set())}
                >
                  {t("data:dashboardTable.cloneDialog.none")}
                </button>
              </div>
            </div>

            {slots.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] text-text-muted">
                  {t("data:dashboardTable.cloneDialog.everyDay")}
                </span>
                {slots.map(({ mealId, name, ids }) => {
                  const isKept = ids.every((id) => keptIds.has(id));
                  return (
                    <button
                      key={mealId}
                      type="button"
                      aria-pressed={isKept}
                      onClick={() => toggleAll(ids, !isKept)}
                      className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                        isKept
                          ? "border-dark-green bg-dark-green text-white-green"
                          : "border-nutrition-green/40 text-dark-green hover:bg-nutrition-green/10"
                      }`}
                    >
                      {name}
                    </button>
                  );
                })}
              </div>
            )}

            <ul className="max-h-[50vh] divide-y divide-nutrition-green/10 overflow-y-auto">
              {rows.map((row, index) => (
                <li key={row.id}>
                  {isWeek && row.date !== rows[index - 1]?.date && (
                    <p className="pt-2 text-[11px] font-bold uppercase tracking-wide text-nutrition-green">
                      {daysOfWeek[(new FromDate(row.date).getDay() + 6) % 7]}
                    </p>
                  )}
                  <label
                    className={`flex items-center gap-3 py-1.5 ${row.isFixed ? "" : "cursor-pointer"}`}
                    title={row.isFixed ? t("data:dashboardTable.cloneDialog.fixed") : undefined}
                  >
                    {row.isFixed ? (
                      <Lock
                        className="size-4 shrink-0 text-text-muted"
                        aria-label={t("data:dashboardTable.cloneDialog.fixed")}
                      />
                    ) : (
                      <input
                        type="checkbox"
                        checked={keptIds.has(row.id)}
                        onChange={() => toggle(row.id)}
                        className="size-4 shrink-0 accent-nutrition-green"
                      />
                    )}
                    <span className="w-28 shrink-0 text-xs text-text-muted">
                      {row.mealName}
                      <span className="block font-semibold text-dark-green">{row.typeName}</span>
                    </span>
                    <span className="min-w-0 text-xs text-text-body">{row.recipeName}</span>
                  </label>
                </li>
              ))}
            </ul>
          </>
        )}

        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-md border border-nutrition-green/30 px-3 py-2 text-xs font-semibold text-dark-green"
          >
            {t("system:messages.cancel")}
          </button>
          <button
            type="button"
            autoFocus
            onClick={confirm}
            disabled={isSaving || isLoading}
            className="rounded-md bg-dark-green px-3 py-2 text-xs font-semibold text-white-green disabled:opacity-50"
          >
            {t("data:dashboardTable.cloneDialog.confirm")}
          </button>
        </div>
      </div>
    </ModalShell>
  );
};

export default CloneDialog;
