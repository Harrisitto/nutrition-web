import { useState } from "react";
import { useTranslation } from "react-i18next";
import ModalShell from "@src/components/global/ModalShell";
import { primaryButtonStyle } from "@src/components/styles";
import FromDate from "@src/helpers/dates";
import type { MeasureIds } from "@src/services/tanstack/data/catalogIds";
import {
  useFetchUserMeasuresForDateRange,
  useSaveMeasures,
} from "@src/services/tanstack/user/measures";
import { hintStyle, inputStyle, secondaryButtonStyle } from "../../styles";
import { ActivityLevels } from "../activityLevels";
import { useFormat } from "../format";
import { HelpButton } from "../helpButton";
import { NumberField } from "../numberField";
import { isTakenWhenMeasuring, measureRange, type Measure } from "./catalog";

/**
 * Medidas de un día: se apuntan, se corrigen y, si se vacían, se borran. Solo se guarda lo que cambia. Al cambiar de
 * día se conserva lo escrito, para quien rellena primero los números y después mira la fecha
 */
export const RegisterMeasures = ({
  catalog,
  measureIds,
  initialDate,
  onClose,
}: {
  catalog: Measure[];
  measureIds: MeasureIds;
  initialDate: string;
  onClose: () => void;
}) => {
  const { t } = useTranslation();
  const format = useFormat();
  const saveMeasures = useSaveMeasures();
  const [isSaving, setIsSaving] = useState(false);
  const [date, setDate] = useState(initialDate);
  const [drafts, setDrafts] = useState<Record<number, number | null>>({});
  const [areLevelsOpen, setAreLevelsOpen] = useState(false);

  // Sin fecha (al borrarla a mano) se sigue viendo el día de partida, pero no se guarda
  const day = new FromDate(date || initialDate);
  const savedQuery = useFetchUserMeasuresForDateRange({
    startDate: day,
    endDate: day,
    keepPrevious: true,
  });
  const isDayLoaded = savedQuery.isSuccess && !savedQuery.isPlaceholderData;
  const rows = catalog.map((measure) => {
    // Mientras llega otro día, o al guardar, la caché puede llevar medidas de otras fechas
    const savedValue =
      savedQuery.data?.[measure.id]?.find((point) => point.date === day.save())?.value ?? null;
    const draft = drafts[measure.id];
    const value = draft === undefined ? savedValue : draft;
    const range = measureRange(measure.id, measureIds);
    const isChanged = value !== savedValue;
    return {
      ...measure,
      value,
      range,
      isChanged,
      savedValue,
      isOutOfRange:
        isChanged && value !== null && !!range && (value < range.min || value > range.max),
    };
  });
  // Las demás solo salen si ese día tienen algo apuntado, para poder corregirlo, o si ya se ha escrito en ellas
  const shownRows = rows.filter(
    (row) =>
      isTakenWhenMeasuring(row, measureIds) || row.savedValue !== null || drafts[row.id] !== undefined,
  );
  const changes = rows.filter(({ isChanged }) => isChanged);
  const canSave =
    !!date &&
    isDayLoaded &&
    !isSaving &&
    changes.length > 0 &&
    !rows.some(({ isOutOfRange }) => isOutOfRange);

  const save = async () => {
    if (!canSave) return;
    setIsSaving(true);
    const isDone = await saveMeasures(
      date,
      changes.map(({ id, value, savedValue }) => ({
        measureId: id,
        value,
        exists: savedValue !== null,
      })),
    );
    setIsSaving(false);
    // Si algo falla, la ventana sigue abierta. Al reintentar solo se envía lo que falta
    if (isDone) onClose();
  };

  return (
    <ModalShell
      title={t("data:clientPage.measures.register")}
      onClose={() => {
        if (!isSaving) onClose();
      }}
      closeOnBackdrop={false}
      wide
    >
      <form
        className="flex flex-col gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          void save();
        }}
      >
        <div className="flex flex-wrap items-end justify-between gap-3">
          <label className="flex flex-col gap-1 text-sm text-text-body">
            {t("data:clientPage.measures.form.date")}
            <input
              type="date"
              required
              max={new FromDate().save()}
              value={date}
              onChange={(event) => setDate(event.target.value)}
              className={inputStyle}
            />
          </label>
          <p className={hintStyle}>{t("data:clientPage.measures.form.hint")}</p>
        </div>
        {savedQuery.isError && (
          <p role="alert" className="text-sm text-red-700">
            {t("data:clientPage.loadError")}
          </p>
        )}
        {/* Una casilla desactivada no coge el foco: se montan de nuevo cuando llega el primer día. Al cambiar de fecha
            no, para no sacar el foco de ella */}
        <div
          key={savedQuery.isPending ? "loading" : "ready"}
          className="grid grid-cols-1 gap-x-8 md:grid-cols-2"
        >
          {shownRows.map(({ id, name, units, description, value, range, savedValue, isChanged, isOutOfRange }) => (
            <div key={id} className="border-b border-fade-green py-2.5">
              <label className="flex items-center justify-between gap-4">
                <span className="flex min-w-0 flex-col">
                  <span className="text-sm font-medium text-text-body">{name}</span>
                  {isOutOfRange ? (
                    <span role="alert" className="text-xs font-medium text-red-700">
                      {t("data:clientPage.data.outOfRange", { ...range, unit: units })}
                    </span>
                  ) : isChanged && savedValue !== null ? (
                    <span role="status" className="text-xs font-medium text-amber-800">
                      {value === null
                        ? t("data:clientPage.measures.form.willDelete")
                        : t("data:clientPage.measures.form.willReplace", {
                            value: `${format.number(savedValue, 2)}${units ? ` ${units}` : ""}`,
                          })}
                    </span>
                  ) : (
                    description && <span className={hintStyle}>{description}</span>
                  )}
                </span>
                <NumberField
                  label={name}
                  // Sin unidad se deja el hueco, para que las casillas queden alineadas
                  unit={units || " "}
                  value={value}
                  onChange={(next) => setDrafts((current) => ({ ...current, [id]: next }))}
                  maxDecimals={2}
                  {...range}
                  autoFocus={id === measureIds.weight}
                  disabled={isSaving || !isDayLoaded}
                />
              </label>
              {/* Fuera de la etiqueta: si no, el botón sería parte del nombre de la casilla */}
              {id === measureIds.activityFactor && (
                <>
                  <HelpButton
                    isOpen={areLevelsOpen}
                    onToggle={() => setAreLevelsOpen((isOpen) => !isOpen)}
                  >
                    {t("data:clientPage.energy.factorHelp")}
                  </HelpButton>
                  {areLevelsOpen && (
                    <div className="pt-1">
                      <ActivityLevels factor={value} />
                    </div>
                  )}
                </>
              )}
            </div>
          ))}
        </div>
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} disabled={isSaving} className={secondaryButtonStyle}>
            {t("system:messages.cancel")}
          </button>
          <button type="submit" disabled={!canSave} className={primaryButtonStyle}>
            {t("system:messages.save")}
          </button>
        </div>
      </form>
    </ModalShell>
  );
};
