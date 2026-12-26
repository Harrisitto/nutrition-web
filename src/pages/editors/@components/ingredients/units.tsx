import { useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { Plus, Search, Trash2 } from "lucide-react";
import { iconButtonStyle } from "@src/components/styles";
import type { EditorCatalogItem } from "@src/services/tanstack/data/editorCatalogs";
import { fieldStyle, secondaryButtonStyle, sectionTitleStyle } from "../styles";
import { MAX_UNITS, type UnitRow } from "./form";

// Unidades en las que se puede pautar el ingrediente, sin repetir
export const Units = ({
  rows,
  options,
  gramUnitId,
  onChange,
  onManage,
  focusUnitId,
  onFocused,
}: {
  rows: UnitRow[];
  options: EditorCatalogItem[];
  gramUnitId: number | undefined;
  onChange: (rows: UnitRow[]) => void;
  onManage: () => void;
  // Unidad recién asignada desde la ventana: el foco va a sus gramos
  focusUnitId: number | null;
  onFocused: () => void;
}) => {
  const { t } = useTranslation();
  const used = new Set(rows.map((row) => row.unitId));
  // Solo se ofrecen las publicadas
  const free = options.filter((option) => option.status === "published" && !used.has(option.id));
  const gramsRef = useRef<HTMLInputElement>(null);

  // Se ejecuta después de que la ventana al cerrarse devuelva el foco al botón que la abrió
  useEffect(() => {
    if (focusUnitId === null) return;
    gramsRef.current?.focus();
    onFocused();
  }, [focusUnitId, onFocused]);
  // Los gramos primero, si faltan
  const next = free.find((option) => option.id === gramUnitId) ?? free[0];

  const label = (option: { name: string; symbol: string | null }) =>
    option.symbol && option.symbol !== option.name ? `${option.name} (${option.symbol})` : option.name;

  const update = (index: number, change: Partial<UnitRow>) =>
    onChange(rows.map((row, i) => (i === index ? { ...row, ...change } : row)));

  const changeUnit = (index: number, unitId: number) =>
    update(index, {
      unitId,
      // Los gramos de una unidad no valen para otra
      grams: unitId === gramUnitId ? "1" : "",
    });

  return (
    <section className="space-y-2">
      <h3 className={sectionTitleStyle}>{t("data:databaseEditors.ingredients.editor.unitsTitle")}</h3>
      {rows.map((row, index) => (
        <div key={index} className="flex flex-wrap items-end gap-2">
          <label className="block space-y-1">
            <span className="text-xs font-medium text-text-title">{t("data:databaseEditors.ingredients.editor.unit")}</span>
            <select
              value={row.unitId}
              onChange={(e) => changeUnit(index, Number(e.target.value))}
              className={`${fieldStyle} block`}
            >
              {options
                .filter((option) => option.id === row.unitId || free.includes(option))
                .map((option) => (
                  <option key={option.id} value={option.id}>
                    {label(option)}
                    {option.status === "retired" && ` ${t("data:databaseEditors.catalog.units.retiredSuffix")}`}
                  </option>
                ))}
            </select>
          </label>
          <label className="block space-y-1">
            <span className="text-xs font-medium text-text-title">
              {t("data:databaseEditors.ingredients.editor.unitGrams")}
            </span>
            <input
              ref={row.unitId === focusUnitId ? gramsRef : undefined}
              type="text"
              inputMode="decimal"
              readOnly={row.unitId === gramUnitId}
              value={row.grams}
              onChange={(e) => update(index, { grams: e.target.value })}
              className={`${fieldStyle} block w-32 tabular-nums read-only:text-text-muted`}
            />
          </label>
          <label className="block space-y-1">
            <span className="text-xs font-medium text-text-title">
              {t("data:databaseEditors.ingredients.editor.minAmount")}
            </span>
            <input
              type="text"
              inputMode="decimal"
              value={row.minScale}
              onChange={(e) => update(index, { minScale: e.target.value })}
              className={`${fieldStyle} block w-32 tabular-nums`}
            />
          </label>
          <button
            type="button"
            onClick={() => onChange(rows.filter((_, i) => i !== index))}
            aria-label={t("data:databaseEditors.ingredients.editor.removeUnit")}
            title={t("data:databaseEditors.ingredients.editor.removeUnit")}
            className={iconButtonStyle}
          >
            <Trash2 size={16} />
          </button>
        </div>
      ))}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => next && onChange([...rows, { unitId: next.id, grams: next.id === gramUnitId ? "1" : "", minScale: "1" }])}
          disabled={!next || rows.length >= MAX_UNITS}
          className={secondaryButtonStyle}
        >
          <Plus size={16} />
          {t("data:databaseEditors.ingredients.editor.addUnit")}
        </button>
        <button type="button" onClick={onManage} className={secondaryButtonStyle}>
          <Search size={16} />
          {t("data:databaseEditors.catalog.units.manage")}
        </button>
      </div>
    </section>
  );
};
