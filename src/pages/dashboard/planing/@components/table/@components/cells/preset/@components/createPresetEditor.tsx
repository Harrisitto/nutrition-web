import { useTranslation } from "react-i18next";
import PresetChanges from "@src/pages/dashboard/planing/@components/shared/presetChanges";
import NameScopeEditor from "../../../inputs/default/nameScopeInput";
import { useTableActions } from "../../../../context/actions";
import type { PresetCell } from "../data";

/** Guarda el día como preajuste */
const CreatePresetEditor = ({ cell, onClose }: { cell: PresetCell; onClose: () => void }) => {
  const { t } = useTranslation();
  const actions = useTableActions();

  return (
    <NameScopeEditor
      title={t("data:dashboardTable.presetDay.createTitle")}
      help={
        <>
          <p>{t("data:dashboardTable.presetDay.createHelp")}</p>
          <PresetChanges meals={cell.planned?.meals ?? []} noTypeText={t("data:dashboardTable.presetDay.noType")} />
        </>
      }
      onSave={(value) => cell.createPreset(value, actions)}
      onClose={onClose}
    />
  );
};

export default CreatePresetEditor;
