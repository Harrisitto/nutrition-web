/** Texto de un error; los de Supabase no son siempre instancias de Error */
export const errorMessage = (error: unknown) =>
  error instanceof Error ? error.message : String((error as { message?: string })?.message ?? error);
