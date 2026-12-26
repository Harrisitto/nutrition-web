import type { ContentStatus } from "@src/services/supabase/database";
import { statusBadgeStyle } from "../styles";

// Estado de ingredientes, unidades, estados de pesaje y métodos; pueden traer también los dos estados de revisión
export const contentStatusStyle: Record<ContentStatus, string> = {
  published: statusBadgeStyle.published,
  draft: statusBadgeStyle.draft,
  retired: statusBadgeStyle.retired,
  in_review: statusBadgeStyle.request,
  rejected: statusBadgeStyle.retired,
};
