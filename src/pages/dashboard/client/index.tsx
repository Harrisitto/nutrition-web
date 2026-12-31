import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useAppSelector } from "@src/store/store";
import { Calculation } from "./@components/calculation";
import { ClientHeader } from "./@components/header";
import { History } from "./@components/history";
import { Measures } from "./@components/measures";
import { usePeriod } from "./@components/periodState";
import { ProvisionalNotice } from "./@components/provisional";
import { tabStyle } from "./styles";

const TABS = ["calculation", "measures"] as const;
type Tab = (typeof TABS)[number];

const PageClient = () => {
  const { t } = useTranslation();
  const [tab, setTab] = useState<Tab>("calculation");
  // El historial se abre desde la cabecera, encima de la pestaña en la que se estaba
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  // Las mismas fechas en Medidas y en el Historial
  const periodState = usePeriod();
  const clientId = useAppSelector((state) => state.config.selectedUserId);

  if (!clientId)
    return <p className="p-8 text-center text-text-muted">{t("data:clientPage.noClient")}</p>;

  const isOpen = (value: Tab) => !isHistoryOpen && tab === value;

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-5 p-4 md:p-6">
      <ClientHeader
        isHistoryOpen={isHistoryOpen}
        onToggleHistory={() => setIsHistoryOpen((isShown) => !isShown)}
      />

      <div role="tablist" className="flex gap-1 border-b border-nutrition-green/20">
        {TABS.map((value) => (
          <button
            key={value}
            type="button"
            role="tab"
            id={`client-tab-${value}`}
            aria-selected={isOpen(value)}
            aria-controls={`client-panel-${value}`}
            onClick={() => {
              setTab(value);
              setIsHistoryOpen(false);
            }}
            className={tabStyle(isOpen(value))}
          >
            {t(`data:clientPage.tabs.${value}`)}
          </button>
        ))}
      </div>
      <ProvisionalNotice />

      {/* El cálculo sigue montado al cambiar de pestaña: no se pierde lo que aún no se ha guardado */}
      <div
        role="tabpanel"
        id="client-panel-calculation"
        aria-labelledby="client-tab-calculation"
        hidden={!isOpen("calculation")}
      >
        <Calculation key={clientId} />
      </div>
      {isOpen("measures") && (
        <div role="tabpanel" id="client-panel-measures" aria-labelledby="client-tab-measures">
          <Measures key={clientId} periodState={periodState} />
        </div>
      )}
      {isHistoryOpen && <History periodState={periodState} />}
    </div>
  );
};

export default PageClient;
