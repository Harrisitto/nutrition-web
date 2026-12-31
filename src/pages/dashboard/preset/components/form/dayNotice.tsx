import { useTranslation } from "react-i18next";
import PresetChanges from "@src/pages/dashboard/planing/@components/shared/presetChanges";
import { usePresetDraft } from "./hook";

/** Al crear un preset con un día de la planificación: qué se guarda de él y qué comidas cambian */
export const DayNotice = () => {
  const { t } = useTranslation();
  const { draft } = usePresetDraft();
  if (draft?.mode !== "day") return null;

  return (
    <div className="mb-4 space-y-2 text-sm">
      <p className="text-text-muted">{t("forms:preset.day.saved")}</p>
      <PresetChanges meals={draft.day.meals} noTypeText={t("forms:preset.day.noType")} />
    </div>
  );
};
