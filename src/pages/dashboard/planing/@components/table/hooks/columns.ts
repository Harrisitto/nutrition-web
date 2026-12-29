import { useMemo } from "react";
import type { ColumnDef } from "@tanstack/react-table";
import type { Row } from "../@components/cells/@shared/data";
import CellRowLabel from "../@components/cells/rowLabel";
import DayCell from "../@components/cells/dayCell";
import { dayColumnId } from "../dayColumn";
import { features } from "../features";

// Solo depende del número de días: las celdas no se remontan al cambiar datos o selección
const useTableColumns = (dayCount: number) =>
  useMemo<Array<ColumnDef<typeof features, Row>>>(
    () => [
      { id: "rowLabel", cell: CellRowLabel },
      ...Array.from({ length: dayCount }, (_, dayIndex) => ({
        id: dayColumnId(dayIndex),
        cell: DayCell,
      })),
    ],
    [dayCount],
  );

export default useTableColumns;
