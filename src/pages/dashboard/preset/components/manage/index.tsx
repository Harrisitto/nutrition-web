import {
  type Preset,
  useDeletePreset,
  useFetchPresets,
} from "@src/services/tanstack/user/preset";
import { ChevronDown, Copy, Pencil, Trash } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Chart } from "./trainingHcChart";
import { KcalResume } from "./kcalResume";
import { hcToKcal } from "@src/helpers/nutrition";
import { MacrosResume } from "./macrosResume";
import { useIsGlobalPreset, usePresetDraft } from "../form/hook";
import { deleteButtonStyle, iconButtonStyle } from "@src/components/styles";

const Header = ({
  preset,
  isShared,
  isSelected,
  viewDetails,
}: {
  preset: Preset;
  // Preset global visto desde un cliente: aquí solo se puede duplicar, se gestiona en configuración
  isShared: boolean;
  isSelected: boolean;
  viewDetails: () => void;
}) => {
  const { t } = useTranslation();
  const isGlobal = useIsGlobalPreset();
  const deleteQuery = useDeletePreset({ global: isGlobal });
  const { draft, open, discard } = usePresetDraft();
  const { name } = preset;
  const isEditing = draft?.mode === "edit" && draft.preset.id === preset.id;

  const openForm = (mode: "edit" | "copy") =>
    open({ mode, preset, name: mode === "copy" ? t("system:messages.copyName", { name }) : name });

  const onDelete = () => {
    if (!window.confirm(t("forms:preset.confirmDelete", { name }))) return;
    deleteQuery.mutate(preset.id, {
      onSuccess: () => {
        if (isEditing) discard();
      },
    });
  };

  return (
    <div
      className={`flex items-center justify-between gap-3 rounded-xl border bg-white-green/60 px-4 py-3 transition-colors hover:bg-white-green/80 ${isEditing ? "border-nutrition-green" : "border-nutrition-green/20"}`}
    >
      <button
        type="button"
        className="flex min-w-0 flex-1 items-center gap-2 text-left font-bold"
        onClick={viewDetails}
      >
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-text-subtitle transition-transform duration-200 ${isSelected ? "rotate-180" : "rotate-0"}`}
        />
        <h3
          className={`truncate text-sm md:text-base ${isSelected ? "font-semibold text-text-title" : "font-medium text-text-subtitle"}`}
        >
          {name}
        </h3>
      </button>
      {isShared && (
        <span className="shrink-0 rounded-md bg-nutrition-green/10 px-2 py-1 text-xs font-semibold text-dark-green">
          {t("forms:preset.globalBadge")}
        </span>
      )}
      <div className="flex shrink-0 items-center gap-1">
        {!isShared && (
          <button
            type="button"
            title={t("forms:preset.actions.edit")}
            aria-label={t("forms:preset.actions.editName", { name })}
            onClick={() => openForm("edit")}
            className={iconButtonStyle}
          >
            <Pencil className="h-4 w-4" />
          </button>
        )}
        <button
          type="button"
          title={t("forms:preset.actions.copy")}
          aria-label={t("forms:preset.actions.copyName", { name })}
          onClick={() => openForm("copy")}
          className={iconButtonStyle}
        >
          <Copy className="h-4 w-4" />
        </button>
        {!isShared && (
          <button
            type="button"
            title={t("forms:preset.actions.delete")}
            aria-label={t("forms:preset.actions.deleteName", { name })}
            onClick={onDelete}
            disabled={deleteQuery.isPending}
            className={deleteButtonStyle}
          >
            <Trash className="h-4 w-4" />
          </button>
        )}
      </div>
    </div>
  );
};

const Details = ({
  meals,
  trainingHc,
  comment,
}: {
  meals: Preset["meals"];
  trainingHc: Preset["training_hc"];
  comment: Preset["comment"];
}) => {
  const { t } = useTranslation();
  return (
    <div className="mt-3 space-y-4 rounded-xl border border-nutrition-green/20 bg-white px-4 py-4 text-sm text-text-body shadow-sm animate-fade-in">
      <div>
        <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-text-muted">
          {t("forms:preset.fields.meals")}
        </h3>
        <ul className="space-y-1.5">
          {meals.map((meal) => (
            <li
              key={`${meal.meal.id}-${meal.type?.id}`}
              className="rounded-md bg-nutrition-green/10 px-3 py-2 text-text-title font-bold"
            >
              <span className="text-xs text-text-muted">
                {meal.meal.name}
              </span>
              <br />
              {meal.type.name || t("forms:preset.fields.unknownMealType")}
            </li>
          ))}
        </ul>
      </div>

      <div>
        <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-text-muted">
          {t("forms:preset.fields.trainingHc")}
        </h3>
        <Chart data={trainingHc} />
      </div>

      <div>
        <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-text-muted">
          {t("forms:preset.fields.comment")}
        </h3>
        <p className="rounded-md border border-nutrition-green/20 bg-white-green/40 px-3 py-2 text-sm text-text-body">
          {comment || "-"}
        </p>
      </div>

      <KcalResume
        mealKcal={meals.map((meal) => ({
          kcal: meal.type.kcal,
          name: meal.meal.name,
        }))}
        trainingKcal={trainingHc.reduce((total, hc) => total + hcToKcal(hc), 0)}
      />
    </div>
  );
};

const RenderOne = ({ preset }: { preset: Preset }) => {
  const [viewDetails, setViewDetails] = useState(false);
  const isGlobal = useIsGlobalPreset();
  return (
    <div className="">
      <Header
        preset={preset}
        isShared={!isGlobal && preset.client_id === null}
        isSelected={viewDetails}
        viewDetails={() => setViewDetails((prev) => !prev)}
      />
      {viewDetails && (
        <>
          <Details
            meals={preset.meals}
            trainingHc={preset.training_hc}
            comment={preset.comment}
          />
          <MacrosResume preset={preset} />
        </>
      )}
    </div>
  );
};

export const List = () => {
  const presetsQuery = useFetchPresets({ global: useIsGlobalPreset() });
  if (!presetsQuery.data?.length) {
    return (
      <div className="rounded-lg border border-nutrition-green/20 bg-white-green/30 px-3 py-5 text-center text-sm text-text-muted">
        -
      </div>
    );
  }
  return (
    <div className="h-fit self-start space-y-3 rounded-2xl border border-nutrition-green/20 bg-white-green/30 p-3 shadow-sm">
      {presetsQuery.data?.map((preset) => (
        <RenderOne key={preset.id} preset={preset} />
      ))}
    </div>
  );
};
