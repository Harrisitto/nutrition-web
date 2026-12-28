import type {
    ArgOf,
    CustomError,
    FieldId,
    FieldOf,
    FormConfig,
    FormDefinition,
    FormGroups,
    FormValues,
    GroupDefinition,
    GroupsOf,
    InputState,
    KeyofInputTypes,
    NoGroups,
    RowDefinition,
    RowOf,
} from "./types";

type AnyField = InputState<KeyofInputTypes>;

const NO_ERRORS: CustomError[] = [];

/**
 * Central form manager — keeps a map of field metadata and values,
 * and notifies controllers and subscribed components on changes.
 * The rows of its groups are forms too, and notify it of their changes.
 */
export class Form<C extends FormConfig = FormConfig, G extends FormGroups = NoGroups> {
    private config: Map<string, AnyField>;          // map of field id to field state
    private readonly initialConfig: FormConfig;     // fields restored by reset
    private readonly groups: Map<string, FormGroup<unknown, RowDefinition>>;
    private readonly parent?: Form;                 // form that has this one as a row
    private readonly customIds = new Set<string>(); // fields rendered by the page with useField
    private fieldIds: string[] = [];                // same reference until the structure changes
    private listeners = new Set<() => void>();
    private values: FormValues<C, G> | null = null; // cache of getState, null when outdated
    private customErrors: CustomError[] | null = null; // cache of getCustomErrors, null when outdated
    private showCustomErrors = false;               // from the first validateForm until reset
    private customValidation?: FormDefinition<C, G>["customValidation"];

    /**
     * Builds a new Form instance.
     *
     * @param definition Fields, groups and validation of the form
     * @param parent Form to notify of the changes, for the rows of a group
     */
    constructor({ config, groups, customValidation }: FormDefinition<C, G>, parent?: Form) {
        this.config = new Map(config.map((field) => [field.id, field]));
        this.initialConfig = config;
        this.customValidation = customValidation;
        this.parent = parent;
        this.groups = new Map(
            Object.entries<GroupDefinition<unknown, RowDefinition>>(groups ?? {}).map(([name, group]) => [
                name,
                new FormGroup(
                    group,
                    // A row only needs its parent to notify it
                    (row) => new Form(row, this as unknown as Form),
                    () => this.notifyValues(),
                ),
            ]),
        );
        this.updateFieldIds();
    }

    /**
     * Registers a listener called on every field or structure change, also in the rows of the groups.
     * Arrow function: useSyncExternalStore receives it detached from the instance.
     *
     * @returns Unsubscribe function
     */
    subscribe = (listener: () => void) => {
        this.listeners.add(listener);
        return () => {
            this.listeners.delete(listener);
        };
    };

    /**
     * Ids of the fields to render in Fields, in display order: all but the ones in customIds.
     */
    getFieldIds = () => this.fieldIds;

    private updateFieldIds() {
        this.fieldIds = [...this.config.keys()].filter((id) => !this.customIds.has(id));
    }

    /**
     * Takes a field out of Fields because the page renders it (useField).
     */
    markAsCustom(id: string) {
        if (this.customIds.has(id)) return;
        this.customIds.add(id);
        this.updateFieldIds();
        this.notifyListeners();
    }

    /**
     * Adds a field at the end of the form. Does nothing if the id already exists.
     *
     * @param field Full state of the new field
     */
    addField(field: C[number]) {
        if (this.config.has(field.id)) return;
        this.config.set(field.id, field);
        this.updateFieldIds();
        this.notifyValues();
    }

    /**
     * Removes a field: it is no longer rendered, validated nor included in the state.
     *
     * @param id Field Id to remove
     */
    removeField(id: FieldId<C>) {
        if (!this.config.delete(id)) return;
        this.updateFieldIds();
        this.notifyValues();
    }

    /**
     * Rows of a group, to add, remove and read them.
     *
     * @param name Name of the group in the form definition
     */
    group<Name extends keyof G & string>(name: Name) {
        return this.groups.get(name) as unknown as FormGroup<ArgOf<G[Name]>, RowOf<G[Name]>>;
    }

    private notifyListeners() {
        this.listeners.forEach((listener) => listener());
        this.parent?.notifyListeners();
    }

    /** Drops the caches that depend on the values, here and in the parents */
    private invalidateValues() {
        this.values = null;
        this.customErrors = null;
        this.parent?.invalidateValues();
    }

    private notifyValues() {
        this.invalidateValues();
        this.notifyListeners();
    }

    /**
     * Find field state by its id.
     * 
     * @param id Field data whose Id want to find
     * @returns Field state
     */
    getField(id: string) {
        return this.config.get(id);
    }

    /**
     * Error to show in a field: its own one or, if it has none, the one from customValidation.
     */
    getFieldError(id: string) {
        return this.config.get(id)?.errorMsg || this.getCustomErrors().find((error) => error.id === id)?.errorMsg;
    }

    /**
     * Current values: the ones of the fields by id, and the rows of the groups by name.
     * Keeps the reference until a value changes (useSyncExternalStore needs it).
     */
    getState = (): FormValues<C, G> =>
        (this.values ??= Object.fromEntries([
            ...[...this.config].map(([id, field]) => [id, field.currentValue]),
            ...[...this.groups].map(([name, group]) => [
                name,
                group.getRows().map(({ key, form }) => ({ key, values: form.getState() })),
            ]),
        ]) as FormValues<C, G>);

    /**
     * Errors from customValidation. Empty until the first validateForm.
     * Keeps the reference until a field changes (useSyncExternalStore needs it).
     */
    getCustomErrors = (): CustomError[] => {
        if (!this.showCustomErrors || !this.customValidation) return NO_ERRORS;
        return (this.customErrors ??= this.customValidation([...this.config.values()], this.getState()));
    };

    /**
     * Replaces customValidation. It may depend on data from outside the form, so the errors already shown are
     * calculated again; only a real change is notified, because an inline function is a new one on every render.
     */
    setCustomValidation(customValidation: FormDefinition<C, G>["customValidation"]) {
        this.customValidation = customValidation;
        const previous = this.customErrors;
        if (!previous) return;
        this.customErrors = null;
        const next = this.getCustomErrors();
        const isSame =
            next.length === previous.length &&
            next.every(({ id, errorMsg }, i) => id === previous[i].id && errorMsg === previous[i].errorMsg);
        if (isSame) this.customErrors = previous; // same reference: nothing to render
        else this.notifyListeners();
    }

    /**
     * Validates all fields in the form, the rows of its groups and customValidation.
     * 
     * @returns True if there are no errors
     */
    validateForm(): boolean {
        // No short circuit: every field and row has to show its error
        const fields = [...this.config].map(([id, field]) => {
            const errorMsg = this.getValidationError(field, field.currentValue);
            this.setField(id, { errorMsg });
            return errorMsg === "";
        });
        const rows = [...this.groups.values()].flatMap((group) =>
            group.getRows().map(({ form }) => form.validateForm()),
        );
        this.showCustomErrors = true;
        this.customErrors = null;
        const isValid = [...fields, ...rows].every(Boolean) && this.getCustomErrors().length === 0;
        this.notifyListeners();
        return isValid;
    }

    /**
     * Changes the field state and notifies the listeners.
     * 
     * @param id field Id to update
     * @param newState New state to overRide
     * @returns void
     */
    updateField<Id extends FieldId<C>>(id: Id, newState: Partial<FieldOf<C, Id>>) {
        this.setField(id, newState);
    }

    private setField(id: string, newState: Partial<AnyField>) {
        const field = this.config.get(id);      // get current field state
        if (!field) return;                     // field not found  
        const updatedField = { ...field, ...newState };
        this.config.set(id, updatedField);       // save updated state
        this.customErrors = null;                // customValidation receives the whole fields
        if (updatedField.currentValue !== field.currentValue) this.invalidateValues();
        this.notifyListeners();                  // notify fields of state change
    }

    /**
     * Runs the validators of a field.
     * 
     * @returns The first error, or "" if the value is valid
     */
    private getValidationError(field: AnyField, value: AnyField["currentValue"]): string {
        return field.validation?.reduce((msg, validator) => msg || validator(value), "") ?? "";
    }

    /**
     * Notifies all controllers subscribed to the field of a state change.
     * Controllers can update other fields based on the subscribed fields' values.
     * They receive the fields by position, so a controller with a missing field is skipped.
     * 
     * @param id Field Id whose controllers should be notified
     * @returns void
     */
    private notifyControllers(id: string) {
        const field = this.config.get(id);
        if (!field?.controllers) return;
        for (const controller of field.controllers) {
            const subscribedFields = controller.subscribedIds
                .map((subId) => this.config.get(subId))
                .filter((f): f is AnyField => f !== undefined);
            if (subscribedFields.length < controller.subscribedIds.length) continue;
            const updates = controller.update(...subscribedFields);
            for (const update of updates) {
                this.setField(update.id, update);
            }
        }
    }

    /**
     * Requests an update to a field value. Validates, modifies, and propagates the change.
     * This is the main entry point for external field value updates.
     * 
     * @param id Field Id to update
     * @param newValue New value to set
     * @returns void
     */
    requestUpdate<Id extends FieldId<C>>(id: Id, newValue: FieldOf<C, Id>["currentValue"]) {
        const field = this.config.get(id);
        if (!field) return;                                 // field not found
        if (field.isLocked) return;                         // field is locked, ignore update
        const errorMsg = this.getValidationError(field, newValue); // shown, but does not prevent the change
        const currentValue = (field.modifiers ?? []).reduce<AnyField["currentValue"]>(
            (value, modifier) => modifier(value),
            newValue,
        );
        this.setField(id, { currentValue, errorMsg });      // update field state
        this.notifyControllers(id);                         // notify controllers 
    }

    /**
     * Restores the form to its initial definition: fields, values, visibility, errors and rows.
     *
     * @returns void
     */
    reset() {
        this.config = new Map(this.initialConfig.map((field) => [field.id, field]));
        this.groups.forEach((group) => group.reset());
        this.showCustomErrors = false;
        this.initialConfig.forEach(({ id }) => this.notifyControllers(id));
        this.updateFieldIds();
        this.notifyValues();
    }
}

/**
 * Rows of a form that can be added and removed. Each row is a Form.
 */
export class FormGroup<Arg, Row extends RowDefinition> {
    private readonly definition: GroupDefinition<Arg, Row>;
    private readonly createForm: (row: Row) => Form;
    private readonly onChange: () => void;
    private rows: { key: Row["key"]; form: Form<Row["config"], GroupsOf<Row>> }[] = [];

    constructor(definition: GroupDefinition<Arg, Row>, createForm: (row: Row) => Form, onChange: () => void) {
        this.definition = definition;
        this.createForm = createForm;
        this.onChange = onChange;
        this.reset();
    }

    /** Same reference until a row is added or removed */
    getRows = () => this.rows;

    /** Adds a row at the end. Does nothing if its key already exists */
    addRow = (arg: Arg) => {
        const row = this.definition.createRow(arg);
        if (this.rows.some(({ key }) => key === row.key)) return;
        this.rows = [...this.rows, this.toRow(row)];
        this.onChange();
    };

    removeRow = (key: Row["key"]) => {
        this.rows = this.rows.filter((row) => row.key !== key);
        this.onChange();
    };

    /** Back to the initial rows. The form notifies the change */
    reset() {
        this.rows = (this.definition.initialRows ?? []).map((arg) => this.toRow(this.definition.createRow(arg)));
    }

    private toRow(row: Row) {
        return { key: row.key, form: this.createForm(row) as unknown as Form<Row["config"], GroupsOf<Row>> };
    }
}
