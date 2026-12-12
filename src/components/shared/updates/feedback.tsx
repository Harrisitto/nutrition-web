import { useState } from "react";
import { useTranslation } from "react-i18next";
import { primaryButtonStyle } from "@src/components/styles";
import { useSaveUpdateFeedback } from "@src/services/tanstack/data/updates";
import { fieldIds, useFeedbackForm } from "./form";
import { Rating } from "./rating";

// En la base la nota va de 1 a 100; en pantalla son 5 estrellas de 20 puntos
const POINTS_PER_STAR = 20;

// Nota (1-5) y comentario del nutricionista sobre una novedad. Usa `key={updateId}` para reiniciarlo al cambiar de novedad
export const UpdateFeedback = ({
  updateId,
  initialRating,
  initialComment,
  submitLabel,
}: {
  updateId: number | null;
  initialRating: number | null;
  initialComment: string | null;
  submitLabel: string;
}) => {
  const { t } = useTranslation();
  const [rating, setRating] = useState<number | null>(
    initialRating === null ? null : Math.round(initialRating / POINTS_PER_STAR),
  );
  const feedbackForm = useFeedbackForm(initialComment ?? "");
  const { mutate: saveFeedback, isPending } = useSaveUpdateFeedback();

  const handleSubmit = () => {
    const { form } = feedbackForm;
    if (!form.validateForm() || updateId === null) return;
    const comment = ((form.getState()[fieldIds.comment] as string) ?? "").trim();
    saveFeedback({
      updateId,
      rating: rating === null ? null : rating * POINTS_PER_STAR,
      comment,
    });
  };

  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-sm font-semibold text-text-title">
        {t("data:updates.feedback.rating")}
      </h2>
      <Rating value={rating} onChange={setRating} />
      {feedbackForm.Fields}
      <button
        type="button"
        onClick={handleSubmit}
        disabled={isPending}
        className={primaryButtonStyle}
      >
        {submitLabel}
      </button>
    </section>
  );
};
