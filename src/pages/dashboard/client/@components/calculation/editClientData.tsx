import { useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { primaryButtonStyle } from "@src/components/styles";
import FromDate from "@src/helpers/dates";
import { fatFreeMass, type BodyData, type Gender } from "@src/helpers/energy";
import ModalShell from "@src/components/global/ModalShell";
import {
  MEASURE_IDS,
  MEASURE_RANGES,
  useInsertUserMeasure,
  useUpdateUserMeasure,
} from "@src/services/tanstack/user/measures";
import { useUpdateClientBasics } from "@src/services/tanstack/user/profile";
import { useNotification } from "@src/store/slices/notification/hook";
import { hintStyle, inputStyle, secondaryButtonStyle } from "../../styles";
import { useFormat } from "../format";
import { BODY_MEASURES, type ClientBasics, type LatestMeasures } from "./hook";
import { NumberField } from "./numberField";

const Row = ({
  label,
  hint,
  error,
  children,
}: {
  label: string;
  hint?: string;
  /** Sale en lugar de `hint` */
  error?: string;
  children: ReactNode;
}) => (
  <label className="flex items-center justify-between gap-4 border-b border-fade-green py-2.5">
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
);

/**
 * Ventana para corregir los datos del deportista. Solo se guarda lo que cambia: una medida sin tocar no crea un
 * registro con la fecha de hoy. Un dato que ya existe no se puede dejar vacío, porque desde aquí no se borra
 */
export const EditClientData = ({
  client,
  measures,
  body,
  onClose,
}: {
  client: ClientBasics;
  measures: LatestMeasures;
  body: BodyData;
  onClose: () => void;
}) => {
  const { t } = useTranslation();
  const format = useFormat();
  const insertMeasure = useInsertUserMeasure();
  const updateMeasure = useUpdateUserMeasure();
  const updateBasics = useUpdateClientBasics();
  const { addMutationError } = useNotification();
  const [isSaving, setIsSaving] = useState(false);
  const [birthDate, setBirthDate] = useState(client.birth_date ?? "");
  const [gender, setGender] = useState<Gender | "">(body.gender ?? "");
  const [values, setValues] = useState<Record<keyof typeof MEASURE_IDS, number | null>>({
    // El último registro, no body.weightKg: ese es la media de la semana
    weight: measures[MEASURE_IDS.weight]?.value ?? null,
    height: measures[MEASURE_IDS.height]?.value ?? null,
    bodyFat: measures[MEASURE_IDS.bodyFat]?.value ?? null,
  });
  const today = new FromDate().save();
  // Con lo escrito, para ver el efecto antes de guardar
  const ffm = fatFreeMass({ ...body, weightKg: values.weight, bodyFatPct: values.bodyFat });

  // Solo lo que se cambia: un registro antiguo fuera de los límites no impide corregir lo demás
  const isOutOfRange = (key: keyof typeof MEASURE_IDS) => {
    const value = values[key];
    const { min, max } = MEASURE_RANGES[key];
    return (
      value !== null &&
      value !== measures[MEASURE_IDS[key]]?.value &&
      (value < min || value > max)
    );
  };
  const hasErrors = BODY_MEASURES.some(({ key }) => isOutOfRange(key));

  const save = async () => {
    if (hasErrors) return;
    const basics = {
      ...(birthDate && birthDate !== client.birth_date && { birth_date: birthDate }),
      ...(gender && gender !== body.gender && { gender }),
    };
    const changes: Promise<unknown>[] = BODY_MEASURES.flatMap(({ key }) => {
      const value = values[key];
      const measureId = MEASURE_IDS[key];
      const latest = measures[measureId];
      if (value === null || value === latest?.value) return [];
      return (latest?.date === today ? updateMeasure : insertMeasure)
        .mutateAsync({ measure_id: measureId, value, date: today })
        .catch((error) => {
          addMutationError(error);
          throw error;
        });
    });
    if (Object.keys(basics).length > 0) changes.push(updateBasics.mutateAsync(basics));

    setIsSaving(true);
    const results = await Promise.allSettled(changes);
    setIsSaving(false);
    // Si algo falla, la ventana sigue abierta con lo escrito. Al reintentar solo se envía lo que falta
    if (results.every(({ status }) => status === "fulfilled")) onClose();
  };

  const measureHint = (key: keyof typeof MEASURE_IDS) => {
    const measure = measures[MEASURE_IDS[key]];
    const measuredOn =
      measure && t("data:clientPage.data.measuredOn", { date: format.date(measure.date) });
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
        {BODY_MEASURES.map(({ key, unit }) => (
          <Row
            key={key}
            label={t(`data:clientPage.data.${key}`)}
            hint={measureHint(key)}
            error={
              isOutOfRange(key)
                ? t("data:clientPage.data.outOfRange", { ...MEASURE_RANGES[key], unit })
                : undefined
            }
          >
            <NumberField
              label={t(`data:clientPage.data.${key}`)}
              unit={unit}
              value={values[key]}
              onChange={(value) => setValues((current) => ({ ...current, [key]: value }))}
              maxDecimals={1}
              {...MEASURE_RANGES[key]}
              // Lo que más se corrige es el peso
              autoFocus={key === "weight"}
              required={measures[MEASURE_IDS[key]] !== undefined}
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
