import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ChefHat, Loader } from "lucide-react";
import { fileInputStyle } from "@src/components/styles";
import { useEditorRecipePhoto, useUploadRecipePhoto } from "@src/services/tanstack/data/editorRecipes";
import { sectionTitleStyle } from "../styles";

// Foto de la receta: recipe_images/receta_<id>.jpg. Necesita el id, así que una receta nueva se guarda antes
export const RecipePhoto = ({ recipeId, onError }: { recipeId: number | null; onError: (message: string) => void }) => {
  const { t } = useTranslation();
  const { data: url, isLoading } = useEditorRecipePhoto(recipeId);
  const upload = useUploadRecipePhoto();
  // La URL firmada no cambia al sustituir la foto: se fuerza la recarga de la imagen
  const [version, setVersion] = useState(0);

  const onFile = (file: File | undefined) => {
    if (!file || recipeId === null) return;
    if (file.type !== "image/jpeg") {
      onError(t("data:databaseEditors.editor.photo.onlyJpg"));
      return;
    }
    upload.mutate(
      { id: recipeId, file },
      {
        onSuccess: () => setVersion((v) => v + 1),
        onError: (error) => onError(error.message),
      },
    );
  };

  return (
    <section>
      <h3 className={sectionTitleStyle}>{t("data:databaseEditors.editor.photo.title")}</h3>
      <div className="flex items-start gap-4">
        {url ? (
          <img
            src={version ? `${url}&v=${version}` : url}
            alt=""
            className="aspect-square w-32 shrink-0 rounded-xl object-cover"
          />
        ) : (
          <div className="flex aspect-square w-32 shrink-0 flex-col items-center justify-center gap-1 rounded-xl bg-white-green text-xs text-nutrition-green/70">
            {isLoading || upload.isPending ? <Loader className="animate-spin" /> : <ChefHat size={32} />}
            {!isLoading && !upload.isPending && t("data:databaseEditors.editor.photo.none")}
          </div>
        )}
        <div className="flex-1 space-y-2 text-sm">
          {recipeId === null ? (
            <p className="text-text-muted">{t("data:databaseEditors.editor.photo.saveFirst")}</p>
          ) : (
            <label className="block space-y-1">
              <span className="text-text-muted">
                {url ? t("data:databaseEditors.editor.photo.replace") : t("data:databaseEditors.editor.photo.upload")}
              </span>
              <input
                type="file"
                accept="image/jpeg"
                disabled={upload.isPending}
                onChange={(e) => {
                  onFile(e.target.files?.[0]);
                  e.target.value = "";
                }}
                className={fileInputStyle}
              />
            </label>
          )}
        </div>
      </div>
    </section>
  );
};
