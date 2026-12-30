import { useState } from "react";
import { useTranslation } from "react-i18next";
import ModalShell from "@src/components/global/ModalShell";
import { useAppSelector } from "@src/store/store";
import { cancelButtonStyle, confirmButtonStyle } from "@src/pages/dashboard/planing/@components/shared/styles";

const getRoundedNumber = (value: number) => {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.round(value));
};

const NumericEditor = ({
  title,
  initialValue,
  onSave,
  onClose,
}: {
  title: string;
  initialValue: number;
  onSave: (value: number) => void;
  onClose: () => void;
}) => {
  const { t } = useTranslation();
  const saveKey = useAppSelector(
    (state) => state.config.keyboardCommands.tableNavigation.saveData,
  );
  const closeKey = useAppSelector(
    (state) => state.config.keyboardCommands.tableNavigation.exitCell,
  );
  const [value, setValue] = useState<number>(getRoundedNumber(initialValue));

  return (
    <ModalShell title={title} onClose={onClose}>
      <div className="space-y-3">
        <input
          autoFocus
          type="number"
          min={0}
          value={value > 0 ? value : ""}
          placeholder="0"
          // Seleccionado al abrir: escribir sustituye el número que hay
          onFocus={(e) => e.target.select()}
          onChange={(e) => setValue(getRoundedNumber(Number(e.target.value)))}
          onKeyDown={(e) => {
            if (e.key === saveKey) {
              e.preventDefault();
              onSave(getRoundedNumber(value));
              onClose();
              return;
            }
            if (e.key === closeKey) {
              e.preventDefault();
              onClose();
            }
          }}
          className="w-full rounded-lg border border-nutrition-green/30 px-3 py-2 text-sm text-dark-green outline-none focus:border-dark-green"
        />
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className={cancelButtonStyle}
          >
            {t("system:messages.cancel")}
          </button>
          <button
            type="button"
            onClick={() => {
              onSave(getRoundedNumber(value));
              onClose();
            }}
            className={confirmButtonStyle}
          >
            {t("system:messages.save")}
          </button>
        </div>
      </div>
    </ModalShell>
  );
};

export default NumericEditor;
