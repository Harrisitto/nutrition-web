import { useMemo } from "react";
import { useFetchPlanning } from "@src/services/tanstack/user/planing";
import { useFetchMeals } from "@src/services/tanstack/data/meals";
import { HeaderRow, type Row } from "../@components/cells/@shared/data";
import { PresetRow, type PresetDay } from "../@components/cells/preset/data";
import { AutoGenerateRow } from "../@components/cells/autoGenerate/data";
import { MealRow } from "../@components/cells/meal/data";
import { TrainingHcRow, TrainingKcalRow } from "../@components/cells/training/data";
import { RaceRow } from "../@components/cells/race/data";
import { TextRow } from "../@components/cells/text/data";
import { DocumentRow } from "../@components/cells/document/data";
import { useFetchPlaningMealsForDate } from "@src/services/tanstack/user/meals";
import { useTranslation } from "react-i18next";
import { useFetchMealMacrosForDateRange } from "@src/services/tanstack/user/macros";
import PlannedMeal from "@src/helpers/plannedMeal";
import { useFetchMealIngredientsForDate } from "@src/services/tanstack/data/ingredients";
import { useFetchMyDocuments } from "@src/services/tanstack/data/documents";
import { useAppDispatch, useAppSelector } from "@src/store/store";
import { useRaceTotalsByDate } from "@src/services/tanstack/user/races";
import { kcalByDate } from "@src/helpers/nutrition";
import { setSelectedDay } from "@src/store/slices/config/store";
import type { TableRowKey } from "@src/store/slices/config/store";
import useAppNavigation from "@src/hooks/navigation";
import { APP_ROUTES } from "@src/hooks/navigation/routes";

const MIN_TRAINING_HC_ROWS = 2;

type PlanningDay = NonNullable<ReturnType<typeof useFetchPlanning>["data"]>[number];

// Fecha ("YYYY-MM-DD") -> esa columna del día
const byDate = <K extends "comment" | "event" | "custom_url" | "document_id" | "training_kcal">(
  days: PlanningDay[] | undefined,
  column: K,
) => new Map<string, PlanningDay[K]>(days?.map((day) => [day.date, day[column]]));

const useTableRows = () => {
  const { t } = useTranslation();
  const planingQuery = useFetchPlanning();
  const mealsQuery = useFetchMeals();
  // También las ocultas en la configuración: un preajuste guarda todas las comidas del día
  const allMeals = useFetchMeals({ onlyVisible: false }).data;
  const userMeals = useFetchPlaningMealsForDate();
  const mealMacros = useFetchMealMacrosForDateRange();
  const { data: weekIngredients } = useFetchMealIngredientsForDate();
  const documents = useFetchMyDocuments().data;
  // HC y kcal tomados en carreras por fecha
  const { totalsByDate: raceTotalsByDate } = useRaceTotalsByDate();
  const dispatch = useAppDispatch();
  const { navigateTo } = useAppNavigation();

  const createMealRows = useMemo(() => {
    if (!mealsQuery.data) return [];
    const planned = PlannedMeal.fromWeek({
      meals: userMeals.data,
      ingredients: weekIngredients,
      macros: mealMacros.data,
      freeLabel: t("data:dashboardTable.freeMeal"),
    });

    return mealsQuery.data.map(
      (slot) =>
        new MealRow(
          slot.id,
          String(slot.name),
          planned.filter((meal) => meal.mealId === slot.id),
          !!userMeals.data,
        ),
    );
  }, [userMeals.data, weekIngredients, mealsQuery.data, mealMacros.data, t]);

  // Las filas que dependen de los mismos datos van en un solo useMemo
  const trainingRows = useMemo(() => {
    const days = new Map(
      planingQuery.data?.map((day) => [
        day.date,
        { kcal: day.training_kcal, calculated: day.training_kcal_calculated, hc: day.training_hc ?? [] },
      ]) ?? [],
    );
    // Las comidas que ya tiene el día; con el día vacío, todas las visibles (como el modal)
    const mealIdsOf = (date: string) => {
      const dayMealIds = (userMeals.data ?? [])
        .filter((meal) => meal.date === date)
        .map((meal) => meal.meal_id);
      return dayMealIds.length > 0 ? dayMealIds : (mealsQuery.data ?? []).map((meal) => meal.id);
    };

    const lengths = planingQuery.data?.map((el) => el.training_hc?.length ?? 0) ?? [];
    // Siempre una fila vacía extra para seguir añadiendo horas, con un mínimo de 2 filas
    const maxHcLength = Math.max(MIN_TRAINING_HC_ROWS, Math.max(0, ...lengths) + 1);

    return {
      kcal: new TrainingKcalRow({
        label: t("data:dashboardTable.trainingKcalHeader"),
        days,
        mealIdsOf,
      }),
      hc: Array.from(
        { length: maxHcLength },
        (_, index) =>
          new TrainingHcRow({ trainingHour: index, label: `${index + 1} H`, days, mealIdsOf }),
      ),
    };
  }, [planingQuery.data, userMeals.data, mealsQuery.data, t]);

  const createRacesRow = useMemo(() => {
    return new RaceRow({
      label: t("data:dashboardTable.racesRow"),
      kcal: new Map(
        Array.from(raceTotalsByDate, ([date, { kcal }]) => [date, Math.round(kcal)]),
      ),
      // La página races muestra las carreras de selectedDay: se fija el día pulsado
      onAction: (date) => {
        dispatch(setSelectedDay(date.save()));
        navigateTo(APP_ROUTES.RACES);
      },
    });
  }, [raceTotalsByDate, t, dispatch, navigateTo]);

  const createPresetRow = useMemo(() => {
    const days = new Map<string, PresetDay>();
    const dayOf = (date: string) => {
      const day = days.get(date) ?? { meals: [], untypedMeals: [], comment: "", trainingHc: [] };
      days.set(date, day);
      return day;
    };
    // Con las dos queries, para no guardar un día a medias
    if (planingQuery.data && userMeals.data) {
      planingQuery.data.forEach(({ date, comment, training_hc }) => {
        const day = dayOf(date);
        day.comment = comment ?? "";
        day.trainingHc = (training_hc ?? []).map((hc) => hc ?? 0);
      });
      userMeals.data.forEach(({ date, meal_id, type }) => {
        if (!date) return;
        const day = dayOf(date);
        if (type) day.meals.push({ meal_id, type_id: type.id });
        else day.untypedMeals.push(allMeals?.find((meal) => meal.id === meal_id)?.name ?? "-");
      });
    }
    return new PresetRow({ label: t("data:dashboardTable.navigation.presets"), days });
  }, [planingQuery.data, userMeals.data, allMeals, t]);

  const createAutoGenerateRow = useMemo(() => {
    return new AutoGenerateRow({
      label: t("data:dashboardTable.autoGenerate.header"),
      trainingKcal: byDate(planingQuery.data, "training_kcal"),
      meals: userMeals.data ?? [],
      kcal: kcalByDate(mealMacros.data ?? [], (meal) => Number(meal.kcal ?? 0)),
    });
  }, [planingQuery.data, userMeals.data, mealMacros.data, t]);

  const noteRows = useMemo(() => {
    const textRow = (
      id: "INPUT_COMMENTS" | "INPUT_EVENTS" | "INPUT_CUSTOM_URL",
      column: "comment" | "event" | "custom_url",
      label: string,
      placeholder = t("data:dashboardTable.commentsRows.writeComment"),
    ) => new TextRow({ id, column, label, placeholder, values: byDate(planingQuery.data, column) });

    return {
      comments: textRow("INPUT_COMMENTS", "comment", t("data:dashboardTable.commentsRows.rowHeader")),
      events: textRow("INPUT_EVENTS", "event", t("data:dashboardTable.eventsRow.header")),
      links: textRow(
        "INPUT_CUSTOM_URL",
        "custom_url",
        t("data:dashboardTable.customUrlRow.header"),
        t("data:dashboardTable.customUrlRow.placeholder"),
      ),
      // Valor de la celda: el id del documento; la celda busca su nombre en useFetchMyDocuments
      documents: new DocumentRow({
        label: t("data:dashboardTable.documentRow.header"),
        documents: byDate(planingQuery.data, "document_id"),
        // Como la celda: un documento que no está en la lista (de un nutricionista anterior) sale como "otro"
        nameOf: (id) =>
          documents?.find((doc) => doc.id === id)?.name ??
          t("data:dashboardTable.documentRow.other"),
      }),
    };
  }, [planingQuery.data, documents, t]);

  const rowsVisibility = useAppSelector(
    (state) => state.config.showRowsInTable,
  );

  const rows = useMemo<Row[]>(() => {
    // Solo las filas que el nutricionista no ha ocultado en la configuración
    const visible = (
      entries: [TableRowKey, Row | Row[]][],
    ): Row[] =>
      entries.flatMap(([key, row]) => (rowsVisibility[key] ? row : []));
    // La cabecera de una sección solo se muestra si queda alguna fila visible
    const section = (header: Row, sectionRows: Row[]) =>
      sectionRows.length ? [header, ...sectionRows] : [];

    return [
      ...visible([
        ["presets", createPresetRow],
        ["autoGenerate", createAutoGenerateRow],
      ]),
      ...createMealRows,
      ...section(
        new HeaderRow("HEADER_TRAINING", t("data:dashboardTable.hcHeader")),
        visible([
          ["trainingKcal", trainingRows.kcal],
          ["trainingHc", trainingRows.hc],
          ["races", createRacesRow],
        ]),
      ),
      ...section(
        new HeaderRow("HEADER_COMMENTS", t("data:dashboardTable.commentsRows.header")),
        visible([
          ["comments", noteRows.comments],
          ["events", noteRows.events],
          ["links", noteRows.links],
          ["documents", noteRows.documents],
        ]),
      ),
    ];
  }, [
    createPresetRow,
    createAutoGenerateRow,
    createMealRows,
    trainingRows,
    createRacesRow,
    noteRows,
    rowsVisibility,
    t,
  ]);

  return {
    rows,
  };
};

export default useTableRows;
