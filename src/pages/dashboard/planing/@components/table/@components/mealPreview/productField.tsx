import { useRef, useState, type KeyboardEvent } from "react";
import { Barcode, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { isBarcode, useFetchFoodProduct, type FoodProduct } from "@src/services/tanstack/data/foodProducts";
import MealMacrosLine from "@src/pages/dashboard/planing/@components/shared/macrosLine";

interface ProductFieldProps {
  product: FoodProduct | null;
  /** Nombre del alimento de la fila */
  name: string;
  onChange: (product: FoodProduct | null) => void;
  /** Fuera del tabulador, como el resto de botones de su fila */
  skipTab?: boolean;
}

const smallButtonStyle =
  "shrink-0 rounded-md border border-nutrition-green/30 px-2 py-1 font-semibold text-dark-green transition-colors hover:bg-nutrition-green/10";

const OpenFoodFactsLink = ({ barcode, tabIndex }: { barcode: string; tabIndex?: number }) => (
  <a
    href={`https://world.openfoodfacts.org/product/${barcode}`}
    target="_blank"
    rel="noopener noreferrer"
    tabIndex={tabIndex}
    className="shrink-0 text-[11px] text-nutrition-green underline"
  >
    Open Food Facts
  </a>
);

/**
 * Producto concreto de una fila, por código de barras: el botón va entre los de la fila y lo demás cae en una línea
 * propia debajo (la fila es una rejilla o un flex que envuelve). Solo cambia los macros. No es un <form>: puede ir
 * dentro de uno
 */
const ProductField = ({ product, name, onChange, skipTab = false }: ProductFieldProps) => {
  const { t } = useTranslation();
  const toggleRef = useRef<HTMLButtonElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [text, setText] = useState("");
  // Código buscado; null: aún ninguno
  const [searched, setSearched] = useState<string | null>(null);
  const { data, isError, isFetching, refetch } = useFetchFoodProduct(searched ?? "");

  // Lo que se enseña es del código buscado: al cambiar lo escrito desaparece
  const isSearched = text === searched;
  const found = isSearched ? data : undefined;
  const tabIndex = skipTab ? -1 : undefined;
  const title = t("data:dashboardTable.ingredients.product.button", { name });

  const reset = () => {
    setIsOpen(false);
    setText("");
    setSearched(null);
  };

  // El foco vuelve al botón: lo pulsado desaparece y las teclas se saldrían de la ficha
  const close = () => {
    reset();
    toggleRef.current?.focus();
  };

  // Siempre desde un clic o Enter, nunca al llegar la respuesta: onChange va sobre el borrador de este render
  const apply = (next: FoodProduct | null) => {
    onChange(next);
    close();
  };

  const search = () => {
    // El mismo código tras un fallo: se vuelve a pedir
    if (isSearched && isError) refetch();
    else setSearched(text);
  };

  const handleKeyDown = (e: KeyboardEvent) => {
    if (e.key !== "Enter" && e.key !== "Escape") return;
    // Ni la ficha ni la tabla la procesan
    e.preventDefault();
    e.stopPropagation();
    if (e.key === "Escape") close();
    else if (found) apply(found);
    else search();
  };

  const renderResult = () => {
    if (!isSearched) return null;
    if (!isBarcode(text)) {
      return (
        <p role="alert" className="text-red-700">
          {t("data:dashboardTable.ingredients.product.invalid")}
        </p>
      );
    }
    if (found === undefined) {
      return isError && !isFetching ? (
        <p role="alert" className="text-red-700">
          {t("system:messages.error")}
        </p>
      ) : (
        <p role="status" className="text-text-muted">
          {t("system:messages.loading")}
        </p>
      );
    }
    if (found === null) {
      return (
        <p role="status" className="text-text-muted">
          {t("data:dashboardTable.ingredients.product.notFound", { barcode: text })}
        </p>
      );
    }
    return (
      <div role="status" className="space-y-1.5">
        <p className="break-words font-semibold text-dark-green">{found.label}</p>
        <div className="flex flex-wrap items-center gap-1.5">
          <MealMacrosLine macros={found} />
          <span className="text-text-muted">/100 g</span>
        </div>
        <div className="flex items-center justify-between gap-2">
          <OpenFoodFactsLink barcode={found.barcode} />
          <button type="button" onClick={() => apply(found)} className={smallButtonStyle}>
            {t("data:dashboardTable.ingredients.product.use")}
          </button>
        </div>
      </div>
    );
  };

  return (
    <>
      <button
        ref={toggleRef}
        type="button"
        tabIndex={tabIndex}
        onClick={() => (isOpen ? reset() : setIsOpen(true))}
        aria-expanded={isOpen}
        title={title}
        aria-label={title}
        className={`shrink-0 rounded-md p-1 transition-colors hover:bg-nutrition-green/10 ${
          product ? "text-nutrition-green" : "text-text-muted"
        }`}
      >
        <Barcode className="size-3.5" aria-hidden />
      </button>
      {(product || isOpen) && (
        <div className="order-last col-span-full min-w-0 basis-full pt-1 text-xs">
          {isOpen ? (
            <div className="space-y-1.5">
              <div className="flex gap-1.5">
                <input
                  autoFocus
                  type="text"
                  inputMode="numeric"
                  autoComplete="off"
                  value={text}
                  placeholder={t("data:dashboardTable.ingredients.product.barcode")}
                  aria-label={t("data:dashboardTable.ingredients.product.barcode")}
                  onChange={(e) => setText(e.target.value.replace(/\s/g, ""))}
                  onKeyDown={handleKeyDown}
                  className="min-w-0 flex-1 rounded-md border border-nutrition-green/30 px-2 py-1 text-dark-green outline-none focus:border-dark-green"
                />
                <button type="button" onClick={search} className={smallButtonStyle}>
                  {t("data:dashboardTable.ingredients.product.search")}
                </button>
              </div>
              {renderResult()}
            </div>
          ) : (
            product && (
              <div className="flex items-center gap-2">
                <span title={product.label} className="min-w-0 flex-1 truncate text-dark-green">
                  {product.label}
                </span>
                <span className="shrink-0 text-[11px] text-text-muted">
                  {Math.round(product.kcal)} {t("data:macronutrients.kcal")}/100 g
                </span>
                <OpenFoodFactsLink barcode={product.barcode} tabIndex={tabIndex} />
                <button
                  type="button"
                  tabIndex={tabIndex}
                  onClick={() => apply(null)}
                  title={t("data:dashboardTable.ingredients.product.remove")}
                  aria-label={`${t("data:dashboardTable.ingredients.product.remove")}: ${name}`}
                  className="shrink-0 rounded-md p-0.5 text-text-muted transition-colors hover:bg-nutrition-red/10 hover:text-nutrition-red"
                >
                  <X className="size-3.5" aria-hidden />
                </button>
              </div>
            )
          )}
        </div>
      )}
    </>
  );
};

export default ProductField;
