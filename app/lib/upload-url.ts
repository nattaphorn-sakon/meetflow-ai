export function servedUploadUrl(url: string): string {
  return url.startsWith("/uploads/")
    ? `/api/files/${url.slice("/uploads/".length)}`
    : url;
}
