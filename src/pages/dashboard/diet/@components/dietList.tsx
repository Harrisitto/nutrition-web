import { useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { Check, Pencil, Plus, Trash2, X } from "lucide-react";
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

// Columna izquierda: crear, elegir, renombrar y borrar dietas (plantillas)
export const DietList = ({ selectedId, onSelect }: Props) => {
  const { t } = useTranslation();
  const { data: diets, isLoading } = useFetchDiets();
  const insertDiet = useInsertDiet();
  const { form } = useForm({ config: newDietConfig });
  const newName = useField(form, "name");

  const onCreate = (event: FormEvent) => {
    event.preventDefault();
    const name = newName.value.trim();
    if (!name) return;
    insertDiet.mutate(name, {
      onSuccess: (diet) => {
        form.reset();
        onSelect(diet.id);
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
          {diets.map((diet) => (
            <DietItem
              key={diet.id}
              diet={diet}
              selected={diet.id === selectedId}
              onSelect={() => onSelect(diet.id)}
            />
          ))}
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
}: {
  diet: Diet;
  selected: boolean;
  onSelect: () => void;
}) => {
  const { t } = useTranslation();
  const deleteDiet = useDeleteDiet();
  const [editing, setEditing] = useState(false);

  const onDelete = () => {
    if (!window.confirm(t("data:diets.list.confirmDelete", { name: diet.name }))) return;
    deleteDiet.mutate(diet.id);
  };

  if (editing) return <RenameDiet diet={diet} onClose={() => setEditing(false)} />;

  return (
    <li
      className={`group flex items-center gap-1 rounded-lg transition ${
        selected ? "bg-nutrition-green/15 ring-1 ring-nutrition-green/40" : "hover:bg-white-green/60"
      }`}
    >
      <button
        type="button"
        onClick={onSelect}
        className={`min-w-0 flex-1 truncate px-3 py-2 text-left text-sm ${
          selected ? "font-semibold text-dark-green" : "text-text-body"
        }`}
      >
        {diet.name || t("data:diets.list.untitled")}
      </button>
      <button
        type="button"
        onClick={() => setEditing(true)}
        title={t("data:diets.list.rename")} aria-label={t("data:diets.list.rename")}
        className={`${iconButtonStyle} opacity-0 group-hover:opacity-100 focus:opacity-100`}
      >
        <Pencil size={14} />
      </button>
      <button
        type="button"
        onClick={onDelete}
        disabled={deleteDiet.isPending}
        title={t("data:diets.list.delete")} aria-label={t("data:diets.list.delete")}
        className={`${deleteButtonStyle} opacity-0 group-hover:opacity-100 focus:opacity-100`}
      >
        <Trash2 size={14} />
      </button>
    </li>
  );
};
