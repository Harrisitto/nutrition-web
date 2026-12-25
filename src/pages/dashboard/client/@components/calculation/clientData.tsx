import { useEffect, useRef, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Check, Pencil, X } from "lucide-react";
import { iconButtonStyle } from "@src/components/styles";
import FromDate from "@src/helpers/dates";
import { fatFreeMass, type BodyData } from "@src/helpers/energy";
import { useNotification } from "@src/store/slices/notification/hook";
import { MEASURE_IDS, useInsertUserMeasure } from "@src/services/tanstack/user/measures";
import { useUpdateClientBasics } from "@src/services/tanstack/user/profile";
import { hintStyle, inputStyle, sectionStyle, sectionTitleStyle } from "../../styles";
import { useFormat } from "../format";
import type { ClientBasics, LatestMeasures } from "./hook";
import { NumberField } from "./numberField";

type Draft = string | number | null;

/** Dato con su origen y un lápiz para corregirlo. Se guarda al confirmar, no al escribir */
const DataCard = ({
  label,
  value,
  source,
  initial,
  onSave,
  children,
}: {
  label: string;
  value: string | null;
  source?: string;
  initial: Draft;
  onSave: (draft: NonNullable<Draft>) => Promise<unknown>;
  children: (draft: Draft, setDraft: (draft: Draft) => void) => ReactNode;
}) => {
  const { t } = useTranslation();
  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState<Draft>(initial);
  const [isSaving, setIsSaving] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);

  // Al abrir el lápiz se escribe directamente, sin otro clic
  useEffect(() => {
    if (isEditing) formRef.current?.querySelector<HTMLElement>("input, select")?.focus();
  }, [isEditing]);

  const save = async () => {
    if (draft === null || draft === "") return;
    setIsSaving(true);
    try {
      await onSave(draft);
      setIsEditing(false);
    } catch {
      // El aviso lo pone la mutación; el campo sigue abierto con lo escrito
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="flex min-w-0 flex-col gap-1 rounded-xl border border-fade-green bg-white px-4 py-3">
      <span className="text-[10px] font-bold uppercase tracking-wider text-text-muted">{label}</span>
      {isEditing ? (
        <form
          ref={formRef}
          className="flex flex-wrap items-center gap-1"
          onSubmit={(event) => {
            event.preventDefault();
            void save();
          }}
        >
          {children(draft, setDraft)}
          <span className="flex shrink-0">
            <button
              type="submit"
              disabled={isSaving || draft === null || draft === ""}
              className={iconButtonStyle}
              aria-label={t("data:clientPage.data.save", { label })}
            >
              <Check className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setIsEditing(false)}
              className={iconButtonStyle}
              aria-label={t("data:clientPage.data.cancel")}
            >
              <X className="h-4 w-4" />
            </button>
          </span>
        </form>
      ) : (
        <div className="flex items-center justify-between gap-2">
          <span className={value === null ? "text-sm text-amber-800" : "font-semibold text-text-title"}>
            {value ?? t("data:clientPage.data.missing")}
          </span>
          <button
            type="button"
            onClick={() => {
              setDraft(initial);
              setIsEditing(true);
            }}
            className={iconButtonStyle}
            aria-label={t("data:clientPage.data.edit", { label })}
          >
            <Pencil className="h-4 w-4" />
          </button>
        </div>
      )}
      {source && <span className={hintStyle}>{source}</span>}
    </div>
  );
};

/** Datos de los que parte el cálculo. Son los del perfil y los de Medidas: aquí no se guarda ninguna copia */
export const ClientData = ({
  client,
  measures,
  body,
}: {
  client: ClientBasics;
  measures: LatestMeasures;
  body: BodyData;
}) => {
  const { t } = useTranslation();
  const format = useFormat();
  const insertMeasure = useInsertUserMeasure();
  const updateBasics = useUpdateClientBasics();
  const { addMutationError } = useNotification();
  const ffm = fatFreeMass(body);

  const measureCard = (
    key: "weight" | "height" | "bodyFat",
    unit: string,
    extraSource?: string,
  ) => {
    const measure = measures[MEASURE_IDS[key]];
    const label = t(`data:clientPage.data.${key}`);
    const measuredOn = measure && t("data:clientPage.data.measuredOn", { date: format.date(measure.date) });
    return (
      <DataCard
        label={label}
        value={measure ? `${format.number(measure.value, 1)} ${unit}` : null}
        source={[measuredOn, extraSource].filter(Boolean).join(" · ") || undefined}
        initial={measure?.value ?? null}
        onSave={(draft) =>
          insertMeasure
            .mutateAsync({
              measure_id: MEASURE_IDS[key],
              value: Number(draft),
              date: new FromDate().save(),
            })
            .catch((error) => {
              addMutationError(error);
              throw error;
            })
        }
      >
        {(draft, setDraft) => (
          <NumberField
            label={label}
            unit={unit}
            value={draft === null ? null : Number(draft)}
            onChange={setDraft}
            maxDecimals={1}
            positive
            className="w-20"
          />
        )}
      </DataCard>
    );
  };

  return (
    <section className={sectionStyle} aria-labelledby="calculation-data">
      <div>
        <h2 id="calculation-data" className={sectionTitleStyle}>
          {t("data:clientPage.data.title")}
        </h2>
        <p className={hintStyle}>{t("data:clientPage.data.hint")}</p>
      </div>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
        <DataCard
          label={t("data:clientPage.data.gender")}
          value={body.gender && t(`data:clientPage.data.genders.${body.gender}`)}
          initial={body.gender}
          onSave={(draft) =>
            updateBasics.mutateAsync({ gender: draft === "male" ? "male" : "female" })
          }
        >
          {(draft, setDraft) => (
            <select
              aria-label={t("data:clientPage.data.gender")}
              value={draft ?? ""}
              onChange={(event) => setDraft(event.target.value)}
              className={inputStyle}
            >
              <option value="" disabled>
                –
              </option>
              <option value="female">{t("data:clientPage.data.genders.female")}</option>
              <option value="male">{t("data:clientPage.data.genders.male")}</option>
            </select>
          )}
        </DataCard>
        <DataCard
          label={t("data:clientPage.data.age")}
          value={
            body.ageYears === null ? null : t("data:clientPage.data.years", { years: body.ageYears })
          }
          source={
            client.birth_date
              ? t("data:clientPage.data.bornOn", { date: format.date(client.birth_date) })
              : undefined
          }
          initial={client.birth_date}
          onSave={(draft) => updateBasics.mutateAsync({ birth_date: String(draft) })}
        >
          {(draft, setDraft) => (
            <input
              type="date"
              aria-label={t("data:clientPage.data.birthDate")}
              value={draft ?? ""}
              max={new FromDate().save()}
              onChange={(event) => setDraft(event.target.value)}
              className={`${inputStyle} min-w-0`}
            />
          )}
        </DataCard>
        {measureCard("weight", "kg")}
        {measureCard("height", "cm")}
        {measureCard(
          "bodyFat",
          "%",
          ffm === null
            ? t("data:clientPage.data.bodyFatUse")
            : t("data:clientPage.data.ffm", { kg: format.number(ffm, 1) }),
        )}
      </div>
    </section>
  );
};
