import { useState } from "react";
import {
  DndContext,
  DragOverlay,
  type DragStartEvent,
  type DragEndEvent,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import { Copy } from "lucide-react";
import { DraggableWeekRow } from "./draggableWeek";
import { WeekRowVisual } from "./visualWeek";
import { useTranslation } from "react-i18next";
import {
  type useFetchPlanning,
} from "@src/services/tanstack/user/planing";
import FromDate from "@src/helpers/dates";
import { useCloneWeek } from "@src/services/tanstack/user/clone";

type PlaningType = NonNullable<
  ReturnType<typeof useFetchPlanning>["data"]
>[number];

interface CalendarViewProps {
  weeksGrid: Date[][];
}

export const CalendarView = ({ weeksGrid }: CalendarViewProps) => {
  const { t } = useTranslation();
  const [activeDays, setActiveDays] = useState<Date[] | null>(null);
  const cloneMutation = useCloneWeek();

  // Umbral de 5px para evitar activaciones por clics accidentales
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 2,
      },
    }),
    useSensor(KeyboardSensor),
  );

  const handleDragStart = (event: DragStartEvent) => {
    const days = event.active.data.current?.days as Date[];
    if (days) setActiveDays(days);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    setActiveDays(null);

    // Si se soltó sobre una semana distinta a la de origen
    if (over && active.id !== over.id) {
      // 1. Extraemos los datos del payload arrastrado y los días de destino
      const sourceData = active.data.current?.planingData as PlaningType[];
      const targetWeekStart = over.data.current?.days[0] as Date;

      if (sourceData && targetWeekStart) {
       cloneMutation.mutateAsync({
          from: new FromDate(sourceData[0].date),
          to: new FromDate(targetWeekStart),
        });
      }
    }
  };

  return (
    <DndContext
      sensors={sensors}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
    >
      <div className="flex flex-col gap-y-1 p-4 shadow-xs">
        {weeksGrid.map((weekDays, idx) => (
          <DraggableWeekRow
            key={weekDays[0].toISOString() || idx}
            days={weekDays}
          />
        ))}
      </div>

      {/* ELEMENTO FLOTANTE AL ARRASTRAR */}
      <DragOverlay
        dropAnimation={{
          duration: 150,
          easing: "cubic-bezier(0.18, 0.67, 0.6, 1.22)",
        }}
      >
        {activeDays ? (
          <div className="relative flex items-center gap-2 rounded-2xl border-2 border-nutrition-green bg-white/95 p-2 shadow-2xl backdrop-blur-xs scale-105">
            <span className="absolute top-[-20px] flex items-center gap-1.5 rounded-lg bg-nutrition-green px-2.5 py-1 text-xs font-bold text-white shadow-xs">
              <Copy className="h-3.5 w-3.5" />
              {t("data:dashboardTable.actions.cloneTitle")}
            </span>
            <div className="pointer-events-none opacity-50">
              <WeekRowVisual days={activeDays} />
            </div>
          </div>
        ) : null}
      </DragOverlay>
    </DndContext>
  );
};
