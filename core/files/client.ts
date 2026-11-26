import { maxUploadBytes, type Upload } from "./shared";

export type PreparedUpload = { upload: Upload; preview?: string };
export type PrepareError = "size" | "image" | "read";

const maxImageSide = 2048;

function readDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

function base64Of(dataUrl: string) {
  return dataUrl.slice(dataUrl.indexOf(",") + 1);
}

/** Любое изображение, которое умеет открыть браузер, — в JPEG не больше 2048 px с учётом EXIF-поворота. */
async function toJpeg(file: File): Promise<Blob | null> {
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    if (!image.naturalWidth || !image.naturalHeight) return null;
    const scale = Math.min(1, maxImageSide / Math.max(image.naturalWidth, image.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    const context = canvas.getContext("2d");
    if (!context) return null;
    context.fillStyle = "#fff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    return await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.85));
  } catch {
    return null;
  } finally {
    URL.revokeObjectURL(url);
  }
}

/**
 * Готовит файл к отправке. Изображения пережимаются в JPEG; если браузер не смог открыть картинку,
 * выбранную как «файл», она уходит как есть и разбирается на сервере.
 */
export async function prepareUpload(file: File, mode: "image" | "file"): Promise<PreparedUpload | PrepareError> {
  if (file.size === 0) return "read";

  if (mode === "image" || file.type.startsWith("image/")) {
    const jpeg = await toJpeg(file);
    if (jpeg && jpeg.size <= maxUploadBytes) {
      const dataUrl = await readDataUrl(jpeg);
      const name = `${file.name.replace(/\.[^.]*$/, "") || "image"}.jpg`;
      return { upload: { name, type: "image/jpeg", size: jpeg.size, data: base64Of(dataUrl) }, preview: dataUrl };
    }
    if (mode === "image") return jpeg ? "size" : "image";
  }

  if (file.size > maxUploadBytes) return "size";
  try {
    const dataUrl = await readDataUrl(file);
    const type = file.type || "application/octet-stream";
    return { upload: { name: file.name, type, size: file.size, data: base64Of(dataUrl) } };
  } catch {
    return "read";
  }
}
