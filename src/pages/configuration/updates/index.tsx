import { useState } from "react";
import { useTranslation } from "react-i18next";
import FromDate from "@src/helpers/dates";
import InputComponent from "@src/components/input";
import { useFetchUpdatesByDateRange } from "@src/services/tanstack/data/updates";
import { UpdateCard } from "./@components/updateCard";
import { emptyTextStyle, errorTextStyle } from "./styles";

// Por defecto, las novedades del ultimo mes
const defaultRange = () => {
  const endDate = new FromDate();
  return { startDate: endDate.incrementDay(-30), endDate };
};

const PageAppUpdates = () => {
  const { t } = useTranslation();
  const [{ startDate, endDate }, setDateRange] = useState(defaultRange);

  const updatesQ = useFetchUpdatesByDateRange({ startDate, endDate });

  return (
    <>
      <h1 className="mb-4 text-center text-2xl font-bold">
        {t("data:updates.title")}
      </h1>
      <p className="mb-8 text-center text-gray-blue-600">
        {t("data:updates.description")}
      </p>

      <div className="mx-auto flex w-full max-w-3xl flex-col gap-4 px-6">
        <InputComponent.Date.RangeDate
          value={{ startDate: startDate.save(), endDate: endDate.save() }}
          onChange={(start, end) => {
            // Mientras se teclea una fecha incompleta llega "": se ignora
            if (!start || !end) return;
            setDateRange({ startDate: new FromDate(start), endDate: new FromDate(end) });
          }}
        />

        {updatesQ.isError ? (
          <p className={errorTextStyle} role="alert">
            {t("data:updates.errors.load")}
          </p>
        ) : updatesQ.data?.length === 0 ? (
          <p className={emptyTextStyle}>{t("data:updates.empty")}</p>
        ) : (
          <ul className="flex flex-col gap-4">
            {updatesQ.data?.map((update) => (
              <li key={update.update_id}>
                <UpdateCard update={update} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
};

export default PageAppUpdates;
