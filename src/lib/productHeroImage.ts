const PRODUCT_MEDIA_PATH = /^\/media\/migrated-images\/.+\.(?:jpe?g|png|webp)$/;

export const productHeroImageUrl = (source: string) => {
  try {
    const url = new URL(source, "https://bevory.in");
    if (url.origin !== "https://bevory.in" || url.search || !PRODUCT_MEDIA_PATH.test(url.pathname)) return source;
    url.searchParams.set("w", "960");
    return source.startsWith("/") ? `${url.pathname}${url.search}` : url.toString();
  } catch {
    return source;
  }
};
