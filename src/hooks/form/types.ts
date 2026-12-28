import type { ReactElement } from "react";
import type { InputTypes } from "./input/registry";

export type KeyofInputTypes = keyof InputTypes;

export type ValueOfInputTypes = InputTypes[KeyofInputTypes]["value"];

// Method syntax: TS lets a function of a concrete type (e.g. numeric) be used as one of the general type
type Fn<Arg, Result> = { fn(arg: Arg): Result }["fn"];

/** Change to a field, by id. The rest of its state stays the same */
export type FieldUpdate = { id: string } & Partial<Omit<InputState<KeyofInputTypes>, "id">>;

export interface InputState<T extends KeyofInputTypes, Id extends string = string> {
  id: Id;
  type: T;
  currentValue: InputTypes[T]["value"];
  inputProps: InputTypes[T]["props"];
  errorMsg?: string; // T function key for error message
  isLocked?: boolean;
  isHidden?: boolean;
  sharedRowElement?: ReactElement;
  controllers?: {
    subscribedIds: string[];
    update: (...fields: InputState<KeyofInputTypes>[]) => FieldUpdate[];
  }[];
  validation?: Fn<InputTypes[T]["value"], string>[];
  modifiers?: Fn<InputTypes[T]["value"], InputTypes[T]["value"]>[];
  explanation?: string; // T function key for explanation tooltip
}

export type FormConfig = readonly InputState<KeyofInputTypes>[];

export type FieldId<C extends FormConfig> = C[number]["id"];

/** State of the field `Id` of a config */
export type FieldOf<C extends FormConfig, Id extends string> = Extract<C[number], { id: Id }>;

/** Error of customValidation: of the field `id`, or of the whole form without it. errorMsg is a T function key */
export interface CustomError<Id extends string = string> {
  id?: Id;
  errorMsg: string;
}

export type RowKey = string | number;

/** A row of a group: a form of its own, with a key unique in the group */
export interface RowDefinition {
  key: RowKey;
  config: FormConfig;
  groups?: FormGroups;
  customValidation?(fields: InputState<KeyofInputTypes>[], values: Record<string, unknown>): CustomError[];
}

/** Rows that can be added and removed. createRow builds a row from the data given to addRow */
export interface GroupDefinition<Arg, Row extends RowDefinition> {
  createRow(arg: Arg): Row;
  initialRows?: readonly Arg[];
}

export interface FormGroups {
  [name: string]: GroupDefinition<unknown, RowDefinition>;
}

export type NoGroups = Record<never, never>;

/** Groups of a row (a row can have its own groups) */
export type GroupsOf<Row> = Row extends { groups: infer G extends FormGroups } ? G : NoGroups;

export type RowOf<Group> = Group extends { createRow(arg: never): infer Row extends RowDefinition } ? Row : never;

export type ArgOf<Group> = Group extends { createRow(arg: infer Arg): RowDefinition } ? Arg : never;

/** Values of a form: the ones of its fields by id, and the rows of its groups by name */
export type FormValues<C extends FormConfig, G = NoGroups> = {
  [Field in C[number] as Field["id"]]: Field["currentValue"];
} & {
  [Name in keyof G]: {
    key: RowOf<G[Name]>["key"];
    values: FormValues<RowOf<G[Name]>["config"], GroupsOf<RowOf<G[Name]>>>;
  }[];
};

export interface FormDefinition<C extends FormConfig = FormConfig, G extends FormGroups = NoGroups> {
  config: C;
  groups?: G;
  /** Checks that depend on more than one field. Runs in validateForm and, from then on, on every change */
  customValidation?(fields: C[number][], values: FormValues<C, G>): CustomError<FieldId<C>>[];
}

/** Checks a field and keeps its type and its id, so that getState is typed */
export const defineField = <T extends KeyofInputTypes, const Id extends string>(field: InputState<T, Id>) => field;

/** Same as defineField, for a group */
export const defineGroup = <Arg, Row extends RowDefinition>(group: GroupDefinition<Arg, Row>) => group;
