import { useId, useState, type KeyboardEvent, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import ModalShell from "@src/components/global/ModalShell";
import { cancelButtonStyle, confirmButtonStyle } from "@src/pages/dashboard/planing/@components/shared/styles";
import { useAppSelector } from "@src/store/store";

const MAX_LENGTH = 120;

/** Nombre de algo nuevo y si es para el cliente seleccionado o para todos (una dieta, un preajuste, una receta) */
const NameScopeEditor = ({
  title,
  initialName = "",
  labels,
  options,
  help,
  isAllDisabled = false,
  isSaveDisabled = false,
  onSave,
  onClose,
}: {
  title: string;
  /** Nombre propuesto */
  initialName?: string;
  /** Textos de la elección, si no son «Para quién», «Solo este cliente» y «Todos los clientes» */
  labels?: { scope: string; client: string; all: string };
  /** Más campos, debajo de la elección */
  options?: (isForAll: boolean) => ReactNode;
  /** Como función, según la opción elegida */
  help: ReactNode | ((isForAll: boolean) => ReactNode);
  /** No se puede elegir para todos */
  isAllDisabled?: boolean;
  /** Todavía no hay nada que guardar */
  isSaveDisabled?: boolean;
  /** false si falla: la ventana sigue abierta para reintentar */
  onSave: (value: { name: string; isForAll: boolean }) => Promise<boolean>;
  onClose: () => void;
}) => {
  const { t } = useTranslation();
  const { saveData, exitCell } = useAppSelector((state) => state.config.keyboardCommands.tableNavigation);
  const scopeName = useId();
  const [name, setName] = useState(initialName.slice(0, MAX_LENGTH));
  const [isForAll, setIsForAll] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  // «Para todos» puede dejar de valer cuando ya está elegido: no se guarda hasta elegir otra vez
  const canSave = !!name.trim() && !isSaving && !isSaveDisabled && !(isForAll && isAllDisabled);

  const save = async () => {
    if (!canSave) return;
    setIsSaving(true);
    const isSaved = await onSave({ name: name.trim(), isForAll });
    setIsSaving(false);
    if (isSaved) onClose();
  };

  const onKeyDown = (e: KeyboardEvent) => {
    // Una letra configurada para guardar o salir, en el nombre se escribe
    if (e.key.length === 1 && e.target instanceof HTMLInputElement && e.target.type === "text") return;
    // En un botón, Enter es pulsarlo
    if (e.key === saveData && !(e.target instanceof HTMLButtonElement)) {
      e.preventDefault();
      void save();
    } else if (e.key === exitCell) {
      e.preventDefault();
      onClose();
    }
  };

  return (
    <ModalShell title={title} onClose={onClose}>
      <div className="space-y-3" onKeyDown={onKeyDown}>
        <label className="block space-y-1">
          <span className="text-xs font-semibold text-dark-green">{t("data:dashboardTable.nameScope.name")}</span>
          <input
            type="text"
            autoFocus
            value={name}
            maxLength={MAX_LENGTH}
            // readOnly y no disabled: no pierde el foco, y con él las teclas
            readOnly={isSaving}
            // El propuesto, seleccionado: escribir lo sustituye
            onFocus={(e) => e.target.select()}
            onChange={(e) => setName(e.target.value)}
            className="w-full rounded-lg border border-nutrition-green/30 px-3 py-2 text-sm text-dark-green outline-none read-only:opacity-60 focus:border-dark-green"
          />
        </label>
        <fieldset disabled={isSaving} className="space-y-1 disabled:opacity-60">
          <legend className="text-xs font-semibold text-dark-green">{labels?.scope ?? t("data:dashboardTable.nameScope.scope")}</legend>
          {[false, true].map((option) => (
            <label key={String(option)} className="flex items-center gap-2 text-sm text-dark-green has-[:disabled]:opacity-60">
              <input
                type="radio"
                name={scopeName}
                checked={isForAll === option}
                disabled={option && isAllDisabled}
                onChange={() => setIsForAll(option)}
                className="accent-dark-green"
              />
              {labels?.[option ? "all" : "client"] ?? t(`data:dashboardTable.nameScope.${option ? "all" : "client"}`)}
            </label>
          ))}
        </fieldset>
        {options && <fieldset disabled={isSaving}>{options(isForAll)}</fieldset>}
        <div className="space-y-1 text-xs text-text-muted">
          {typeof help === "function" ? help(isForAll) : help}
        </div>
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} className={cancelButtonStyle}>
            {t("system:messages.cancel")}
          </button>
          <button type="button" disabled={!canSave} onClick={() => void save()} className={confirmButtonStyle}>
            {t("system:messages.save")}
          </button>
        </div>
      </div>
    </ModalShell>
  );
};

export default NameScopeEditor;
