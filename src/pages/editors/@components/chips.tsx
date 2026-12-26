/** Opciones que se marcan y desmarcan al pulsarlas */
export const Chips = ({
  options,
  selected,
  suggested = [],
  suggestedLabel,
  onChange,
}: {
  options: { id: number; name: string }[];
  selected: number[];
  // Marcados por la última sugerencia (aún sin guardar)
  suggested?: number[];
  suggestedLabel?: string;
  onChange: (ids: number[]) => void;
}) => (
  <div className="flex flex-wrap gap-2">
    {options.map((option) => {
      const isOn = selected.includes(option.id);
      return (
        <button
          key={option.id}
          type="button"
          aria-pressed={isOn}
          title={isOn && suggested.includes(option.id) ? suggestedLabel : undefined}
          onClick={() => onChange(isOn ? selected.filter((id) => id !== option.id) : [...selected, option.id])}
          className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
            isOn
              ? `border-nutrition-green bg-nutrition-green text-white ${suggested.includes(option.id) ? "ring-2 ring-offset-1 ring-amber-400" : ""}`
              : "border-nutrition-green/30 bg-white text-dark-green hover:bg-white-green/60"
          }`}
        >
          {option.name}
        </button>
      );
    })}
  </div>
);
