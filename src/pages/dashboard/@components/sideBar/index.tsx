import { List as SidebarUserList } from "./list";
import { useAppDispatch, useAppSelector } from "@src/store/store";
import { setSidebarOpen } from "@src/store/slices/config/store";
import { useCallback, useRef } from "react";
import { useTranslation } from "react-i18next";
import {
  NavigateCalendar,
  NavigateConfiguration,
  NavigateDashboard,
  NavigateDiets,
  NavigateHomePage,
} from "./navigation";

const AppDashboard = ({ children }: { children?: React.ReactNode }) => {
  const sidebarOpen = useAppSelector((state) => state.config.sidebarOpen);
  const dispatch = useAppDispatch();
  const { t } = useTranslation();
  const contentRef = useRef<HTMLDivElement>(null);

  const toggleSidebarOpen = useCallback(
    (state: boolean) => {
      dispatch(setSidebarOpen(state));
    },
    [dispatch],
  );

  return (
    <div
      className={`h-screen grid grid-cols-[auto_1fr] ${sidebarOpen ? "gap-4" : "gap-0"} overflow-hidden`}
    >
      {/* HashRouter: un href="#id" cambiaría la ruta, así que se mueve el foco a mano */}
      <button
        type="button"
        onClick={() => contentRef.current?.focus()}
        className="sr-only focus:not-sr-only focus:fixed focus:left-2 focus:top-2 focus:z-[1300] focus:rounded-md focus:bg-white focus:px-3 focus:py-2 focus:text-sm focus:font-semibold focus:text-dark-green focus:shadow-lg"
      >
        {t("system:a11y.skipToContent")}
      </button>
      <nav
        aria-label={t("system:a11y.mainNav")}
        className={`h-screen bg-gradient-to-b from-dark-green via-dark-green to-nutrition-green shadow-2xl flex flex-col pt-2 pb-2 gap-4 overflow-y-auto transition-all duration-500 ease-in-out ${sidebarOpen ? "w-48 pl-4 pr-4" : "w-16 pl-2 pr-2"}`}
        onMouseEnter={() => toggleSidebarOpen(true)}
        onMouseLeave={() => toggleSidebarOpen(false)}
      >
        <NavigateDashboard />
        <NavigateCalendar />
        <NavigateDiets />
        <NavigateHomePage />
        <NavigateConfiguration />
        <SidebarUserList />
      </nav>

      <div
        id="main-content"
        ref={contentRef}
        tabIndex={-1}
        className="h-screen overflow-y-auto outline-none"
      >
        {children}
      </div>
    </div>
  );
};

export default AppDashboard;
