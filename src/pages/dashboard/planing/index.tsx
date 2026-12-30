import { SelectDateCalendar } from "./@components/calendar";
import {
  NavigateAppointments,
  NavigateClientDiet,
  NavigateClientRecipes,
  NavigateMeasures,
  NavigateUserPreset,
} from "./@components/header/navigate";
import { UserName } from "./@components/header/titles";
import { ClientDataSection } from "./@components/header/collapsible";
import { FoodPreferencesSection } from "./@components/header/foodPreferences";
import { NotesSection } from "./@components/header/notes";
import { stopTableKeys } from "./@components/header/keyboard";
import { releaseMouseFocus } from "./@components/shared/mouseFocus";
import { WeeklyMeals } from "./@components/table";
import { PlaningToolbar } from "./@components/toolbar";
import { CloneProvider } from "./@components/cloneDialog/provider";

const PagePlaningForm = () => {
  return (
    <CloneProvider>
      <div onClick={releaseMouseFocus}>
        {/* items-start: con los datos y las notas plegados, la columna de la izquierda es más baja que el calendario */}
        <div className="flex flex-row items-start gap-2 m-4 justify-between">
          <div className="flex min-w-0 flex-1 flex-col gap-2 justify-start" onKeyDown={stopTableKeys}>
            <UserName />
            <div className="my-2 h-px w-full bg-nutrition-green/20" />
            <div className="flex flex-row gap-2">
              <NavigateUserPreset />
              <NavigateMeasures />
              <NavigateClientRecipes />
              <NavigateClientDiet />
              <NavigateAppointments />
            </div>
            <ClientDataSection />
            <FoodPreferencesSection />
            <NotesSection />
          </div>
          <div className="flex flex-0 flex-col gap-2 justify-start">
            <SelectDateCalendar />
          </div>
        </div>

        <PlaningToolbar />
        <WeeklyMeals />
      </div>
    </CloneProvider>
  );
};

export default PagePlaningForm;
