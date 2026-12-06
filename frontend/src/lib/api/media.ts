export type MediaSelection = string | File | null;

export function mediaFormBody(
  data: Record<string, unknown>,
  media: Record<string, MediaSelection>,
) {
  const payload = { ...data };
  const form = new FormData();
  let hasFiles = false;

  for (const [field, value] of Object.entries(media)) {
    if (value instanceof File) {
      form.set(field, value);
      hasFiles = true;
    } else {
      payload[field] = value;
    }
  }

  if (!hasFiles) return payload;
  form.set("payload", JSON.stringify(payload));
  return form;
}

export function isUploadedVideo(url: string): boolean {
  return /^\/uploads\/media\/[a-f0-9-]+\.(mp4|webm)$/i.test(url);
}
