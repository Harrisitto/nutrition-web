import { useState, type SyntheticEvent } from "react";
import { useTranslation } from "react-i18next";
import { Loader, Pencil, Plus } from "lucide-react";
import ModalShell from "@src/components/global/ModalShell";
import { iconButtonStyle, primaryButtonStyle } from "@src/components/styles";
import { normalizeSearch } from "@src/components/shared/recipes/helpers";
import type { CatalogKind, EditorCatalogItem } from "@src/services/tanstack/data/editorCatalogs";
import { fieldStyle, secondaryButtonStyle } from "../styles";
import { CatalogEditor } from "./catalogEditor";
import { draftKey, toDraft } from "./draft";
import { SourceLink } from "./source";
import { contentStatusStyle } from "./status";

// El portal deja pasar los eventos de React al formulario que hay detrás
const stop = (e: SyntheticEvent) => e.stopPropagation();

/*
 * Ventana de unidades, de estados de pesaje, de métodos de cocinado o de fuentes: buscar y asignar en el formulario
 * que la abre, y crear, editar, publicar y retirar
 */
export const CatalogDialog = ({
  kind,
  items,
  loadError,
  assignedIds,
  fullMessage,
  onAssign,
  onClose,
}: {
  kind: CatalogKind;
  // Todos, en cualquier estado; undefined mientras cargan
  items: EditorCatalogItem[] | undefined;
  loadError: boolean;
  // Los que ya tiene el formulario
  assignedIds: number[];
  // Si el formulario no admite más, por qué
  fullMessage?: string;
  onAssign: (id: number) => void;
  onClose: () => void;
}) => {
  const { t } = useTranslation();
  const full = !!fullMessage;
  const [searchStr, setSearchStr] = useState("");
  // null: la lista
  const [view, setView] = useState<number | "new" | null>(null);
  // Lo que se está editando
  const [draft, setDraft] = useState(() => toDraft(null));
  const text = `data:databaseEditors.catalog.${kind}`;

  const current = typeof view === "number" ? (items?.find((item) => item.id === view) ?? null) : null;
  const dirty = view !== null && draftKey(draft) !== draftKey(toDraft(current));
  const canLeave = () => !dirty || window.confirm(t("data:databaseEditors.editor.unsavedChanges"));

  const open = (item: EditorCatalogItem | null) => {
    setDraft(toDraft(item));
    setView(item?.id ?? "new");
  };

  const search = normalizeSearch(searchStr.trim());
  const filtered = (items ?? [])
    .filter((item) => {
      const values = "url" in item ? [item.name, item.url] : [item.name, item.fullName.es, item.symbol];
      return !search || values.some((value) => value && normalizeSearch(value).includes(search));
    })
    .sort(
      (a, b) => Number(a.status !== "published") - Number(b.status !== "published") || a.name.localeCompare(b.name),
    );
  const assignable = (item: EditorCatalogItem) => item.status === "published" && !assignedIds.includes(item.id) && !full;

  return (
    <div className="contents" onKeyDown={stop} onSubmit={stop} onClick={stop}>
      <ModalShell title={t(`${text}.title`)} onClose={() => canLeave() && onClose()} closeOnBackdrop={false}>
        <div className="space-y-3">
          <p className="text-xs text-text-muted">{t(`${text}.formNote`)}</p>
          {view !== null ? (
            <CatalogEditor
              kind={kind}
              id={view === "new" ? null : view}
              item={current}
              items={items ?? []}
              draft={draft}
              onDraft={setDraft}
              dirty={dirty}
              assigned={current !== null && assignedIds.includes(current.id)}
              fullMessage={fullMessage}
              onCreated={setView}
              onAssign={onAssign}
              goBack={() => canLeave() && setView(null)}
            />
          ) : (
            <>
              <div className="flex flex-col gap-2 sm:flex-row">
                <input
                  type="text"
                  autoFocus
                  value={searchStr}
                  onChange={(e) => setSearchStr(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key !== "Enter" || e.nativeEvent.isComposing) return;
                    e.preventDefault();
                    // Sin texto no se asigna uno al azar
                    const first = search ? filtered.find(assignable) : undefined;
                    if (first) onAssign(first.id);
                  }}
                  aria-label={t(`${text}.search`)}
                  placeholder={t(`${text}.search`)}
                  className={`${fieldStyle} min-w-0 flex-1`}
                />
                <button type="button" onClick={() => open(null)} className={primaryButtonStyle}>
                  <Plus size={16} />
                  {t(`${text}.new`)}
                </button>
              </div>
              {fullMessage && <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">{fullMessage}</p>}
              {!items ? (
                loadError ? (
                  <p className="p-4 text-center text-sm text-red-700" role="alert">
                    {t("data:databaseEditors.catalog.loadError")}
                  </p>
                ) : (
                  <div className="flex items-center justify-center p-4 text-nutrition-green">
                    <Loader className="animate-spin" />
                  </div>
                )
              ) : !filtered.length ? (
                <p className="p-4 text-center text-sm text-text-muted">{t(`${text}.empty`)}</p>
              ) : (
                <ul className="divide-y divide-nutrition-green/10">
                  {filtered.map((item) => (
                    <li key={item.id} className="flex items-center gap-2 py-2">
                      <span className="min-w-0 flex-1 break-words text-sm font-medium text-text-title">
                        {item.name}
                        {"symbol" in item && item.symbol && (
                          <span className="font-normal text-text-muted"> ({item.symbol})</span>
                        )}
                        {"url" in item && item.url && (
                          <span className="block font-normal">
                            <SourceLink url={item.url} />
                          </span>
                        )}
                      </span>
                      <span className={contentStatusStyle[item.status]}>{t(`${text}.status.${item.status}`)}</span>
                      {assignedIds.includes(item.id) ? (
                        <span className="text-xs font-semibold text-nutrition-green">{t(`${text}.assigned`)}</span>
                      ) : (
                        item.status === "published" && (
                          <button
                            type="button"
                            onClick={() => onAssign(item.id)}
                            disabled={full}
                            aria-label={t("data:databaseEditors.catalog.assignName", { name: item.name })}
                            className={secondaryButtonStyle}
                          >
                            {t("data:databaseEditors.catalog.assign")}
                          </button>
                        )
                      )}
                      <button
                        type="button"
                        onClick={() => open(item)}
                        aria-label={t("data:databaseEditors.catalog.open", { name: item.name })}
                        title={t("data:databaseEditors.catalog.open", { name: item.name })}
                        className={iconButtonStyle}
                      >
                        <Pencil size={16} />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </>
          )}
        </div>
      </ModalShell>
    </div>
  );
};
