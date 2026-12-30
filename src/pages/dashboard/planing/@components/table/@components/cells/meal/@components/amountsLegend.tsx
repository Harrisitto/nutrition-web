import type { CSSProperties } from "react";
import { useTranslation } from "react-i18next";
import { MealDraft, type MealDraftRow } from "@src/helpers/mealDraft";
import { useAppSelector } from "@src/store/store";
import { useShiftHeld } from "@src/pages/dashboard/planing/@components/shared/hooks/shiftHeld";
import { legendStyle } from "@src/pages/dashboard/planing/@components/shared/styles";
import { KeyList, KeyRow } from "../../../keyList";
import { isAmountCommand } from "../@hooks/amountCommands";

const WIDTH = 200;
const GAP = 8;

interface AmountsLegendProps {
  /** Dónde está la ficha */
  card: { top: number; left: number; width: number };
  /** Fila de la cantidad con el foco */
  row: MealDraftRow | undefined;
  hasManyRows: boolean;
  canSave: boolean;
  /** null: la comida no tiene receta que fijar */
  isFixed: boolean | null;
}

/** Aguantando Mayús, las teclas que hacen algo en la ficha de cantidades. Va a su lado, sin tapar ni mover nada */
const AmountsLegend = ({ card, row, hasManyRows, canSave, isFixed }: AmountsLegendProps) => {
  const { t } = useTranslation();
  const commands = useAppSelector((state) => state.config.keyboardCommands.amountsCard);
  const closeKey = useAppSelector((state) => state.config.keyboardCommands.tableNavigation.exitCell);
  if (!useShiftHeld()) return null;

  const right = card.left + card.width + GAP;
  const style: CSSProperties =
    right + WIDTH <= window.innerWidth
      ? { top: card.top, left: right }
      : { top: card.top, right: window.innerWidth - card.left + GAP };
  const isRemoved = !!row && MealDraft.isRemoved(row);
  const keys = [
    { key: commands.toggleFood, text: isRemoved ? "keys.restore" : "keys.remove", isActive: !!row },
    { key: commands.openProduct, text: "keys.product", isActive: !!row && !isRemoved },
    { key: commands.addFood, text: "addFood", isActive: true },
    { key: commands.toggleFixed, text: isFixed ? "keys.unfix" : "keys.fix", isActive: isFixed !== null },
  ].filter(({ key, isActive }) => isActive && isAmountCommand(key));

  return (
    <div style={{ ...style, maxWidth: WIDTH }} className={`pointer-events-none fixed z-[1100] opacity-90 ${legendStyle}`}>
      <KeyList>
        {!!row && hasManyRows && <KeyRow shortcut="↑ ↓" text={t("data:dashboardTable.amountsCard.keys.move")} />}
        {keys.map(({ key, text }) => (
          <KeyRow key={text} shortcut={key} text={t(`data:dashboardTable.amountsCard.${text}`)} />
        ))}
        {!!row && canSave && <KeyRow shortcut="Enter" text={t("data:dashboardTable.amountsCard.keys.save")} />}
        <KeyRow shortcut={closeKey} text={t("data:dashboardTable.amountsCard.keys.close")} />
      </KeyList>
    </div>
  );
};

export default AmountsLegend;
