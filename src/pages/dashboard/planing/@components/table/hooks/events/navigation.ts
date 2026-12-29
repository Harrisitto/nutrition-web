import { useEffect } from "react";
import { useAppSelector } from "@src/store/store";
import type { Cell } from "../../@components/cells/@shared/data";
import type { TableActions } from "../../context/actions";

/** Flechas para mover la selección, `selectCell` para abrir la celda y `exitCell` para cerrar */
const useKeyboardNavigation = ({
  hasCells,
  selectedCell,
  isEditorOpen,
  closesOnExit,
  actions,
}: {
  hasCells: boolean;
  /** null: tras pinchar fuera. La primera flecha la vuelve a mostrar (`move`) */
  selectedCell: Cell | null;
  isEditorOpen: boolean;
  /** false: lo abierto atiende él solo la tecla de salir, porque puede tener que avisar de cambios sin guardar */
  closesOnExit: boolean;
  actions: TableActions;
}) => {
  const { exitCell, selectCell, moveUp, moveDown, moveLeft, moveRight } =
    useAppSelector((state) => state.config.keyboardCommands.tableNavigation);

  useEffect(() => {
    // Sin filas o sin días no hay celda: las teclas siguen siendo las de la página
    if (!hasCells) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      // El editor abierto ya ha consumido la tecla. Sin esto, un mismo Enter
      // guarda y cierra el portal desde el input y, al llegar aquí, lo vuelve a
      // abrir (`saveData` y `selectCell` son la misma tecla). Lo mismo pasa con
      // las flechas dentro del selector, que moverían la selección de la tabla.
      if (e.defaultPrevented) return;

      if (e.key === exitCell) {
        if (!isEditorOpen || !closesOnExit) return;
        e.preventDefault();
        actions.close();
        return;
      }

      if (isEditorOpen) return;

      if (e.key === selectCell) {
        if (!selectedCell) return;
        e.preventDefault();
        actions.open(selectedCell);
        return;
      }

      if (e.key === moveUp) {
        e.preventDefault();
        actions.move(-1, 0);
        return;
      }

      if (e.key === moveDown) {
        e.preventDefault();
        actions.move(1, 0);
        return;
      }

      if (e.key === moveLeft) {
        e.preventDefault();
        actions.move(0, -1);
        return;
      }

      if (e.key === moveRight) {
        e.preventDefault();
        actions.move(0, 1);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [
    hasCells,
    selectedCell,
    isEditorOpen,
    closesOnExit,
    actions,
    exitCell,
    selectCell,
    moveUp,
    moveDown,
    moveLeft,
    moveRight,
  ]);
};

export default useKeyboardNavigation;
