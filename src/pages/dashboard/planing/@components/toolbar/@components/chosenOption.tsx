import { Check } from "lucide-react";

/** Opción de una lista, con una marca en la elegida */
const ChosenOption = ({ name, isChosen }: { name: string; isChosen: boolean }) => (
  <span className={`flex items-center justify-between gap-2 ${isChosen ? "font-semibold text-dark-green" : ""}`}>
    {name}
    {isChosen && <Check className="size-4 shrink-0" aria-hidden />}
  </span>
);

export default ChosenOption;
