/** Файл, как его присылает браузер: содержимое в base64 без префикса data:. */
export type Upload = { name: string; type: string; size: number; data: string };

export const maxUploadBytes = 10 * 1024 * 1024;
/** Сколько вложений и base64 из них помещается в один запрос вместе с историей. */
export const maxUploadsPerRequest = 3;
export const maxUploadsPayload = 14 * 1024 * 1024;
export const maxRequestBytes = 16 * 1024 * 1024;
