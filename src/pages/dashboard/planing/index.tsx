import { SelectDateCalendar } from "./@components/calendar";
import {
  NavigateAppointments,
  NavigateClientDiet,
  NavigateClientRecipes,
  NavigateMeasures,
  NavigateUserPreset,
} from "./@components/header/navigate";
import { Navigation, UserName } from "./@components/header/titles";
import { DownloadClient } from "./@components/header/actions";
import {
  Email,
  LastSeen,
  Phone,
  Weight,
  Goal,
  Diet,
} from "./@components/header/fields";
import { WeeklyMeals } from "./@components/table";
import ChartsAppointmentProgress from "./@components/appointmentProgress";
import { AddNoteForm } from "../@components/notes/addNoteForm";
import { AutoAdjustMeals } from "./@components/macrosAdjustmentSettings";

const PagePlaningForm = () => {
  return (
    <div>
      <div className="flex flex-row items-center gap-2 m-4 justify-between">
        <div className="flex flex-1 flex-col gap-2 justify-start">
          <UserName />
          <div className="my-2 h-px w-full bg-nutrition-green/20" />
          <div className="flex flex-row gap-2">
            <Navigation />
            <NavigateUserPreset />
            <NavigateMeasures />
            <NavigateClientRecipes />
            <NavigateClientDiet />
            <NavigateAppointments />
          </div>
          <div className="flex flex-row flex-wrap justify-between gap-2">
            <LastSeen />
            <Email />
            <Phone />
            <Weight />
            <Goal />
            <Diet />
            <DownloadClient />
          </div>
          <div className="flex flex-row flex-wrap gap-2">
            <ChartsAppointmentProgress />
          </div>
          {/* Nota suelta del cliente: sin consulta */}
          <AddNoteForm appointmentId={null} />
        </div>
        <div className="flex flex-0 flex-col gap-2 justify-start">
          <SelectDateCalendar />
          <AutoAdjustMeals />
        </div>
      </div>

      <div className="my-4" />
      <WeeklyMeals />
    </div>
  );
};

export default PagePlaningForm;
