import { useCallback } from "react";
import type FromDate from "@src/helpers/dates";
import { useDeletePlaning } from "@src/services/tanstack/user/planing";
import {
  useApplyPresetToDay,
  useInsertPreset,
  type Preset,
  type PresetValues,
} from "@src/services/tanstack/user/preset";
import { useNotification } from "@src/store/slices/notification/hook";

// Poner un día predefinido (una sola RPC), crearlo a partir de un día o limpiar el día
export const useApplyPreset = () => {
  // `mutateAsync` es estable entre renders; el objeto de la mutación no (cambia con su estado)
  const { mutateAsync: applyToDay } = useApplyPresetToDay();
  const { mutateAsync: deletePlaning } = useDeletePlaning();

  const { mutateAsync: insertPreset } = useInsertPreset();
  const { add: addNotification } = useNotification();

  const applyPreset = useCallback(
    async ({ date, preset }: { date: FromDate; preset: Preset }) => {
      try {
        await applyToDay({ date, presetId: preset.id });
      } catch {
        // El aviso ya lo da useApplyPresetToDay
        return false;
      }
      return true;
    },
    [applyToDay],
  );

  const createPreset = useCallback(
    async ({ isForAll, preset }: { isForAll: boolean; preset: PresetValues }) => {
      try {
        await insertPreset({ ...preset, global: isForAll });
      } catch {
        // El aviso ya lo da useInsertPreset
        return false;
      }
      addNotification({
        type: "success",
        message: "data:dashboardTable.presetDay.created",
        params: { name: preset.name },
      });
      return true;
    },
    [insertPreset, addNotification],
  );

  const clearDay = useCallback(
    async (date: FromDate) => {
      try {
        await deletePlaning(date);
      } catch {
        // El aviso ya lo da useDeletePlaning
        return false;
      }
      return true;
    },
    [deletePlaning],
  );

  return { applyPreset, createPreset, clearDay };
};
