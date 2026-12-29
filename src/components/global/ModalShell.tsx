import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { createPortal } from "react-dom";
import { useTranslation } from "react-i18next";
import { dangerButtonStyle } from "@src/components/styles";

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

const ModalShell = ({
  title,
  onClose,
  closeOnBackdrop = true,
  wide = false,
  onClear,
  children,
}: {
  title: string;
  onClose: () => void;
  /** false: el clic fuera no cierra, para no perder lo escrito */
  closeOnBackdrop?: boolean;
  /** Para dos columnas */
  wide?: boolean;
  /** Botón rojo «Limpiar», al lado de «Esc». El contenido lleva autoFocus: si no, el foco empezaría en este botón */
  onClear?: () => void;
  children: React.ReactNode;
}) => {
  const { t } = useTranslation();
  const titleId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);
  // Elemento con el foco al abrir (se lee en el primer render, antes de que un autoFocus lo mueva)
  const [opener] = useState(() =>
    document.activeElement instanceof HTMLElement ? document.activeElement : null,
  );

  useEffect(() => {
    const dialog = dialogRef.current;
    // Si un hijo ya se ha llevado el foco (autoFocus) se respeta
    if (dialog && !dialog.contains(document.activeElement)) {
      (dialog.querySelector<HTMLElement>(FOCUSABLE) ?? dialog).focus();
    }
    return () => {
      // Ya hay otra ventana con el foco (cambiar de tipo, añadir alimento): no se le quita. Tampoco en el doble
      // montaje de StrictMode, en desarrollo
      if (document.activeElement?.closest('[role="dialog"]')) return;
      if (opener?.isConnected) opener.focus();
    };
  }, [opener]);

  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    // Los hijos que ya gestionan su tecla de cerrar hacen preventDefault: no se cierra dos veces
    if (e.key === "Escape" && !e.defaultPrevented) {
      e.preventDefault();
      onClose();
      return;
    }
    if (e.key !== "Tab") return;
    const dialog = dialogRef.current;
    if (!dialog) return;
    const items = [...dialog.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(
      (el) => el.offsetParent !== null,
    );
    if (items.length === 0) {
      e.preventDefault();
      dialog.focus();
      return;
    }
    const first = items[0];
    const last = items[items.length - 1];
    const active = document.activeElement;
    if (e.shiftKey && (active === first || active === dialog)) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && active === last) {
      e.preventDefault();
      first.focus();
    }
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[1200] flex items-center justify-center bg-black/45 p-4"
      onClick={closeOnBackdrop ? onClose : undefined}
      // El foco se queda donde estaba: si no cierra (o pide confirmación), las teclas siguen en la ventana. Ninguna
      // ventana guarda al perder el foco, así que cuando cierra da igual
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) e.preventDefault();
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        onKeyDown={handleKeyDown}
        className={`w-full ${wide ? "max-w-5xl" : "max-w-xl"} max-h-full overflow-y-auto rounded-xl border border-nutrition-green/30 bg-white shadow-xl outline-none`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 border-b border-nutrition-green/20 bg-nutrition-green/10 px-4 py-3">
          <h3 id={titleId} className="min-w-0 flex-1 text-sm font-semibold text-dark-green">
            {title}
          </h3>
          {onClear && (
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={onClear}
              className={dangerButtonStyle}
            >
              {t("system:messages.clear")}
            </button>
          )}
          <button
            type="button"
            // Como el clic fuera: el foco no sale del contenido, donde se atienden las teclas
            onMouseDown={(e) => e.preventDefault()}
            onClick={onClose}
            aria-label={t("system:a11y.closeDialog")}
            className="rounded-md px-2 py-1 text-xs font-semibold text-dark-green hover:bg-nutrition-green/20"
          >
            Esc
          </button>
        </div>
        <div className="p-4">{children}</div>
      </div>
    </div>,
    document.body,
  );
};

export default ModalShell;
