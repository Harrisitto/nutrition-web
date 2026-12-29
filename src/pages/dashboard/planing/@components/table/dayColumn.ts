const DAY_COLUMN_PREFIX = "day-";

export const dayColumnId = (dayIndex: number) => `${DAY_COLUMN_PREFIX}${dayIndex}`;
export const dayIndexFromColumnId = (columnId: string) =>
  Number(columnId.slice(DAY_COLUMN_PREFIX.length));
