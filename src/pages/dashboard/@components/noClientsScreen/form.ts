import useForm from "@src/hooks/form";
import createFormContext from "@src/hooks/form/createFormContext";
import { ValidateStringRequired } from "@src/hooks/form/service/validate";
import { defineField } from "@src/hooks/form/types";

export const idName = "name"

export const fieldIds = {
    name: idName,
} as const

const config = [defineField({
    id: idName,
    type: "text",
    currentValue: "",
    validation: [
        ValidateStringRequired
    ],
    inputProps: {
        label: "auth:setupProfile.inputName",
        placeholder: "...",
    },
})]

const useFormSetup = () => {
    return useForm({config });
}

export const {
    Provider: FormSetupProvider,
    useFormContext: useFormSetupContext,
} = createFormContext(useFormSetup);
