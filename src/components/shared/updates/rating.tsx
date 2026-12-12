import { Star } from "lucide-react";
import { useTranslation } from "react-i18next";

const MAX_RATING = 5;

// Nota de 1 a 5 estrellas; volver a pulsar la elegida la quita
export const Rating = ({
  value,
  onChange,
}: {
  value: number | null;
  onChange: (rating: number | null) => void;
}) => {
  const { t } = useTranslation();

  return (
    <div className="flex items-center gap-1" role="group" aria-label={t("data:updates.feedback.rating")}>
      {Array.from({ length: MAX_RATING }, (_, i) => i + 1).map((rating) => {
        const filled = value !== null && rating <= value;
        return (
          <button
            key={rating}
            type="button"
            aria-pressed={value === rating}
            aria-label={t("data:updates.feedback.stars", { count: rating })}
            onClick={() => onChange(value === rating ? null : rating)}
            className="rounded-md p-1 text-nutrition-green transition hover:bg-white-green/60"
          >
            <Star size={28} fill={filled ? "currentColor" : "none"} />
          </button>
        );
      })}
    </div>
  );
};
