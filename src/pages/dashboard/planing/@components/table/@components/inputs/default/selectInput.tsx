import {
  useState,
  useEffect,
  useRef,
  useMemo,
  useCallback,
  type ReactNode,
  type KeyboardEvent,
} from "react";
import { useTranslation } from "react-i18next";
import ModalShell from "@src/pages/dashboard/planing/@components/shared/portal";
import { useAppSelector } from "@src/store/store";
import { cancelButtonStyle, confirmButtonStyle } from "@src/pages/dashboard/planing/@components/shared/styles";

interface SelectEditorProps<T> {
  title: string;
  options: T[];
  initialValue?: T;
  getOptionId: (option: T) => string | number;
  getOptionLabel?: (option: T) => string;
  renderOption?: (
    option: T,
    state: { isSelected: boolean; isFocused: boolean },
  ) => ReactNode;
  onSave: (value: T) => void;
  onClose: () => void;
  /** false: elegir una opción no cierra, p.ej. si lleva a otra pantalla. Cierra quien recibe onSave */
  closeOnSave?: boolean;
  searchable?: boolean;
  /** Se llama al acercarse al final de la lista (paginacion infinita) */
  onScrollEnd?: () => void;
  /** Contenido extra al final de la lista, p.ej. "Cargando..." */
  listFooter?: ReactNode;
  /**
   * false: sin "Cancelar" ni "Guardar". El clic y Enter en una opción ya guardan, y Esc, el botón "Esc" y el clic
   * fuera ya cierran
   */
  showActions?: boolean;
  /** false: ninguna opción marcada al abrir. Enter no guarda nada hasta moverse a una o buscar */
  focusFirst?: boolean;
  /** Si no hay ninguna opción que elegir (buscando, siempre «Sin resultados») */
  emptyText?: string;
  /** Botón «Limpiar» en la cabecera de la ventana */
  onClear?: () => void;
}

function SelectEditor<T>({
  title,
  options,
  initialValue,
  getOptionId,
  getOptionLabel = (item) => String(item),
  renderOption,
  onSave,
  onClose,
  closeOnSave = true,
  searchable = true,
  onScrollEnd,
  listFooter,
  showActions = true,
  focusFirst = true,
  emptyText,
  onClear,
}: SelectEditorProps<T>) {
  const { t } = useTranslation();
  const saveKey = useAppSelector(
    (state) => state.config.keyboardCommands.tableNavigation.saveData,
  );
  const closeKey = useAppSelector(
    (state) => state.config.keyboardCommands.tableNavigation.exitCell,
  );

  const [searchQuery, setSearchQuery] = useState("");
  const listRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  const filteredOptions = useMemo(() => {
    if (!searchQuery.trim()) return options;
    const query = searchQuery.toLowerCase();
    return options.filter((opt) =>
      getOptionLabel(opt).toLowerCase().includes(query),
    );
  }, [options, searchQuery, getOptionLabel]);

  const initialIndex = useMemo(() => {
    const fallback = focusFirst ? 0 : -1;
    if (initialValue === undefined) return fallback;
    const targetId = getOptionId(initialValue);
    const idx = options.findIndex((opt) => getOptionId(opt) === targetId);
    return idx !== -1 ? idx : fallback;
  }, [options, initialValue, getOptionId, focusFirst]);

  const [focusedIndex, setFocusedIndex] = useState<number>(initialIndex);
  const [selectedValue, setSelectedValue] = useState<T | undefined>(
    initialValue,
  );

  // Al buscar se enfoca el primer resultado; sin búsqueda, la opción ya elegida
  useEffect(() => {
    setFocusedIndex(searchQuery.trim() ? 0 : initialIndex);
  }, [searchQuery, initialIndex]);

  // Ajuste de scroll garantizando medidas correctas en el DOM
  useEffect(() => {
    if (!listRef.current) return;

    const frameId = requestAnimationFrame(() => {
      const container = listRef.current;
      if (!container) return;

      const focusedElement = container.children[focusedIndex] as HTMLElement;

      if (focusedElement) {
        const containerTop = container.scrollTop;
        const containerBottom = containerTop + container.clientHeight;
        const elemTop = focusedElement.offsetTop;
        const elemBottom = elemTop + focusedElement.offsetHeight;

        if (elemTop < containerTop) {
          container.scrollTop = elemTop;
        } else if (elemBottom > containerBottom) {
          container.scrollTop = elemBottom - container.clientHeight;
        }
      }
    });

    return () => cancelAnimationFrame(frameId);
  }, [focusedIndex, filteredOptions]);

  // Al llegar con el teclado a las ultimas opciones tambien se pide mas
  useEffect(() => {
    if (onScrollEnd && focusedIndex >= filteredOptions.length - 3) {
      onScrollEnd();
    }
  }, [focusedIndex, filteredOptions.length, onScrollEnd]);

  const handleScroll = () => {
    const container = listRef.current;
    if (!container || !onScrollEnd) return;
    if (container.scrollTop + container.clientHeight >= container.scrollHeight - 40) {
      onScrollEnd();
    }
  };

  const handleSave = useCallback(
    (itemToSave?: T) => {
      const item = itemToSave ?? filteredOptions[focusedIndex];
      if (item !== undefined) {
        onSave(item);
        if (closeOnSave) onClose();
      }
    },
    [filteredOptions, focusedIndex, onSave, onClose, closeOnSave],
  );

  const handleKeyDown = (e: KeyboardEvent) => {
    if (e.key === saveKey) {
      e.preventDefault();
      handleSave();
      return;
    }

    if (e.key === closeKey) {
      e.preventDefault();
      onClose();
      return;
    }

    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        // Desde un botón de la opción (renderOption): al pasar a otra, el foco no se queda en la anterior
        searchRef.current?.focus();
        setFocusedIndex((prev) =>
          prev < filteredOptions.length - 1 ? prev + 1 : 0,
        );
        break;

      case "ArrowUp":
        e.preventDefault();
        searchRef.current?.focus();
        setFocusedIndex((prev) =>
          prev > 0 ? prev - 1 : filteredOptions.length - 1,
        );
        break;

      case "Enter":
        e.preventDefault();
        handleSave();
        break;
    }
  };

  return (
    <ModalShell title={title} onClose={onClose} onClear={onClear}>
      <div className="space-y-3" onKeyDown={handleKeyDown}>
        {searchable && (
          <input
            ref={searchRef}
            autoFocus
            type="text"
            value={searchQuery}
            placeholder={t("system:messages.search")}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full rounded-lg border border-nutrition-green/30 px-3 py-2 text-sm text-dark-green outline-none focus:border-dark-green"
          />
        )}

        <div
          ref={listRef}
          tabIndex={searchable ? -1 : 0}
          autoFocus={!searchable}
          role="listbox"
          aria-label={title}
          onScroll={handleScroll}
          className="relative max-h-60 overflow-y-auto rounded-lg outline-none"
        >
          {filteredOptions.length === 0 ? (
            <div className="p-3 text-center text-xs text-gray-500">
              {(options.length === 0 && emptyText) || t("system:messages.noResults")}
            </div>
          ) : (
            filteredOptions.map((option, index) => {
              const isSelected =
                selectedValue !== undefined &&
                getOptionId(selectedValue) === getOptionId(option);
              const isFocused = index === focusedIndex;

              return (
                <div
                  key={getOptionId(option)}
                  role="option"
                  aria-selected={isSelected}
                  onClick={() => {
                    setSelectedValue(option);
                    handleSave(option);
                  }}
                  onMouseMove={() => {
                    if (focusedIndex !== index) {
                      setFocusedIndex(index);
                    }
                  }}
                  className={`cursor-pointer rounded-md px-3 py-2 text-sm transition-colors ${
                    isFocused ? "bg-nutrition-green/20" : ""
                  } ${
                    isSelected
                      ? "font-semibold text-dark-green"
                      : "text-gray-700"
                  }`}
                >
                  {renderOption
                    ? renderOption(option, { isSelected, isFocused })
                    : getOptionLabel(option)}
                </div>
              );
            })
          )}
        </div>
        {listFooter}

        {showActions && (
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className={cancelButtonStyle}
            >
              {t("system:messages.cancel")}
            </button>
            <button
              type="button"
              onClick={() => handleSave()}
              disabled={filteredOptions.length === 0}
              className={confirmButtonStyle}
            >
              {t("system:messages.save")}
            </button>
          </div>
        )}
      </div>
    </ModalShell>
  );
}

export default SelectEditor;
