import { useRef } from "react";
import { Barcode, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { FoodProduct } from "@src/services/tanstack/data/foodProducts";

interface ProductFieldProps {
  product: FoodProduct | null;
  /** Nombre del alimento de la fila */
  name: string;
  /** El selector de productos está abierto para esta fila; undefined: el botón lo abre en otra ventana */
  isActive?: boolean;
  onOpen: () => void;
  onRemove: () => void;
  /** Fuera del tabulador, como el resto de botones de su fila */
  skipTab?: boolean;
}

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
 * Producto concreto de una fila: el botón que abre el selector (productPanel) va entre los de la fila y el puesto cae
 * en una línea propia debajo (la fila es una rejilla o un flex que envuelve)
 */
const ProductField = ({ product, name, isActive, onOpen, onRemove, skipTab = false }: ProductFieldProps) => {
  const { t } = useTranslation();
  const toggleRef = useRef<HTMLButtonElement>(null);
  const tabIndex = skipTab ? -1 : undefined;
  const title = t("data:dashboardTable.ingredients.product.button", { name });

  // Lo pulsado desaparece y las teclas se saldrían de la ficha: el foco vuelve al botón. Fuera del tabulador no hace
  // falta, porque pulsarlo no lo mueve de la cantidad en la que estaba
  const remove = () => {
    onRemove();
    if (!skipTab) toggleRef.current?.focus();
  };

  return (
    <>
      <button
        ref={toggleRef}
        type="button"
        tabIndex={tabIndex}
        onClick={onOpen}
        aria-expanded={isActive}
        title={title}
        aria-label={title}
        className={`shrink-0 rounded-md p-1 transition-colors hover:bg-nutrition-green/10 ${
          isActive ? "bg-nutrition-green/20 " : ""
        }${product ? "text-nutrition-green" : "text-text-muted"}`}
      >
        <Barcode className="size-3.5" aria-hidden />
      </button>
      {product && (
        <div className="order-last col-span-full min-w-0 basis-full pt-1 text-xs">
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
              onMouseDown={skipTab ? (e) => e.preventDefault() : undefined}
              onClick={remove}
              title={t("data:dashboardTable.ingredients.product.remove")}
              aria-label={`${t("data:dashboardTable.ingredients.product.remove")}: ${name}`}
              className="shrink-0 rounded-md p-0.5 text-text-muted transition-colors hover:bg-nutrition-red/10 hover:text-nutrition-red"
            >
              <X className="size-3.5" aria-hidden />
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export default ProductField;
