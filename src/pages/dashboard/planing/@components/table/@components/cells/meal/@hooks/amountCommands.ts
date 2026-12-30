import type { KeyboardEvent } from "react";
import { matchesCommand } from "@src/helpers/keyboard";

// Escribir y editar la cantidad, moverse, guardar y cerrar ganan a una tecla configurada igual
const RESERVED = /^([\d.,]|Backspace|Delete|Home|End|Tab|Enter|Escape|Arrow(Up|Down|Left|Right))$/;

/** Si una tecla configurada puede hacer algo en la ficha de cantidades */
export const isAmountCommand = (command: string) => !RESERVED.test(command);

/** Si la pulsación es el atajo `command` de la ficha de cantidades. Con Ctrl, Cmd o Alt siguen siendo del navegador */
export const matchesAmountCommand = (e: KeyboardEvent, command: string) =>
  !e.ctrlKey && !e.metaKey && !e.altKey && isAmountCommand(command) && matchesCommand(e.nativeEvent, command);
