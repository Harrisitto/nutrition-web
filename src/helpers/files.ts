/** Tamaño legible de un fichero: "512 B", "1.2 KB", "3.4 MB" */
export const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    const kb = bytes / 1024;
    if (kb < 1024) return `${kb.toFixed(1)} KB`;
    return `${(kb / 1024).toFixed(1)} MB`;
};

/** Nombre del fichero sin la extensión: "plan semana.pdf" -> "plan semana" */
export const fileNameWithoutExtension = (fileName: string) => {
    const dot = fileName.lastIndexOf(".");
    return dot > 0 ? fileName.slice(0, dot) : fileName;
};

/** Contenido del fichero en base64, sin el prefijo "data:<tipo>;base64," */
export const fileToBase64 = (file: File) =>
    new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result).split(",")[1] ?? "");
        reader.onerror = () => reject(reader.error);
        reader.readAsDataURL(file);
    });

/** Descarga un blob como fichero en el navegador (enlace temporal con `download`) */
export const saveBlobAsFile = (blob: Blob, fileName: string) => {
    const url = URL.createObjectURL(blob);
    try {
        const link = document.createElement("a");
        link.href = url;
        link.download = fileName;
        document.body.appendChild(link);
        link.click();
        link.remove();
    } finally {
        URL.revokeObjectURL(url);
    }
};

/** Descarga un objeto como JSON con sangría */
export const saveJsonAsFile = (data: unknown, fileName: string) =>
    saveBlobAsFile(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }), fileName);
