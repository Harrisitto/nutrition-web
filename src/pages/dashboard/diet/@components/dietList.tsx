import { useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { Check, Copy, Pencil, Plus, Trash2, X } from "lucide-react";
import { SectionLoading } from "@src/components/global/Animations";
import {
  cardStyle,
  deleteButtonStyle,
  iconButtonStyle,
  primaryIconButtonStyle,
} from "@src/components/styles";
import useForm from "@src/hooks/form";
import useField from "@src/hooks/form/useField";
import { defineField } from "@src/hooks/form/types";
import {
  type Diet,
  useDeleteDiet,
  useFetchDiets,
  useInsertDiet,
  useMutateDiet,
} from "@src/services/tanstack/data/diets";
import { inputStyle, sectionTitleStyle } from "./styles";

type Props = {
  selectedId: number | null;
  onSelect: (dietId: number | null) => void;
};

const nameField = (name: string) => defineField({ id: "name", type: "text", currentValue: name, inputProps: {} });

const newDietConfig = [nameField("")];

// Columna izquierda: crear, elegir, renombrar, duplicar y borrar dietas (plantillas)
export const DietList = ({ selectedId, onSelect }: Props) => {
  const { t } = useTranslation();
  const { data: diets, isLoading } = useFetchDiets();
  const insertDiet = useInsertDiet();
  const { form } = useForm({ config: newDietConfig });
  const newName = useField(form, "name");
  const [renamingId, setRenamingId] = useState<number | null>(null);

  const onCreate = (event: FormEvent) => {
    event.preventDefault();
    const name = newName.value.trim();
    if (!name) return;
    insertDiet.mutate({ name }, {
      onSuccess: (diet) => {
        form.reset();
        onSelect(diet.id);
      },
    });
  };

  // La copia queda elegida y con el nombre abierto, para cambiarlo
  const onDuplicate = (diet: Diet) => {
    const name = t("system:messages.copyName", { name: diet.name || t("data:diets.list.untitled") });
    insertDiet.mutate({ name, fromDietId: diet.id }, {
      onSuccess: (copy) => {
        onSelect(copy.id);
        setRenamingId(copy.id);
      },
    });
  };

  return (
    <aside className={`${cardStyle} flex flex-col gap-3 p-3`}>
      <h2 className={sectionTitleStyle}>{t("data:diets.list.title")}</h2>

      <form onSubmit={onCreate} className="flex gap-2">
        <input
          value={newName.value}
          onChange={(e) => newName.onChange(e.target.value)}
          placeholder={t("data:diets.list.newPlaceholder")}
          className={inputStyle}
        />
        <button
          type="submit"
          disabled={!newName.value.trim() || insertDiet.isPending}
          title={t("data:diets.list.create")} aria-label={t("data:diets.list.create")}
          className={primaryIconButtonStyle}
        >
          <Plus size={16} />
        </button>
      </form>

      {isLoading ? (
        <SectionLoading />
      ) : !diets?.length ? (
        <p className="text-sm text-text-muted">{t("data:diets.list.empty")}</p>
      ) : (
        <ul className="flex flex-col gap-1">
          {diets.map((diet) =>
            diet.id === renamingId ? (
              <RenameDiet key={diet.id} diet={diet} onClose={() => setRenamingId(null)} />
            ) : (
              <DietItem
                key={diet.id}
                diet={diet}
                selected={diet.id === selectedId}
                onSelect={() => onSelect(diet.id)}
                onRename={() => setRenamingId(diet.id)}
                onDuplicate={() => onDuplicate(diet)}
                isDuplicating={insertDiet.isPending}
              />
            ),
          )}
        </ul>
      )}
    </aside>
  );
};

// Nombre de una dieta en edición. Se monta al empezar a editar, con el nombre de ese momento
const RenameDiet = ({ diet, onClose }: { diet: Diet; onClose: () => void }) => {
  const { t } = useTranslation();
  const renameDiet = useMutateDiet();
  const [config] = useState(() => [nameField(diet.name)]);
  const { form } = useForm({ config });
  const name = useField(form, "name");

  const onRename = (event: FormEvent) => {
    event.preventDefault();
    const trimmed = name.value.trim();
    if (!trimmed || trimmed === diet.name) {
      onClose();
      return;
    }
    renameDiet.mutate({ dietId: diet.id, name: trimmed }, { onSuccess: onClose });
  };

  return (
    <li>
      <form onSubmit={onRename} className="flex items-center gap-1">
        <input
          autoFocus
          value={name.value}
          onChange={(e) => name.onChange(e.target.value)}
          onKeyDown={(e) => e.key === "Escape" && onClose()}
          className={inputStyle}
        />
        <button type="submit" disabled={renameDiet.isPending} className={iconButtonStyle} title={t("data:diets.list.save")} aria-label={t("data:diets.list.save")}>
          <Check size={16} />
        </button>
        <button type="button" onClick={onClose} className={iconButtonStyle} title={t("data:diets.list.cancel")} aria-label={t("data:diets.list.cancel")}>
          <X size={16} />
        </button>
      </form>
    </li>
  );
};

const DietItem = ({
  diet,
  selected,
  onSelect,
  onRename,
  onDuplicate,
  isDuplicating,
}: {
  diet: Diet;
  selected: boolean;
  onSelect: () => void;
  onRename: () => void;
  onDuplicate: () => void;
  isDuplicating: boolean;
}) => {
  const { t } = useTranslation();
  const deleteDiet = useDeleteDiet();

  const onDelete = () => {
    if (!window.confirm(t("data:diets.list.confirmDelete", { name: diet.name }))) return;
    deleteDiet.mutate(diet.id);
  };

  return (
    <li
      className={`group relative flex items-center gap-1 rounded-lg transition ${
        selected ? "bg-nutrition-green/15 ring-1 ring-nutrition-green/40" : "hover:bg-white-green/60"
      }`}
    >
      <button
        type="button"
        onClick={onSelect}
        title={diet.name}
        className={`min-w-0 flex-1 truncate px-3 py-2 text-left text-sm ${
          selected ? "font-semibold text-dark-green" : "text-text-body"
        }`}
      >
        {diet.name || t("data:diets.list.untitled")}
      </button>
      {/* Ocultos no ocupan sitio: si no, un nombre largo y el de su copia se cortan igual. Con sr-only y no con
          hidden, para que se llegue a ellos con el tabulador */}
      <div className="sr-only flex items-center gap-1 focus-within:not-sr-only group-hover:not-sr-only">
        <button
          type="button"
          onClick={onRename}
          title={t("data:diets.list.rename")} aria-label={t("data:diets.list.rename")}
          className={iconButtonStyle}
        >
          <Pencil size={14} />
        </button>
        <button
          type="button"
          onClick={onDuplicate}
          disabled={isDuplicating}
          title={t("data:diets.list.duplicate")} aria-label={t("data:diets.list.duplicate")}
          className={iconButtonStyle}
        >
          <Copy size={14} />
        </button>
        <button
          type="button"
          onClick={onDelete}
          disabled={deleteDiet.isPending}
          title={t("data:diets.list.delete")} aria-label={t("data:diets.list.delete")}
          className={deleteButtonStyle}
        >
          <Trash2 size={14} />
        </button>
      </div>
    </li>
  );
};
