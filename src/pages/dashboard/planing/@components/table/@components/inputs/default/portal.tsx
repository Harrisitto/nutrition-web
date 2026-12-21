import { createPortal } from "react-dom";

const ModalShell = ({
  title,
  onClose,
  closeOnBackdrop = true,
  wide = false,
  children,
}: {
  title: string;
  onClose: () => void;
  /** false: el clic fuera no cierra, para no perder lo escrito */
  closeOnBackdrop?: boolean;
  /** Para dos columnas */
  wide?: boolean;
  children: React.ReactNode;
}) => {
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
        className={`w-full ${wide ? "max-w-5xl" : "max-w-xl"} max-h-full overflow-y-auto rounded-xl border border-nutrition-green/30 bg-white shadow-xl`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-nutrition-green/20 bg-nutrition-green/10 px-4 py-3">
          <h3 className="text-sm font-semibold text-dark-green">{title}</h3>
          <button
            type="button"
            // Como el clic fuera: el foco no sale del contenido, donde se atienden las teclas
            onMouseDown={(e) => e.preventDefault()}
            onClick={onClose}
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
