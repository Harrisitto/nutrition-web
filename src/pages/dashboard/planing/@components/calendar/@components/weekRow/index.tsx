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
import FromDate from "@src/helpers/dates";
import { useCloneWeek } from "@src/services/tanstack/user/clone";
import { useNotification } from "@src/store/slices/notification/hook";
import type { KeptMeal } from "@src/services/tanstack/user/meals";
import CloneDialog from "../../../cloneDialog";
import { useCloneRequest } from "../../../cloneDialog/hooks/cloneRequest";

interface CalendarViewProps {
  weeksGrid: Date[][];
}

export const CalendarView = ({ weeksGrid }: CalendarViewProps) => {
  const { t } = useTranslation();
  const [activeDays, setActiveDays] = useState<Date[] | null>(null);
  const { mutateAsync: cloneWeek } = useCloneWeek();
  const { add: addNotification, addMutationError } = useNotification();

  const cloneAndNotify = async ({
    from,
    to: [to],
    keep,
  }: {
    from: FromDate;
    to: FromDate[];
    keep: KeptMeal[] | null;
  }) => {
    try {
      await cloneWeek({ from, to, keep });
    } catch (error) {
      console.error("Error cloning week:", error);
      addMutationError(error);
      return false;
    }
    addNotification({ type: "success", message: "data:dashboardTable.actions.cloneSuccess" });
    return true;
  };

  // Semana soltada sobre otra: antes se pregunta qué recetas se mantienen o se avisa de lo que se pierde (CloneDialog)
  const {
    request: weekClone,
    requestClone,
    closeRequest,
  } = useCloneRequest({ isWeek: true, onClone: cloneAndNotify });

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
      const sourceWeekStart = active.data.current?.days[0] as Date;
      const targetWeekStart = over.data.current?.days[0] as Date;

      if (sourceWeekStart && targetWeekStart) {
        // 2. La semana de destino se sustituye
        requestClone({
          from: new FromDate(sourceWeekStart),
          to: [new FromDate(targetWeekStart)],
        });
      }
    }
  };

  return (
    <>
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
      {weekClone && (
        <CloneDialog
          isWeek
          from={weekClone.from}
          to={weekClone.to}
          hasRecipes={weekClone.hasRecipes}
          onConfirm={(keep) => cloneAndNotify({ ...weekClone, keep })}
          onClose={closeRequest}
        />
      )}
    </>
  );
};
