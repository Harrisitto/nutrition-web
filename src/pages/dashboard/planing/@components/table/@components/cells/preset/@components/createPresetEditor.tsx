import { useTranslation } from "react-i18next";
import NameScopeEditor from "../../../inputs/default/nameScopeInput";
import { useTableActions } from "../../../../context/actions";
import type { PresetCell } from "../data";

/** Guarda el día como preajuste */
const CreatePresetEditor = ({ cell, onClose }: { cell: PresetCell; onClose: () => void }) => {
  const { t } = useTranslation();
  const actions = useTableActions();
  const untypedMeals = cell.planned?.untypedMeals ?? [];

  return (
    <NameScopeEditor
      title={t("data:dashboardTable.presetDay.createTitle")}
      help={
        <>
          <p>{t("data:dashboardTable.presetDay.createHelp")}</p>
          {untypedMeals.length > 0 && (
            <p className="font-semibold text-dark-green">
              {t("data:dashboardTable.presetDay.untypedMeals", { meals: untypedMeals.join(", ") })}
            </p>
          )}
        </>
      }
      onSave={(value) => cell.createPreset(value, actions)}
      onClose={onClose}
    />
  );
};

export default CreatePresetEditor;
