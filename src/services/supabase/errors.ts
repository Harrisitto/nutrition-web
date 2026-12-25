// 55000: escritura de un nutricionista sin suscripcion activa (shared_check_subscription del API nuevo)
export const isNoSubscriptionError = (error: unknown) =>
    typeof error === "object" && error !== null && "code" in error && error.code === "55000";

// Motivos de 23514 (check_violation) del API nuevo que tienen mensaje propio (system:messages.checkErrors)
const CHECK_REASONS = ["fixed_recipe_wrong_type", "recipe_wrong_type", "type_retired", "recipe_empty", "copy_outdated"] as const;

// `reason` del DETAIL (JSON) de un error con el codigo dado, o null
const errorReason = (error: unknown, expectedCode: string) => {
    if (typeof error !== "object" || error === null) return null;
    const { code, details } = error as { code?: string; details?: string };
    if (code !== expectedCode || !details) return null;
    try {
        return (JSON.parse(details) as { reason?: string }).reason ?? null;
    } catch {
        return null;
    }
};

/** `reason` del DETAIL (JSON) de un 23514 con mensaje propio, o null */
export const checkViolationReason = (error: unknown) => {
    const reason = errorReason(error, "23514");
    return CHECK_REASONS.find((r) => r === reason) ?? null;
};

// 42501 con reason `health_consent_withdrawn`: el cliente ha retirado su consentimiento de datos de salud
// (p.ej. nutri_clients_export). Sigue siendo un 42501 (isPermissionDeniedError tambien lo reconoce)
export const isHealthConsentWithdrawnError = (error: unknown) =>
    errorReason(error, "42501") === "health_consent_withdrawn";

// 23505: fila duplicada (p.ej. la misma receta dos veces en la misma comida de una dieta)
export const isUniqueViolation = (error: unknown) =>
    typeof error === "object" && error !== null && "code" in error && error.code === "23505";

// 42501: sin permiso sobre el cliente (p.ej. ha retirado su consentimiento para tratar sus datos de salud
// y la vista nutri_clients lo marca con is_health_data_hidden). invite_client usa 42501 con otro sentido
// ('Not a nutritionist') y lo trata aparte en user/invitations.ts, sin pasar por addMutationError
export const isPermissionDeniedError = (error: unknown) =>
    typeof error === "object" && error !== null && "code" in error && error.code === "42501";
