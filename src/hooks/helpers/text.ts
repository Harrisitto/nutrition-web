import { useEffect, useState } from "react";

/**
 * Texto de un fichero de /public. Devuelve "" mientras carga y si el fichero no existe: con la respuesta no
 * `ok` o de tipo text/html (GitHub Pages y vite devuelven su página HTML en lugar de un 404 para una ruta que
 * no existe) no se muestra ese HTML como si fuera el texto.
 */
export const useFetchTxt = ({
    relativePath,
    extension = "txt",
}: {
    relativePath: string;
    extension?: string;
}) => {
    const [text, setText] = useState<string>("");

    useEffect(() => {
        let cancelled = false;
        fetch(`${import.meta.env.BASE_URL}${relativePath}.${extension}`)
            .then((r) => {
                const isHtml = (r.headers.get("content-type") ?? "").includes("text/html");
                return r.ok && !isHtml ? r.text() : "";
            })
            .catch(() => "")
            .then((value) => {
                if (!cancelled) setText(value);
            });
        return () => {
            cancelled = true;
        };
    }, [relativePath, extension]);

    return text;
}
