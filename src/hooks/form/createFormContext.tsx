import { createContext, useContext, type ReactNode } from "react";

/**
 * Contexto de un formulario a partir de su hook (el que llama a useForm).
 * Se llama una sola vez, fuera de los componentes: el Provider y los hijos comparten así el mismo contexto.
 * Las props del Provider son las del hook.
 */
export default function createFormContext<
  V extends object,
  P extends object = object,
>(useFormHook: (props: P) => V) {
  const Context = createContext<V | null>(null);

  const Provider = ({ children, ...props }: P & { children: ReactNode }) => {
    const value = useFormHook(props as unknown as P);
    return <Context.Provider value={value}>{children}</Context.Provider>;
  };

  const useFormContext = () => {
    const value = useContext(Context);
    if (!value) {
      throw new Error(
        `The context of ${useFormHook.name} must be used within its Provider`,
      );
    }
    return value;
  };

  return { Provider, useFormContext };
}
