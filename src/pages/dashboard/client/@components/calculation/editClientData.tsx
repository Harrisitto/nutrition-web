import { useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { primaryButtonStyle } from "@src/components/styles";
import FromDate from "@src/helpers/dates";
import { fatFreeMass, type BodyData, type Gender } from "@src/helpers/energy";
import ModalShell from "@src/components/global/ModalShell";
import type { MeasureIds } from "@src/services/tanstack/data/catalogIds";
import { useSaveMeasures } from "@src/services/tanstack/user/measures";
import { useUpdateClientBasics } from "@src/services/tanstack/user/profile";
import { hintStyle, inputStyle, secondaryButtonStyle } from "../../styles";
import { useFormat } from "../format";
import { measureRange } from "../measures/catalog";
import { NumberField } from "../numberField";
import { ActivityLevels } from "./activityLevels";
import { HelpButton } from "./helpButton";
import { EDITABLE_MEASURES, type ClientBasics, type LatestMeasures } from "./hook";

type EditableKey = (typeof EDITABLE_MEASURES)[number]["key"];

const Row = ({
  label,
  hint,
  error,
  help,
  children,
}: {
  label: string;
  hint?: string;
  /** Sale en lugar de `hint` */
  error?: string;
  /** Debajo y fuera de la etiqueta: si no, su botón sería parte del nombre de la casilla */
  help?: ReactNode;
  children: ReactNode;
}) => (
  <div className="border-b border-fade-green py-2.5">
    <label className="flex items-center justify-between gap-4">
      <span className="flex min-w-0 flex-col">
        <span className="text-sm font-medium text-text-body">{label}</span>
        {error ? (
          <span role="alert" className="text-xs font-medium text-red-700">
            {error}
          </span>
        ) : (
          hint && <span className={hintStyle}>{hint}</span>
        )}
      </span>
      {children}
    </label>
    {help}
  </div>
);

/**
 * Ventana para corregir los datos del deportista. Solo se guarda lo que cambia: una medida sin tocar no crea un
 * registro con la fecha de hoy. Un dato que ya existe no se puede dejar vacío, porque desde aquí no se borra
 */
export const EditClientData = ({
  client,
  measureIds,
  measures,
  body,
  onClose,
}: {
  client: ClientBasics;
  measureIds: MeasureIds;
  measures: LatestMeasures;
  body: BodyData;
  onClose: () => void;
}) => {
  const { t } = useTranslation();
  const format = useFormat();
  const saveMeasures = useSaveMeasures();
  const updateBasics = useUpdateClientBasics();
  const [isSaving, setIsSaving] = useState(false);
  const [birthDate, setBirthDate] = useState(client.birth_date ?? "");
  const [gender, setGender] = useState<Gender | "">(body.gender ?? "");
  const [areLevelsOpen, setAreLevelsOpen] = useState(false);
  const [values, setValues] = useState<Record<EditableKey, number | null>>({
    // El último registro, no body.weightKg: ese es la media de la semana
    weight: measures[measureIds.weight]?.value ?? null,
    height: measures[measureIds.height]?.value ?? null,
    bodyFat: measures[measureIds.bodyFat]?.value ?? null,
    activityFactor: measures[measureIds.activityFactor]?.value ?? null,
  });
  const today = new FromDate().save();
  // Con lo escrito, para ver el efecto antes de guardar
  const ffm = fatFreeMass({ ...body, weightKg: values.weight, bodyFatPct: values.bodyFat });

  // Solo lo que se cambia: un registro antiguo fuera de los límites no impide corregir lo demás
  const isOutOfRange = (key: EditableKey) => {
    const value = values[key];
    const range = measureRange(measureIds[key], measureIds);
    return (
      value !== null &&
      value !== measures[measureIds[key]]?.value &&
      !!range &&
      (value < range.min || value > range.max)
    );
  };
  const hasErrors = EDITABLE_MEASURES.some(({ key }) => isOutOfRange(key));

  const save = async () => {
    if (hasErrors) return;
    const basics = {
      ...(birthDate && birthDate !== client.birth_date && { birth_date: birthDate }),
      ...(gender && gender !== body.gender && { gender }),
    };
    const changes = EDITABLE_MEASURES.flatMap(({ key }) => {
      const value = values[key];
      const measureId = measureIds[key];
      const latest = measures[measureId];
      if (value === null || value === latest?.value) return [];
      return { measureId, value, exists: latest?.date === today };
    });

    setIsSaving(true);
    const [areMeasuresSaved, areBasicsSaved] = await Promise.all([
      saveMeasures(today, changes),
      Object.keys(basics).length === 0 ||
        updateBasics.mutateAsync(basics).then(
          () => true,
          () => false,
        ),
    ]);
    setIsSaving(false);
    // Si algo falla, la ventana sigue abierta con lo escrito. Al reintentar solo se envía lo que falta
    if (areMeasuresSaved && areBasicsSaved) onClose();
  };

  const measureHint = (key: EditableKey) => {
    const measure = measures[measureIds[key]];
    const measuredOn =
      measure &&
      t(`data:clientPage.data.${key === "activityFactor" ? "recordedOn" : "measuredOn"}`, {
        date: format.date(measure.date),
      });
    if (key !== "bodyFat") return measuredOn;
    const use =
      ffm === null
        ? t("data:clientPage.data.bodyFatUse")
        : t("data:clientPage.data.ffm", { kg: format.number(ffm, 1) });
    return [measuredOn, use].filter(Boolean).join(" · ");
  };

  return (
    <ModalShell
      title={t("data:clientPage.data.title")}
      onClose={() => {
        if (!isSaving) onClose();
      }}
      closeOnBackdrop={false}
    >
      <form
        className="flex flex-col"
        onSubmit={(event) => {
          event.preventDefault();
          void save();
        }}
      >
        <p className={hintStyle}>{t("data:clientPage.data.hint")}</p>
        {EDITABLE_MEASURES.map(({ key, unit }) => (
          <Row
            key={key}
            label={t(`data:clientPage.data.${key}`)}
            hint={measureHint(key)}
            error={
              isOutOfRange(key)
                ? t("data:clientPage.data.outOfRange", {
                    ...measureRange(measureIds[key], measureIds),
                    unit,
                  })
                : undefined
            }
            help={
              key === "activityFactor" && (
                <>
                  <HelpButton
                    isOpen={areLevelsOpen}
                    onToggle={() => setAreLevelsOpen((isOpen) => !isOpen)}
                  >
                    {t("data:clientPage.energy.factorHelp")}
                  </HelpButton>
                  {areLevelsOpen && (
                    <div className="pt-1">
                      <ActivityLevels factor={values.activityFactor} />
                    </div>
                  )}
                </>
              )
            }
          >
            <NumberField
              label={t(`data:clientPage.data.${key}`)}
              // Sin unidad se deja el hueco, para que las casillas queden alineadas
              unit={unit ?? " "}
              value={values[key]}
              onChange={(value) => setValues((current) => ({ ...current, [key]: value }))}
              maxDecimals={key === "activityFactor" ? 2 : 1}
              {...measureRange(measureIds[key], measureIds)}
              // Lo que más se corrige es el peso
              autoFocus={key === "weight"}
              required={measures[measureIds[key]] !== undefined}
            />
          </Row>
        ))}
        <Row label={t("data:clientPage.data.birthDate")}>
          <input
            type="date"
            value={birthDate}
            max={today}
            required={client.birth_date !== null}
            onChange={(event) => setBirthDate(event.target.value)}
            className={inputStyle}
          />
        </Row>
        <Row label={t("data:clientPage.data.gender")}>
          <select
            value={gender}
            onChange={(event) => setGender(event.target.value === "male" ? "male" : "female")}
            className={inputStyle}
          >
            <option value="" disabled>
              –
            </option>
            <option value="female">{t("data:clientPage.data.genders.female")}</option>
            <option value="male">{t("data:clientPage.data.genders.male")}</option>
          </select>
        </Row>
        <div className="flex justify-end gap-2 pt-4">
          <button type="button" onClick={onClose} disabled={isSaving} className={secondaryButtonStyle}>
            {t("system:messages.cancel")}
          </button>
          <button type="submit" disabled={isSaving || hasErrors} className={primaryButtonStyle}>
            {t("system:messages.save")}
          </button>
        </div>
      </form>
    </ModalShell>
  );
};
