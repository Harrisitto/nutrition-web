import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { ChevronDown, ChevronRight, Plus, Trash2 } from "lucide-react";
import { iconButtonStyle } from "@src/components/styles";
import useField from "@src/hooks/form/useField";
import useGroup from "@src/hooks/form/useGroup";
import type { EditorNamedItem } from "@src/services/tanstack/data/editorCatalogs";
import type { UnitDefaults } from "@src/services/tanstack/data/editorIngredients";
import { parseNumber } from "@src/services/tanstack/data/editorRecipes";
import { fieldStyle, secondaryButtonStyle, sectionTitleStyle } from "../styles";
import { MAX_UNITS, newUnitRow, type IngredientForm, type UnitForm } from "./form";

const UnitFields = ({
  form,
  options,
  defaults,
  onRemove,
  focused,
  onFocused,
}: {
  form: UnitForm;
  // Las que puede tener la fila
  options: EditorNamedItem[];
  defaults: UnitDefaults;
  onRemove: () => void;
  focused: boolean;
  onFocused: () => void;
}) => {
  const { t, i18n } = useTranslation();
  const unit = useField(form, "unitId");
  const grams = useField(form, "grams");
  const minScale = useField(form, "minScale");
  // El ajuste sale desplegado si hay que revisarlo: la unidad es nueva (aún sin gramos) y depende del alimento
  const [stepOpen, setStepOpen] = useState(() => !grams.value && !!defaults.minScales[Number(unit.value)]?.mixed);
  const gramsRef = useRef<HTMLInputElement>(null);

  // Se ejecuta después de que la ventana al cerrarse devuelva el foco al botón que la abrió
  useEffect(() => {
    if (!focused) return;
    gramsRef.current?.focus();
    onFocused();
  }, [focused, onFocused]);

  // Los gramos no tienen nada que rellenar
  const isGrams = unit.value === defaults.gramUnitId;
  const selected = options.find((option) => option.id === unit.value);
  const step = parseNumber(minScale.value);
  // Si está mal no se puede plegar, para que se vea
  const open = stepOpen || !step;

  const label = (option: EditorNamedItem) =>
    option.symbol && option.symbol !== option.name ? `${option.name} (${option.symbol})` : option.name;

  // Los gramos y el ajuste de una unidad no valen para otra
  const changeUnit = (unitId: number) => {
    const next = newUnitRow(unitId, defaults);
    unit.onChange(next.unitId);
    grams.onChange(next.grams);
    minScale.onChange(next.minScale);
    setStepOpen(!!defaults.minScales[unitId]?.mixed);
  };

  return (
    <div className="flex flex-wrap items-end gap-2">
      <label className="block space-y-1">
        <span className="block text-xs font-medium text-text-title">
          {t("data:databaseEditors.ingredients.editor.unit")}
        </span>
        <select
          value={unit.value}
          onChange={(e) => changeUnit(Number(e.target.value))}
          className={`${fieldStyle} block h-[38px] w-48`}
        >
          {options.map((option) => (
            <option key={option.id} value={option.id}>
              {label(option)}
              {option.status === "retired" && ` ${t("data:databaseEditors.catalog.units.retiredSuffix")}`}
            </option>
          ))}
        </select>
      </label>
      {!isGrams && (
        <label className="block w-48 space-y-1">
          <span className="block text-xs font-medium text-text-title">
            {/* «Peso de 1 cucharada»; con símbolo, «Peso de 1 ml» */}
            {t("data:databaseEditors.ingredients.editor.unitWeight", {
              unit: selected?.symbol ?? selected?.name.toLocaleLowerCase(i18n.language),
            })}
          </span>
          <span className="relative block">
            <input
              ref={gramsRef}
              type="text"
              inputMode="decimal"
              value={grams.value}
              onChange={(e) => grams.onChange(e.target.value)}
              className={`${fieldStyle} w-full pr-8 text-right tabular-nums`}
            />
            <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-sm text-text-muted">g</span>
          </span>
        </label>
      )}
      <div className="flex h-[38px] items-center gap-1">
        {!isGrams && (
          <button
            type="button"
            onClick={() => setStepOpen(!open)}
            aria-expanded={open}
            className="inline-flex items-center gap-0.5 rounded-lg px-1.5 py-1 text-xs text-text-muted hover:text-dark-green"
          >
            {open ? <ChevronDown size={14} aria-hidden /> : <ChevronRight size={14} aria-hidden />}
            {open
              ? t("data:databaseEditors.ingredients.editor.stepLabel")
              : t("data:databaseEditors.ingredients.editor.step", { step: step?.toLocaleString(i18n.language) })}
          </button>
        )}
        {!isGrams && open && (
          <>
            <input
              type="text"
              inputMode="decimal"
              value={minScale.value}
              onChange={(e) => {
                // Si estaba abierta por estar mal, que no se pliegue a mitad de escribir
                setStepOpen(true);
                minScale.onChange(e.target.value);
              }}
              aria-label={t("data:databaseEditors.ingredients.editor.stepLabel")}
              className={`${fieldStyle} w-16 tabular-nums`}
            />
            <span className="px-1 text-xs text-text-muted">{t("data:databaseEditors.ingredients.editor.stepHelp")}</span>
          </>
        )}
        <button
          type="button"
          onClick={onRemove}
          aria-label={t("data:databaseEditors.ingredients.editor.removeUnit")}
          title={t("data:databaseEditors.ingredients.editor.removeUnit")}
          className={iconButtonStyle}
        >
          <Trash2 size={16} />
        </button>
      </div>
    </div>
  );
};

// Unidades en las que se puede pautar el ingrediente, sin repetir
export const Units = ({
  form,
  usedIds,
  options,
  defaults,
  focusUnitId,
  onFocused,
}: {
  form: IngredientForm;
  // Las que ya tiene el ingrediente
  usedIds: number[];
  options: EditorNamedItem[];
  defaults: UnitDefaults;
  // Unidad recién asignada desde la ventana: el foco va a sus gramos
  focusUnitId: number | null;
  onFocused: () => void;
}) => {
  const { t } = useTranslation();
  const { rows, addRow, removeRow } = useGroup(form, "units");
  // Solo se ofrecen las publicadas
  const free = options.filter((option) => option.status === "published" && !usedIds.includes(option.id));
  // Los gramos primero, si faltan
  const next = free.find((option) => option.id === defaults.gramUnitId) ?? free[0];

  return (
    <section className="space-y-2">
      <h3 className={sectionTitleStyle}>{t("data:databaseEditors.ingredients.editor.unitsTitle")}</h3>
      {rows.map(({ key, form: row }, index) => (
        <UnitFields
          key={key}
          form={row}
          options={options.filter((option) => option.id === usedIds[index] || free.includes(option))}
          defaults={defaults}
          onRemove={() => removeRow(key)}
          focused={focusUnitId !== null && usedIds[index] === focusUnitId}
          onFocused={onFocused}
        />
      ))}
      <button
        type="button"
        onClick={() => next && addRow(newUnitRow(next.id, defaults))}
        disabled={!next || rows.length >= MAX_UNITS}
        className={secondaryButtonStyle}
      >
        <Plus size={16} />
        {t("data:databaseEditors.ingredients.editor.addUnit")}
      </button>
    </section>
  );
};
