import { createSlice } from "@reduxjs/toolkit";
import type { PayloadAction } from "@reduxjs/toolkit";
import FromDate from "@src/helpers/dates";

export interface ConfigState {
  sidebarOpen: boolean;
  /** Barra de totales del día con el resumen detallado: dura la sesión (no se persiste) */
  dayTotalsExpanded: boolean;
  /**
   * Bloques de la cabecera de la planificación desplegados: los datos del cliente, sus preferencias alimenticias y las
   * notas. Salen plegados al entrar; si se abren, siguen abiertos aunque se cambie de cliente, hasta recargar (no se persisten)
   */
  planingHeaderExpanded: { clientData: boolean; foodPreferences: boolean };
  selectedUserId: string | null;
  selectedDay: string;
  keyboardCommands: {
    tableNavigation: {
      selectCell: string;
      saveData: string;
      exitCell: string;
      moveUp: string;
      moveDown: string;
      moveLeft: string;
      moveRight: string;
      /** Al arrastrar una celda, marca la de debajo para copiar también en ella */
      markCell: string;
      /** Copia la celda resaltada */
      copyCell: string;
      /** Pega lo copiado en la celda resaltada (solo si es del mismo tipo) */
      pasteCell: string;
      /** Abre los tipos de la comida */
      openTypes: string;
      /** Abre las recetas en un hueco sin comida */
      addRecipe: string;
      /** Abre las cantidades de la comida */
      openAmounts: string;
      /** Guarda la comida, con sus adicionales, como receta */
      saveAsRecipe: string;
      /** Añade la receta de la comida a la dieta del cliente */
      addToDiet: string;
      /** Guarda el día como preajuste */
      createPreset: string;
    };
    selectOptions: {
      optionUp: string;
      optionDown: string;
      confirmOption: string;
      cancelOption: string;
    };
    commentsEditor: {
      closeEditor: string;
    };
    /** Ficha de cantidades de una comida */
    amountsCard: {
      /** Quita el alimento de la cantidad enfocada o lo recupera */
      toggleFood: string;
      addFood: string;
      /** Abre el código de barras del alimento de la cantidad enfocada */
      openProduct: string;
      /** Pone o quita el candado de la receta */
      toggleFixed: string;
    };
    /** Botones de la botonera de la planificación */
    planingToolbar: {
      toggleDayTotals: string;
      toggleRowsMenu: string;
      toggleUsualMeals: string;
      /** Abre las notas del cliente, para escribir una */
      openNotes: string;
      assignTheme: string;
      assignDiet: string;
      /** Abre la pantalla «Deportista», donde está la pauta */
      openPlan: string;
      toggleTrainingKcal: string;
      toggleTrainingCarbs: string;
    };
  };
  showMealsInTable: [number, {
    isVisible: boolean;
    order: number;
  }][];
  showRowsInTable: Record<TableRowKey, boolean>;
  /** La tabla muestra las comidas que hace el cliente en vez de las marcadas en showMealsInTable */
  showUsualMeals: boolean;
  autoAdjustMeals: {
    onTrainingKcalChange: boolean;
    onTrainingCarbsChange: boolean;
  };
  /** Opciones sueltas: con qué valor se abren los selectores de la tabla, el aviso de Mayús y si se compara el peso */
  defaults: DefaultsState;
}

export interface DefaultsState {
  /**
   * El selector de recetas se abre con las recetas propias del nutricionista y del cliente
   * (user_recipes) en vez de las del catálogo (catalog_recipes)
   */
  displayDefaultNutritionistRecipes: boolean;
  /** El aviso «⇧ Más info» en la celda y en la ficha de cantidades. Aguantando Mayús, las teclas salen siempre */
  showShiftHint: boolean;
  /**
   * Comparar el peso real del cliente con el que tocaba según lo planificado: el peso esperado, el aviso si se aleja y
   * «Comparar pesos». Sin ella, la corrección del gasto se puede seguir escribiendo a mano
   */
  compareWeight: boolean;
}

export const initialDefaults: DefaultsState = {
  displayDefaultNutritionistRecipes: false,
  showShiftHint: true,
  compareWeight: true,
};

/**
 * Mezcla los valores guardados sobre los de por defecto: las opciones añadidas después de que el
 * usuario guardara toman su valor por defecto y las que ya no existen se descartan
 */
export const mergeDefaults = (saved: unknown): DefaultsState => {
  const savedDefaults = (saved ?? {}) as Partial<Record<string, unknown>>;
  const merged = { ...initialDefaults };
  for (const key of Object.keys(merged) as (keyof DefaultsState)[]) {
    const value = savedDefaults[key];
    if (typeof value === "boolean") merged[key] = value;
  }
  return merged;
};

/**
 * Filas fijas de la tabla de planificación que se pueden ocultar desde la
 * configuración, agrupadas por la sección (cabecera) bajo la que aparecen.
 * Las comidas tienen su propia configuración en `showMealsInTable`.
 */
export const TABLE_ROW_SECTIONS = {
  tools: ["presets", "autoGenerate"],
  training: ["trainingKcal", "trainingHc", "races"],
  // No es una sección de la tabla: la barra fija con los totales de cada día, debajo de ella. Sustituye a las
  // secciones de balance energético y macronutrientes diarios
  summaryBar: ["dayTotals"],
  comments: ["comments", "events", "links", "documents"],
} as const;

export type TableRowSection = keyof typeof TABLE_ROW_SECTIONS;
export type TableRowKey = (typeof TABLE_ROW_SECTIONS)[TableRowSection][number];

export const defaultRowsVisibility = Object.fromEntries(
  Object.values(TABLE_ROW_SECTIONS)
    .flat()
    .map((row) => [row, true]),
) as Record<TableRowKey, boolean>;

/**
 * Mezcla la visibilidad guardada sobre los valores por defecto: las filas
 * añadidas después de que el usuario guardara aparecen visibles y las que ya
 * no existen se descartan.
 */
export const mergeRowsVisibility = (
  saved: unknown,
): Record<TableRowKey, boolean> => {
  const savedRows = (saved ?? {}) as Partial<Record<string, unknown>>;
  const merged = { ...defaultRowsVisibility };
  for (const row of Object.keys(merged) as TableRowKey[]) {
    const value = savedRows[row];
    if (typeof value === "boolean") merged[row] = value;
  }
  return merged;
};

type KeyboardCommandsState = ConfigState["keyboardCommands"];
type KeyboardCategory = keyof KeyboardCommandsState;
type SetKeyboardCommandPayload = {
  [C in KeyboardCategory]: {
    category: C;
    command: keyof KeyboardCommandsState[C];
    key: string;
  };
}[KeyboardCategory];

export const defaultKeyboardCommands = {
  tableNavigation: {
    selectCell: "Enter",
    saveData: "Enter",
    exitCell: "Escape",
    moveUp: "ArrowUp",
    moveDown: "ArrowDown",
    moveLeft: "ArrowLeft",
    moveRight: "ArrowRight",
    // KeyboardInput guarda la barra espaciadora como "Space"
    markCell: "Space",
    copyCell: "c",
    pasteCell: "v",
    openTypes: "t",
    addRecipe: "r",
    openAmounts: "e",
    saveAsRecipe: "g",
    addToDiet: "d",
    createPreset: "p",
  },
  selectOptions: {
    optionUp: "ArrowUp",
    optionDown: "ArrowDown",
    confirmOption: "Enter",
    cancelOption: "Escape",
  },
  commentsEditor: {
    closeEditor: "Escape",
  },
  amountsCard: {
    toggleFood: "x",
    addFood: "a",
    openProduct: "b",
    toggleFixed: "l",
  },
  planingToolbar: {
    toggleDayTotals: "1",
    toggleRowsMenu: "2",
    toggleUsualMeals: "6",
    openNotes: "3",
    assignTheme: "4",
    assignDiet: "5",
    openPlan: "7",
    toggleTrainingKcal: "8",
    toggleTrainingCarbs: "9",
  },
} as const;

/**
 * Merges persisted shortcuts over the defaults, command by command: commands
 * added to the defaults after the user saved keep their default key, and
 * commands that no longer exist are dropped.
 */
export const mergeKeyboardCommands = (
  saved: unknown,
): KeyboardCommandsState => {
  const savedCommands = (saved ?? {}) as Partial<
    Record<KeyboardCategory, Record<string, unknown>>
  >;

  const merged = {} as Record<string, Record<string, string>>;
  for (const [category, commands] of Object.entries(defaultKeyboardCommands)) {
    const savedCategory = savedCommands[category as KeyboardCategory] ?? {};
    merged[category] = {};
    for (const [command, defaultKey] of Object.entries(commands)) {
      const savedKey = savedCategory[command];
      merged[category][command] =
        typeof savedKey === "string" && savedKey ? savedKey : defaultKey;
    }
  }
  return merged as KeyboardCommandsState;
};

const initialState: ConfigState = {
  /**
   * USERS
   */
  selectedUserId: null,
  selectedDay: new FromDate().incrementDay(7).save(), // Fecha inicial: lunes de la semana siguiente
  /**
   * SIDEBAR
   */
  sidebarOpen: false,
  dayTotalsExpanded: false,
  planingHeaderExpanded: { clientData: false, foodPreferences: false },
  keyboardCommands: {
    ...defaultKeyboardCommands,
  },
  showMealsInTable: [],
  showUsualMeals: false,
  autoAdjustMeals: {
    onTrainingKcalChange: false,
    onTrainingCarbsChange: false,
  },
  showRowsInTable: { ...defaultRowsVisibility },
  defaults: { ...initialDefaults },
};

const configSlice = createSlice({
  name: "config",
  initialState,
  reducers: {
    setSelectedUserId: (state, action: PayloadAction<string | null>) => {
      state.selectedUserId = action.payload;
    },
    setSidebarOpen: (state, action: PayloadAction<boolean>) => {
      state.sidebarOpen = action.payload;
    },
    setSelectedDay: (state, action: PayloadAction<string>) => {
      state.selectedDay = action.payload;
    },
    setKeyboardCommand: (
      state,
      action: PayloadAction<SetKeyboardCommandPayload>,
    ) => {
      const { category, command, key } = action.payload;
      switch (category) {
        case "tableNavigation":
          state.keyboardCommands.tableNavigation[command] = key;
          break;
        case "selectOptions":
          state.keyboardCommands.selectOptions[command] = key;
          break;
        case "commentsEditor":
          state.keyboardCommands.commentsEditor[command] = key;
          break;
        case "amountsCard":
          state.keyboardCommands.amountsCard[command] = key;
          break;
        case "planingToolbar":
          state.keyboardCommands.planingToolbar[command] = key;
          break;
      }
    },
    setDefaultKeyboardCommands: (state) => {
      state.keyboardCommands = {
        ...defaultKeyboardCommands,
      };
    },
    setMealDisplay: (
      state,
      action: PayloadAction<{
        mealId: number;
        isVisible: boolean;
        order: number;
      }>,
    ) => {
      const { mealId, isVisible, order } = action.payload;
      const existingIndex = state.showMealsInTable.findIndex(
        ([id]) => id === mealId,
      );

      if (existingIndex !== -1) {
        // Update existing entry
        state.showMealsInTable[existingIndex] = [mealId, { isVisible, order }];
      } else {
        // Add new entry
        state.showMealsInTable.push([mealId, { isVisible, order }]);
      }
    },
    setShowUsualMeals: (state, action: PayloadAction<boolean>) => {
      state.showUsualMeals = action.payload;
    },
    setAutoAdjustMeals: (
      state,
      action: PayloadAction<{
        onTrainingKcalChange?: boolean;
        onTrainingCarbsChange?: boolean;
      }>,
    ) => {
      const { onTrainingKcalChange, onTrainingCarbsChange } = action.payload;
      if (onTrainingKcalChange !== undefined) {
        state.autoAdjustMeals.onTrainingKcalChange = onTrainingKcalChange;
      }
      if (onTrainingCarbsChange !== undefined) {
        state.autoAdjustMeals.onTrainingCarbsChange = onTrainingCarbsChange;
      }
    },
    setRowVisibility: (
      state,
      action: PayloadAction<{ row: TableRowKey; isVisible: boolean }>,
    ) => {
      const { row, isVisible } = action.payload;
      state.showRowsInTable[row] = isVisible;
    },
    setDefaults: (state, action: PayloadAction<Partial<DefaultsState>>) => {
      state.defaults = { ...state.defaults, ...action.payload };
    },
    setDayTotalsExpanded: (state, action: PayloadAction<boolean>) => {
      state.dayTotalsExpanded = action.payload;
    },
    setPlaningHeaderExpanded: (
      state,
      action: PayloadAction<Partial<ConfigState["planingHeaderExpanded"]>>,
    ) => {
      state.planingHeaderExpanded = { ...state.planingHeaderExpanded, ...action.payload };
    },
  },
});

export const {
  setSidebarOpen,
  setSelectedUserId,
  setSelectedDay,
  setKeyboardCommand,
  setDefaultKeyboardCommands,
  setMealDisplay,
  setShowUsualMeals,
  setAutoAdjustMeals,
  setRowVisibility,
  setDefaults,
  setDayTotalsExpanded,
  setPlaningHeaderExpanded,
} = configSlice.actions;
export default configSlice.reducer;
