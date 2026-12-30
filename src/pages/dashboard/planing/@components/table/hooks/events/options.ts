import { useEffect } from "react";
import { isShortcutEvent, matchesCommand } from "@src/helpers/keyboard";
import { useAppSelector } from "@src/store/store";
import type { Cell } from "../../@components/cells/@shared/data";
import type { TableActions } from "../../context/actions";

/** Las teclas propias de cada celda (`Cell.options`), sobre la misma celda que copiar y pegar */
const useCellOptions = ({
  target,
  isDisabled,
  actions,
}: {
  /** null: ni ratón ni celda resaltada */
  target: Cell | null;
  /** Con un editor abierto o arrastrando */
  isDisabled: boolean;
  actions: TableActions;
}) => {
  const commands = useAppSelector((state) => state.config.keyboardCommands.tableNavigation);

  useEffect(() => {
    if (isDisabled || !target) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (!isShortcutEvent(e)) return;
      const option = target.options.find(({ command }) => matchesCommand(e, commands[command]));
      if (!option) return;
      // Además, que la letra no se escriba en el buscador del editor que se abre
      e.preventDefault();
      option.run(actions);
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [target, isDisabled, actions, commands]);
};

export default useCellOptions;
