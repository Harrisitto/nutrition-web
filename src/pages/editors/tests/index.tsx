import { DynamicForm } from "./@components/dynamicForm";
import { RecipeForm } from "./@components/recipeForm";

// Banco de pruebas: se borra y se reescribe sin cuidado. Textos sin traducir a propósito.
const PageEditorsTests = () => (
  <div className="mx-auto w-full max-w-6xl space-y-6 p-4 sm:p-6">
    <h1 className="text-2xl font-bold text-text-title">Pruebas</h1>
    <RecipeForm />
    <DynamicForm />
  </div>
);

export default PageEditorsTests;
