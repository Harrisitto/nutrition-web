import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useAppSelector } from "@src/store/store";
import PageMeasures from "../measures";
import { Calculation } from "./@components/calculation";
import { ClientHeader } from "./@components/header";
import { ClientRecord } from "./@components/record";
import { tabStyle } from "./styles";

const TABS = ["calculation", "measures", "record"] as const;
type Tab = (typeof TABS)[number];

const PageClient = () => {
  const { t } = useTranslation();
  const [tab, setTab] = useState<Tab>("calculation");
  const clientId = useAppSelector((state) => state.config.selectedUserId);

  if (!clientId)
    return <p className="p-8 text-center text-text-muted">{t("data:clientPage.noClient")}</p>;

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-5 p-4 md:p-6">
      <ClientHeader />

      <div role="tablist" className="flex gap-1 border-b border-nutrition-green/20">
        {TABS.map((value) => (
          <button
            key={value}
            type="button"
            role="tab"
            id={`client-tab-${value}`}
            aria-selected={tab === value}
            aria-controls={`client-panel-${value}`}
            onClick={() => setTab(value)}
            className={tabStyle(tab === value)}
          >
            {t(`data:clientPage.tabs.${value}`)}
          </button>
        ))}
      </div>

      {/* El cálculo sigue montado al cambiar de pestaña: no se pierde lo que aún no se ha guardado */}
      <div
        role="tabpanel"
        id="client-panel-calculation"
        aria-labelledby="client-tab-calculation"
        hidden={tab !== "calculation"}
      >
        <Calculation key={clientId} />
      </div>
      {tab === "measures" && (
        <div role="tabpanel" id="client-panel-measures" aria-labelledby="client-tab-measures">
          <PageMeasures />
        </div>
      )}
      {tab === "record" && (
        <div role="tabpanel" id="client-panel-record" aria-labelledby="client-tab-record">
          <ClientRecord />
        </div>
      )}
    </div>
  );
};

export default PageClient;
