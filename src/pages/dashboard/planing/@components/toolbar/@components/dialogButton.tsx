import { useEffect, useState, type KeyboardEvent as ReactKeyboardEvent, type ReactNode } from "react";
import ModalShell from "@src/components/global/ModalShell";
import { isDialogSaving } from "@src/services/tanstack/queryClient";
import { useShortcut } from "@src/hooks/helpers/shortcut";
import { ShortcutKey } from "@src/pages/dashboard/planing/@components/shared/shortcutKey";
import { toolbarButtonStyle } from "../styles";

interface DialogButtonProps {
  label: string;
  /** Título de la ventana y lo que hace el botón */
  title: string;
  /** Tecla que hace lo mismo que pulsar el botón */
  shortcut: string;
  icon: ReactNode;
  /** Detrás del nombre */
  summary?: ReactNode;
  children: (close: () => void) => ReactNode;
}

// Lo que se teclea en la ventana no llega a la tabla, que escucha en window: las flechas no moverían el cursor
const stopKeys = (e: ReactKeyboardEvent) => e.stopPropagation();

/** Botón de la botonera que abre una ventana en el centro de la pantalla */
const DialogButton = ({ label, title, shortcut, icon, summary, children }: DialogButtonProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const open = () => setIsOpen(true);
  // Mientras guarda no se cierra: si falla, el aviso sale en la ventana y no se pierde lo escrito
  const close = () => {
    if (!isDialogSaving()) setIsOpen(false);
  };
  useShortcut(shortcut, open);

  // Al quitarse de la ventana lo que tenía el foco (eliminar una nota, pasar a editarla...) se lo queda la página: las
  // teclas llegarían a la tabla de debajo y Esc no cerraría. Se lo devuelve a la ventana
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      const dialog = document.querySelector<HTMLElement>('[aria-modal="true"]');
      if (!dialog || dialog.contains(document.activeElement)) return;
      e.stopImmediatePropagation();
      if (e.key === "Escape") {
        e.preventDefault();
        if (!isDialogSaving()) setIsOpen(false);
      } else dialog.focus();
    };

    // En captura: antes que la tabla, que también escucha en window
    window.addEventListener("keydown", handleKeyDown, { capture: true });
    return () => window.removeEventListener("keydown", handleKeyDown, { capture: true });
  }, [isOpen]);

  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        aria-keyshortcuts={shortcut}
        title={`${title} (${shortcut})`}
        onClick={open}
        className={toolbarButtonStyle(false)}
      >
        {icon}
        {label}
        {summary}
        <ShortcutKey shortcut={shortcut} />
      </button>
      {isOpen && (
        <div onKeyDown={stopKeys}>
          {/* El clic fuera no cierra: se perdería lo escrito */}
          <ModalShell title={title} onClose={close} closeOnBackdrop={false}>
            {children(close)}
          </ModalShell>
        </div>
      )}
    </>
  );
};

export default DialogButton;
