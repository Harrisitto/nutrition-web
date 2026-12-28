import { useRef, useState } from "react";
import { Trash2 } from "lucide-react";
import { cardStyle, deleteButtonStyle, primaryButtonStyle } from "@src/components/styles";
import { createAmountField, fieldIds, useDynamicForm } from "./form";

// Prueba de useForm con campos que se añaden y se quitan (addField, removeField y reset)
export const DynamicForm = () => {
  const { form, derivedState, Fields } = useDynamicForm();
  const nextIndex = useRef(2); // la cantidad 1 viene en la config
  const [isValid, setIsValid] = useState<boolean | null>(null);

  const addAmount = () => {
    const field = createAmountField(nextIndex.current++);
    form.addField({
      ...field,
      sharedRowElement: (
        <button
          type="button"
          aria-label={`Quitar ${field.inputProps.label}`}
          onClick={() => form.removeField(field.id)}
          className={deleteButtonStyle}
        >
          <Trash2 size={18} />
        </button>
      ),
    });
  };

  const reset = () => {
    form.reset();
    setIsValid(null);
  };

  const actions = [
    { label: "Añadir cantidad", onClick: addAmount },
    { label: "Quitar cantidad 1", onClick: () => form.removeField(fieldIds.amount.generateId(1)) },
    // Sin la nota, su controller no debe ejecutarse ni fallar al cambiar «Mostrar nota»
    { label: "Quitar nota", onClick: () => form.removeField(fieldIds.note) },
    { label: "Validar", onClick: () => setIsValid(form.validateForm()) },
    { label: "Reset", onClick: reset },
  ];

  return (
    <section className={`${cardStyle} space-y-4 p-4`}>
      <h2 className="text-lg font-semibold text-text-title">useForm dinámico</h2>
      <div className="flex flex-wrap gap-2">
        {actions.map(({ label, onClick }) => (
          <button key={label} type="button" onClick={onClick} className={primaryButtonStyle}>
            {label}
          </button>
        ))}
      </div>
      <div className="grid gap-6 md:grid-cols-2">
        <div>{Fields}</div>
        <div className="space-y-2 text-sm text-text-body">
          <p>Total: {derivedState?.total ?? 0}</p>
          <p>Última validación: {isValid === null ? "-" : isValid ? "válido" : "con errores"}</p>
          <pre className="overflow-x-auto rounded-lg bg-white-green/60 p-3">
            {JSON.stringify(derivedState?.values, null, 2)}
          </pre>
        </div>
      </div>
    </section>
  );
};
