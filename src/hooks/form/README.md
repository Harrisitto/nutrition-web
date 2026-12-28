# Formularios (`useForm`)

La config es una lista de campos. `useForm` crea un `Form` (una clase fuera de React, `class.ts`) y devuelve:

- `form`: la instancia. `getState()`, `validateForm()`, `requestUpdate()`, `updateField()`, `reset()`, `group()`...
- `Fields`: los campos ya pintados, en el orden de la config.
- `derivedState`: lo que devuelve `calculateDerivedState` (opcional) con los valores actuales.
- `formErrors`: errores de `customValidation` que no son de un campo. Los pinta la página, con `t()`.

`config` y `groups` tienen que ser estables (fuera del componente o con `useMemo`): si cambian, el formulario se
reinicia. `calculateDerivedState` también, para no recalcular en cada render. `customValidation` no hace falta.

La config, con sus ids, va en el mismo archivo que el formulario (o en un `form.ts` al lado si la comparten varios). Si los
valores iniciales salen de datos ya cargados, `const [config] = useState(() => [...])` la fija al montar: así un refetch no
borra lo escrito.

## Tipos

Cada campo se define con `defineField`, que comprueba el valor y los `inputProps` de su tipo y conserva el id. Así
`getState()` sale tipado, sin `as`. Con ids generados, usa plantillas `as const` (`` `amount-${i}` as const ``).

Los tipos de campo están en `input/registry.ts`. Para uno nuevo: un componente con `FormInputProps<Valor, Props>`, que
puede vivir junto a lo que usa (`components/shared/recipeTypes/formInput.tsx`), y una línea en el registro.

Las `inputProps` llegan al input (`placeholder`, `rows`, `min`, `max`...). El `label` de `text`, `textarea`, `file` y
`checkbox` es una clave de `t()`; el de los demás va ya traducido.

## Inputs fuera de `Fields`: `useField`

`useField(form, "id")` devuelve `value`, `onChange`, `errorMsg`... para pintar el campo donde quieras. Al montarse, el
campo sale de `Fields` y ya no vuelve. Si el input no está montado desde el principio (pestañas, pasos), el campo se ve en
`Fields` hasta que se monta por primera vez. Si el campo se quita del formulario, conserva su último estado con
`isHidden: true`; si aún no está (config que espera a una query), `isHidden: true` y sin valor: no pintes el input.

## Filas: `groups` y `useGroup`

Un grupo son filas que se añaden y se quitan. **Cada fila es un `Form`**, con sus campos, controllers y validación, y puede
tener sus propios grupos. Los ids de sus campos solo tienen que ser únicos dentro de la fila.

```ts
const groups = {
  ingredients: defineGroup({
    createRow: (food: Food) => ({ key: food.id, config: [defineField({ id: "amount", ... })] }),
    initialRows: [], // las de partida: vuelven con reset()
  }),
};

const { rows, addRow, removeRow } = useGroup(form, "ingredients");
rows.map(({ key, form }) => <Row key={key} form={form} />); // dentro: useField(form, "amount")
form.getState().ingredients; // [{ key, values: { amount } }]
```

`validateForm()`, `reset()` y `derivedState` incluyen las filas. Los controllers no salen de su fila: lo que dependa de
varias va en `customValidation` o en `calculateDerivedState`. Una fila también puede tener su `customValidation`: sus errores
sin campo se leen con `useFormErrors(row.form)`.

## `customValidation`

`(fields, values) => { id?, errorMsg }[]`, para lo que no depende de un solo campo. Con `id` el error sale en ese campo
(si no tiene uno propio); sin él, en `formErrors`. Se ejecuta en `validateForm()` y, desde entonces, en cada cambio hasta
`reset()`.

## Contexto

`createFormContext(useMiFormulario)`, fuera de los componentes, da el `Provider` y el hook para leerlo.
