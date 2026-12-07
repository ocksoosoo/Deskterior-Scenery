import { getSafeImageUrl } from "./safeImageUrl";

export const toResizedImageUrl = (url, width = 100) => {
  const safeUrl = getSafeImageUrl(url);

  if (!safeUrl) return undefined;

  const parsedUrl = new URL(safeUrl);

  if (parsedUrl.hostname === "wsrv.nl") return safeUrl;

  const cleanUrl = safeUrl.replace(/^https:\/\//, "");

  const safeWidth =
    Number.isInteger(width) && width >= 1 && width <= 4096 ? width : 100;

  return `https://wsrv.nl/?url=${encodeURIComponent(cleanUrl)}&w=${safeWidth}&q=80&output=webp`;
};
