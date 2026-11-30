export function getCoverImageSource(url: string) {
  try {
    const coverUrl = new URL(url);
    if (
      coverUrl.protocol === "https:" &&
      coverUrl.hostname === "i.scdn.co"
    ) {
      return url;
    }
  } catch {
    // Let the cover proxy return its standard invalid-URL response.
  }

  return `/api/cover?u=${encodeURIComponent(url)}`;
}
