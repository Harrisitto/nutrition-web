/**
 * Nombre con el que se guarda una tecla en `config.keyboardCommands`: `e.key` salvo la barra
 * espaciadora, que es " " y se guarda como "Space" (se ve en el selector de atajos).
 * Para comparar un KeyboardEvent con un atajo: `toCommandKey(e.key) === atajo`
 */
export const toCommandKey = (key: string) => (key === " " ? "Space" : key);

/** Si un KeyboardEvent es el atajo `command` de `config.keyboardCommands` */
export const matchesCommand = (e: KeyboardEvent, command: string) =>
  // Las letras sin distinguir mayúsculas: con Bloq Mayús "c" llega como "C"
  command.length === 1
    ? e.key.toLowerCase() === command.toLowerCase()
    : toCommandKey(e.key) === command;

/**
 * Si se está escribiendo en algún campo de la página (buscadores, etc.). En una casilla no se escribe: un interruptor con
 * el foco no debe bloquear los atajos
 */
export const isTyping = (e: KeyboardEvent) =>
  !!(e.target as HTMLElement | null)?.closest?.("input:not([type='checkbox']), textarea, select, [contenteditable='true']");

/** Si un keydown de window puede tratarse como atajo de la página */
export const isShortcutEvent = (e: KeyboardEvent) => {
  if (e.defaultPrevented || e.repeat) return false;
  // Ctrl/Cmd+C y similares siguen siendo los del navegador
  if (e.ctrlKey || e.metaKey || e.altKey) return false;
  return !isTyping(e);
};
