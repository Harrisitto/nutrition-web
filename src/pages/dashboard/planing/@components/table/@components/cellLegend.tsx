import { useTranslation } from "react-i18next";
import { useAppSelector } from "@src/store/store";
import type { Cell } from "./cells/@shared/data";
import { MealCell } from "./cells/meal/data";
import MealPasteKeys from "./cells/meal/@components/mealPasteKeys";
import { KeyList, KeyRow } from "./keyList";

export interface CellLegendProps {
  cell: Cell;
  /** La tecla de abrir solo actúa sobre la resaltada, no sobre la de debajo del ratón */
  isSelected: boolean;
  /** Lo que se pegaría en ella; null: nada */
  pasteFrom: Cell | null;
}

// Las letras, en mayúscula como en el teclado
const keyLabel = (key: string) => (key.length === 1 ? key.toUpperCase() : key);

/** Las teclas que hacen algo en la celda, con las que haya configuradas */
const CellLegend = ({ cell, isSelected, pasteFrom }: CellLegendProps) => {
  const { t } = useTranslation();
  const commands = useAppSelector((state) => state.config.keyboardCommands.tableNavigation);
  const mealToPaste = pasteFrom instanceof MealCell ? pasteFrom.meal : undefined;

  return (
    <KeyList>
      {isSelected && <KeyRow shortcut={keyLabel(commands.selectCell)} text={t(cell.openLabel)} />}
      {cell.options.map(({ command, label }) => (
        <KeyRow key={command} shortcut={keyLabel(commands[command])} text={t(label)} />
      ))}
      {cell.canCopy && <KeyRow shortcut={keyLabel(commands.copyCell)} text={t("data:dashboardTable.legend.copy")} />}
      {mealToPaste ? (
        <MealPasteKeys meal={mealToPaste} isDrop={false} />
      ) : (
        pasteFrom && (
          <KeyRow
            shortcut={keyLabel(commands.pasteCell)}
            text={t("data:dashboardTable.legend.paste", { text: pasteFrom.text })}
          />
        )
      )}
    </KeyList>
  );
};

export default CellLegend;
