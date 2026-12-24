import { Download } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useExportClient } from "@src/services/tanstack/user/clientExport";

/**
 * Descarga los datos de un cliente (RPC nutri_clients_export + ficheros de Storage). Lleva debajo el aviso de que
 * el fichero contiene datos de salud. Los mensajes de éxito y error salen como notificación (useExportClient).
 */
export const DownloadClientData = ({ clientId, name }: { clientId: string; name: string }) => {
  const { t } = useTranslation();
  const { mutate, isPending } = useExportClient();

  return (
    <div className="flex max-w-xs flex-col items-start gap-1">
      <button
        type="button"
        onClick={() => mutate({ clientId, name })}
        disabled={isPending}
        aria-busy={isPending}
        className="inline-flex items-center justify-center gap-2 rounded-lg border border-nutrition-green/30 bg-white px-3 py-1.5 text-xs font-semibold text-dark-green transition-colors hover:bg-white-green disabled:cursor-not-allowed disabled:opacity-60"
      >
        <Download className="h-3.5 w-3.5" aria-hidden="true" />
        {isPending ? t("data:clientExport.downloading") : t("data:clientExport.button")}
      </button>
      <p className="text-xs text-text-muted">{t("data:clientExport.healthNotice")}</p>
    </div>
  );
};
