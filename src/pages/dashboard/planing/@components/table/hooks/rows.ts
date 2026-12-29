import { useMemo } from "react";
import { useFetchPlanning } from "@src/services/tanstack/user/planing";
import { useFetchMeals } from "@src/services/tanstack/data/meals";
import { HeaderRow, type Row } from "../@components/cells/@shared/data";
import { PresetRow } from "../@components/cells/preset/data";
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

  const createTrainingHcRows = useMemo(() => {
    const lengths =
      planingQuery.data?.map((el) => el.training_hc?.length ?? 0) ?? [];
    // Siempre una fila vacía extra para seguir añadiendo horas, con un mínimo de 2 filas
    const maxHcLength = Math.max(
      MIN_TRAINING_HC_ROWS,
      Math.max(0, ...lengths) + 1,
    );

    // Array completo de cada día, para que al editar una hora se conserven las demás
    const hcByDate = new Map(
      planingQuery.data?.map((day) => [day.date, day.training_hc ?? []]) ?? [],
    );

    return Array.from(
      { length: maxHcLength },
      (_, index) => new TrainingHcRow(index, `${index + 1} H`, hcByDate),
    );
  }, [planingQuery.data]);

  const createTrainingKcal = useMemo(() => {
    return new TrainingKcalRow(
      t("data:dashboardTable.trainingKcalHeader"),
      new Map(
        planingQuery.data?.map((day) => [
          day.date,
          { kcal: day.training_kcal, calculated: day.training_kcal_calculated },
        ]) ?? [],
      ),
    );
  }, [planingQuery.data, t]);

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
    return new PresetRow(t("data:dashboardTable.navigation.presets"));
  }, [t]);

  const createAutoGenerateRow = useMemo(() => {
    return new AutoGenerateRow({
      label: t("data:dashboardTable.autoGenerate.header"),
      trainingKcal: byDate(planingQuery.data, "training_kcal"),
      meals: userMeals.data ?? [],
      kcal: kcalByDate(mealMacros.data ?? [], (meal) => Number(meal.kcal ?? 0)),
    });
  }, [planingQuery.data, userMeals.data, mealMacros.data, t]);

  const createCommentsRow = useMemo(() => {
    return new TextRow({
      id: "INPUT_COMMENTS",
      label: t("data:dashboardTable.commentsRows.rowHeader"),
      placeholder: t("data:dashboardTable.commentsRows.writeComment"),
      column: "comment",
      values: byDate(planingQuery.data, "comment"),
    });
  }, [planingQuery.data, t]);

  const createEventsRow = useMemo(() => {
    return new TextRow({
      id: "INPUT_EVENTS",
      label: t("data:dashboardTable.eventsRow.header"),
      placeholder: t("data:dashboardTable.commentsRows.writeComment"),
      column: "event",
      values: byDate(planingQuery.data, "event"),
    });
  }, [planingQuery.data, t]);

  const createCustomUrlRow = useMemo(() => {
    return new TextRow({
      id: "INPUT_CUSTOM_URL",
      label: t("data:dashboardTable.customUrlRow.header"),
      placeholder: t("data:dashboardTable.customUrlRow.placeholder"),
      column: "custom_url",
      values: byDate(planingQuery.data, "custom_url"),
    });
  }, [planingQuery.data, t]);

  // Valor de la celda: el id del documento; la celda busca su nombre en useFetchMyDocuments
  const createDocumentRow = useMemo(() => {
    return new DocumentRow({
      label: t("data:dashboardTable.documentRow.header"),
      documents: byDate(planingQuery.data, "document_id"),
      // Como la celda: un documento que no está en la lista (de un nutricionista anterior) sale como "otro"
      nameOf: (id) =>
        documents?.find((doc) => doc.id === id)?.name ??
        t("data:dashboardTable.documentRow.other"),
    });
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
          ["trainingKcal", createTrainingKcal],
          ["trainingHc", createTrainingHcRows],
          ["races", createRacesRow],
        ]),
      ),
      ...section(
        new HeaderRow("HEADER_COMMENTS", t("data:dashboardTable.commentsRows.header")),
        visible([
          ["comments", createCommentsRow],
          ["events", createEventsRow],
          ["links", createCustomUrlRow],
          ["documents", createDocumentRow],
        ]),
      ),
    ];
  }, [
    createPresetRow,
    createAutoGenerateRow,
    createMealRows,
    createTrainingHcRows,
    createTrainingKcal,
    createRacesRow,
    createCommentsRow,
    createEventsRow,
    createCustomUrlRow,
    createDocumentRow,
    rowsVisibility,
    t,
  ]);

  return {
    rows,
  };
};

export default useTableRows;
