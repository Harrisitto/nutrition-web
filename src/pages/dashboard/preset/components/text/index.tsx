import { useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { useIsGlobalPreset, usePresetDraft } from "../form/hook";

export const Title = () => {
    const { t } = useTranslation();
    const isGlobal = useIsGlobalPreset();
    return <h2 className="text-xl font-semibold">{t(isGlobal ? "forms:preset.globalTitle" : "forms:preset.title")}</h2>;
}

export const Description = () => {
    const { t } = useTranslation();
    const isGlobal = useIsGlobalPreset();
    return <p className="text-sm text-gray-blue-600">{t(isGlobal ? "forms:preset.globalDescription" : "forms:preset.description")}</p>;
}

// Dice qué se está guardando. Al abrir un preajuste desde la lista recibe el foco: así el formulario queda a la vista
export const FormTitle = () => {
    const { t } = useTranslation();
    const { draft } = usePresetDraft();
    const ref = useRef<HTMLHeadingElement>(null);

    useEffect(() => {
        if (draft) ref.current?.focus();
    }, [draft]);

    return (
        <h3 ref={ref} tabIndex={-1} className="scroll-mt-24 py-2 text-dark-green text-xl font-bold outline-none">
            {draft
                ? t(`forms:preset.fields.${draft.mode}Preset`, { name: draft.preset.name })
                : t("forms:preset.fields.newPreset")}
        </h3>
    );
}

export const Meals = () => {
    const { t } = useTranslation();
    return <h4 className="text-lg font-semibold">{t("forms:preset.fields.meals")}</h4>;
}

export const TrainingHc = () => {
    const { t } = useTranslation();
    return <h4 className="text-lg font-semibold">{t("forms:preset.fields.trainingHc")}</h4>;
}

export const FormResume = () => {
    const { t } = useTranslation();
    return <h4 className="text-lg font-semibold">{t("forms:preset.fields.formResume")}</h4>;
}