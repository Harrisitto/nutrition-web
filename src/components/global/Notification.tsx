import { useNotification } from "@src/store/slices/notification/hook";
import { remove } from "@src/store/slices/notification/store";
import { useAppDispatch } from "@src/store/store";
import { Check, Info, X } from "lucide-react";
import { useTranslation } from "react-i18next";

const getNotificationStyle = (type: string) => {
  switch (type) {
    case "success":
      return {
        bgClass: "bg-nutrition-purple",
        icon: <Check className="w-5 h-5 text-white" aria-hidden="true" />,
      };
    case "error":
      return {
        bgClass: "bg-nutrition-red",
        icon: <X className="w-5 h-5 text-white" aria-hidden="true" />,
      };
    case "info":
      return {
        bgClass: "bg-nutrition-blue",
        icon: <Info className="w-5 h-5 text-white" aria-hidden="true" />,
      };
    default:
      return {
        bgClass: "bg-[#a0aec0]",
        icon: <Check className="w-5 h-5 text-white" aria-hidden="true" />,
      };
  }
};

export const DisplayNotification = () => {
  const { notifications } = useNotification();
  const dispatch = useAppDispatch();
  const { t } = useTranslation();

  // Los contenedores viven siempre en el DOM: un aria-live que aparece junto a su contenido
  // no se anuncia. Los errores van en role="alert" (assertive), el resto en "status" (polite)
  const render = (list: typeof notifications) =>
    list.map((notification) => {
      const { bgClass, icon } = getNotificationStyle(notification.type);
      const fallback =
        notification.type === "error"
          ? t("system:a11y.notificationError")
          : t("system:a11y.notificationSuccess");
      return (
        <div
          key={notification.id}
          className={`flex items-center space-x-2 px-4 py-2 rounded shadow-md text-white ${bgClass}`}
        >
          {icon}
          {notification.message ? (
            <span>{t(notification.message, notification.params)}</span>
          ) : notification.type !== "info" ? (
            <span className="sr-only">{fallback}</span>
          ) : null}
          {notification.action && (
            <button
              type="button"
              onClick={() => {
                dispatch(remove({ id: notification.id }));
                notification.action?.onClick();
              }}
              className="rounded px-2 py-0.5 font-semibold underline underline-offset-2 hover:bg-white/20"
            >
              {t(notification.action.label)}
            </button>
          )}
          <button
            type="button"
            aria-label={t("system:a11y.closeNotification")}
            onClick={() => dispatch(remove({ id: notification.id }))}
            className="rounded p-0.5 hover:bg-white/20"
          >
            <X className="w-4 h-4 text-white" aria-hidden="true" />
          </button>
        </div>
      );
    });

  return (
    <div className="fixed top-4 right-4 space-y-2 z-[1400] shadow-sm">
      <div role="status" aria-live="polite" className="space-y-2">
        {render(notifications.filter((n) => n.type !== "error"))}
      </div>
      <div role="alert" className="space-y-2">
        {render(notifications.filter((n) => n.type === "error"))}
      </div>
    </div>
  );
};
