import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { ImageOff } from "lucide-react";
import { useTranslation } from "react-i18next";
import logo from "@src/assets/openFoodFactsLogo.svg";
import {
  isProductSearch,
  useSearchFoodProducts,
  type FoodProduct,
} from "@src/services/tanstack/data/foodProducts";
import MealMacrosLine from "@src/pages/dashboard/planing/@components/shared/macrosLine";
import { sectionTitle } from "@src/pages/dashboard/planing/@components/shared/styles";

const ProductCard = ({ product, onPick }: { product: FoodProduct; onPick: () => void }) => {
  const { t } = useTranslation();
  const [hasFailed, setHasFailed] = useState(false);

  return (
    <li className="min-w-0">
      <button
        type="button"
        onClick={onPick}
        className="flex size-full flex-col gap-1 rounded-lg border border-nutrition-green/30 p-1.5 text-left transition-colors hover:border-dark-green hover:bg-nutrition-green/10"
      >
        {product.image && !hasFailed ? (
          <div className="relative aspect-square w-full overflow-hidden rounded-md bg-white">
            <img
              src={product.image}
              alt=""
              loading="lazy"
              onError={() => setHasFailed(true)}
              className="size-full object-contain"
            />
            {/* La licencia de las fotos pide citar la fuente */}
            <span className="absolute bottom-0.5 right-0.5 flex max-w-[calc(100%-4px)] items-center gap-0.5 rounded bg-white-green/70 px-1 text-[8px] text-text-muted">
              <img src={logo} alt="" className="size-2.5 shrink-0" />
              <span className="min-w-0 leading-tight">Open Food Facts · CC BY-SA</span>
            </span>
          </div>
        ) : (
          <div className="flex aspect-square w-full items-center justify-center rounded-md bg-fade-green/10">
            <ImageOff className="size-6 text-text-muted" aria-hidden />
          </div>
        )}
        <span title={product.label} className="line-clamp-2 break-words text-xs font-semibold text-dark-green">
          {product.label}
        </span>
        <span className="mt-auto flex flex-wrap items-center gap-1.5">
          <MealMacrosLine macros={product} />
          <span className="text-[11px] text-text-muted">{t("data:dashboardTable.ingredients.product.per100g")}</span>
        </span>
      </button>
    </li>
  );
};

interface ProductPanelProps {
  /** Nombre del alimento de la fila */
  name: string;
  onPick: (product: FoodProduct) => void;
  onClose: () => void;
}

/** Selector del producto de Open Food Facts de una fila, por nombre, marca o código de barras */
const ProductPanel = ({ name, onPick, onClose }: ProductPanelProps) => {
  const { t } = useTranslation();
  const inputRef = useRef<HTMLInputElement>(null);
  // Se abre ya buscando el alimento, sin las aclaraciones entre paréntesis, que no están en los productos
  const [input, setInput] = useState(() => name.replace(/\([^)]*\)/g, "").replace(/\s+/g, " ").trim());
  const [search, setSearch] = useState(input);
  const { data, isError, isFetching, isPlaceholderData, refetch } = useSearchFoodProducts(search);

  // Sin debounce cada tecla sería una llamada a la RPC
  useEffect(() => {
    const id = setTimeout(() => setSearch(input.trim()), 300);
    return () => clearTimeout(id);
  }, [input]);

  // Seleccionado: escribiendo se sustituye
  useEffect(() => inputRef.current?.select(), []);

  const handleKeyDown = (e: KeyboardEvent) => {
    if (e.key !== "Escape") return;
    // Solo se cierra el selector, no la ventana
    e.preventDefault();
    e.stopPropagation();
    onClose();
  };

  const handleEnter = (e: KeyboardEvent) => {
    if (e.key !== "Enter") return;
    e.preventDefault();
    e.stopPropagation();
    // Un lector de códigos pulsa Enter antes de que pase la espera: se busca ya
    if (input.trim() !== search) setSearch(input.trim());
    // El mismo texto tras un fallo: se vuelve a pedir
    else if (isError) {
      if (!isFetching) refetch();
    } else if (data?.length === 1 && !isPlaceholderData) onPick(data[0]);
  };

  const renderMessage = (message: string, role: "status" | "alert" = "status") => (
    <p role={role} className="min-h-0 flex-1 break-words p-2 text-center text-xs text-text-muted">
      {message}
    </p>
  );

  const renderResults = () => {
    if (!isProductSearch(search)) return renderMessage(t("data:dashboardTable.ingredients.product.tooShort"));
    if (isError && !isFetching) return renderMessage(t("system:messages.error"), "alert");
    // Una lista vacía anterior no dice nada de lo que se está buscando
    if (!data || (isPlaceholderData && data.length === 0)) return renderMessage(t("system:messages.loading"));
    if (data.length === 0) {
      return renderMessage(t("data:dashboardTable.ingredients.product.noResults", { search }));
    }
    return (
      <ul
        className={`grid min-h-0 flex-1 grid-cols-2 content-start gap-2 overflow-y-auto pr-1 [scrollbar-width:thin] lg:grid-cols-3 ${
          isPlaceholderData ? "opacity-50" : ""
        }`}
      >
        {data.map((product) => (
          <ProductCard key={product.barcode} product={product} onPick={() => onPick(product)} />
        ))}
      </ul>
    );
  };

  return (
    <section className="flex min-h-0 flex-col gap-2" onKeyDown={handleKeyDown}>
      <div className="flex items-center justify-between gap-2">
        <h4 className={`min-w-0 truncate ${sectionTitle}`}>
          {t("data:dashboardTable.ingredients.product.title", { name })}
        </h4>
        <button
          type="button"
          onClick={onClose}
          className="shrink-0 rounded-md px-2 py-1 text-xs font-semibold text-nutrition-green hover:bg-nutrition-green/10"
        >
          {t("data:dashboardTable.ingredients.product.back")}
        </button>
      </div>
      <input
        ref={inputRef}
        autoFocus
        type="text"
        autoComplete="off"
        value={input}
        placeholder={t("data:dashboardTable.ingredients.product.query")}
        aria-label={t("data:dashboardTable.ingredients.product.query")}
        onChange={(e) => setInput(e.target.value)}
        onKeyDown={handleEnter}
        className="w-full rounded-lg border border-nutrition-green/30 px-3 py-2 text-sm text-dark-green outline-none focus:border-dark-green"
      />
      {renderResults()}
      <a
        href="https://world.openfoodfacts.org"
        target="_blank"
        rel="noopener noreferrer"
        className="self-start text-[11px] text-nutrition-green underline"
      >
        Open Food Facts
      </a>
    </section>
  );
};

export default ProductPanel;
