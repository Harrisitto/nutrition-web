import { useMemo } from "react";
import { useFetchPlanning } from "@src/services/tanstack/user/planing";
import { useFetchMeals } from "@src/services/tanstack/data/meals";
import {
  MealRowInfo,
  RowInfo,
  TrainingHcRowInfo,
  TrainingKcalRowInfo,
} from "../rowInfo";
import { useFetchPlaningMealsForDate } from "@src/services/tanstack/user/meals";
import { useTranslation } from "react-i18next";
import { useFetchMealMacrosForDateRange } from "@src/services/tanstack/user/macros";
import PlannedMeal from "@src/helpers/plannedMeal";
import { useFetchMealIngredientsForDate } from "@src/services/tanstack/data/ingredients";
import { useFetchMyDocuments } from "@src/services/tanstack/data/documents";
import { useAppDispatch, useAppSelector } from "@src/store/store";
import { useRaceTotalsByDate } from "@src/services/tanstack/user/races";
import { setSelectedDay } from "@src/store/slices/config/store";
import type { TableRowKey } from "@src/store/slices/config/store";
import useAppNavigation from "@src/hooks/navigation";
import { APP_ROUTES } from "@src/hooks/navigation/routes";

const MIN_TRAINING_HC_ROWS = 2;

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

    return mealsQuery.data.map((slot) =>
      new MealRowInfo(
        slot.id,
        new Map(planned.filter((meal) => meal.mealId === slot.id).map((meal) => [meal.date, meal])),
      ).addLabel(String(slot.name)),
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

    return Array.from({ length: maxHcLength }, (_, index) =>
      new TrainingHcRowInfo(index, hcByDate)
        .addLabel(`${index + 1} H`)
        .addMap(
          planingQuery.data?.map((hc) => [
            hc.date,
            hc.training_hc?.[index]?.toString() ?? "",
          ]) ?? [],
        ),
    );
  }, [planingQuery.data]);

  const createTrainingKcal = useMemo(() => {
    return new TrainingKcalRowInfo(
      new Map(
        planingQuery.data?.map((day) => [
          day.date,
          { kcal: day.training_kcal_calculated },
        ]) ?? [],
      ),
    )
      .addLabel(t("data:dashboardTable.trainingKcalHeader"))
      .addMap(
        planingQuery.data?.map((planing) => [
          planing.date,
          planing.training_kcal?.toString() ?? "0",
        ]) ?? [],
      );
  }, [planingQuery.data, t]);

  const createRacesRow = useMemo(() => {
    return new RowInfo({
      id: "INPUT_RACES",
      isEditable: "action",
      isFullWidth: false,
    })
      .addLabel(t("data:dashboardTable.racesRow"))
      .addMap(
        Array.from(raceTotalsByDate, ([date, { kcal }]) => [
          date,
          Math.round(kcal),
        ]),
      )
      // La página races muestra las carreras de selectedDay: se fija el día pulsado
      .addAction((date) => {
        dispatch(setSelectedDay(date.save()));
        navigateTo(APP_ROUTES.RACES);
      });
  }, [raceTotalsByDate, t, dispatch, navigateTo]);

  const createCommentsRow = useMemo(() => {
    return new RowInfo({
      id: "INPUT_COMMENTS",
      isEditable: "text",
      isFullWidth: false,
    })
      .addLabel(t("data:dashboardTable.commentsRows.rowHeader"))
      .addMap(
        planingQuery.data?.map((planing) => [
          planing.date,
          planing.comment ?? "",
        ]) ?? [],
      );
  }, [planingQuery.data, t]);

  const createEventsRow = useMemo(() => {
    return new RowInfo({
      id: "INPUT_EVENTS",
      isEditable: "text",
      isFullWidth: false,
    })
      .addLabel(t("data:dashboardTable.eventsRow.header"))
      .addMap(
        planingQuery.data?.map((planing) => [
          planing.date,
          planing.event ?? "",
        ]) ?? [],
      );
  }, [planingQuery.data, t]);

  const createCustomUrlRow = useMemo(() => {
    return new RowInfo({
      id: "INPUT_CUSTOM_URL",
      isEditable: "text",
      isFullWidth: false,
    })
      .addLabel(t("data:dashboardTable.customUrlRow.header"))
      .addMap(
        planingQuery.data?.map((planing) => [
          planing.date,
          planing.custom_url ?? "",
        ]) ?? [],
      );
  }, [planingQuery.data, t]);

  // Valor de la celda: el id del documento; la celda busca su nombre en useFetchMyDocuments
  const createDocumentRow = useMemo(() => {
    return new RowInfo({
      id: "INPUT_DOCUMENT",
      isEditable: "document",
      isFullWidth: false,
    })
      .addLabel(t("data:dashboardTable.documentRow.header"))
      .addMap(
        planingQuery.data?.map((planing) => [
          planing.date,
          planing.document_id ?? "",
        ]) ?? [],
      )
      // Como la celda: un documento que no está en la lista (de un nutricionista anterior) sale como "otro"
      .addDisplayFormat(
        (id) =>
          documents?.find((doc) => doc.id === id)?.name ??
          t("data:dashboardTable.documentRow.other"),
      );
  }, [planingQuery.data, documents, t]);

  const rowsVisibility = useAppSelector(
    (state) => state.config.showRowsInTable,
  );

  const rows = useMemo<RowInfo[]>(() => {
    // Solo las filas que el nutricionista no ha ocultado en la configuración
    const visible = (
      entries: [TableRowKey, RowInfo | RowInfo[]][],
    ): RowInfo[] =>
      entries.flatMap(([key, row]) => (rowsVisibility[key] ? row : []));
    // La cabecera de una sección solo se muestra si queda alguna fila visible
    const section = (header: RowInfo, sectionRows: RowInfo[]) =>
      sectionRows.length ? [header, ...sectionRows] : [];

    return [
      ...visible([
        [
          "presets",
          new RowInfo({
            id: "INPUT_PRESET",
            isEditable: "presets",
            isFullWidth: false,
          }).addLabel(t("data:dashboardTable.navigation.presets")),
        ],
        [
          "autoGenerate",
          new RowInfo({
            id: "INPUT_AUTO_GENERATE",
            isEditable: "action",
            isFullWidth: false,
          }).addLabel(t("data:dashboardTable.autoGenerate.header")),
        ],
      ]),
      ...createMealRows,
      ...section(
        new RowInfo({
          id: "HEADER_TRAINING",
          isFullWidth: true,
        }).addLabel(t("data:dashboardTable.hcHeader")),
        visible([
          ["trainingKcal", createTrainingKcal],
          ["trainingHc", createTrainingHcRows],
          ["races", createRacesRow],
        ]),
      ),
      ...section(
        new RowInfo({
          id: "HEADER_COMMENTS",
          isFullWidth: true,
        }).addLabel(t("data:dashboardTable.commentsRows.header")),
        visible([
          ["comments", createCommentsRow],
          ["events", createEventsRow],
          ["links", createCustomUrlRow],
          ["documents", createDocumentRow],
        ]),
      ),
    ];
  }, [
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
