const IMAGE_HOST = "i.ibb.co";
const PROXY_HOST = "wsrv.nl";
const PROXY_PARAMS = new Set(["url", "w", "q", "output"]);

const parseHttpsUrl = (value) => {
  if (typeof value !== "string" || !/^https:\/\//i.test(value)) return null;
  if (/\s|\\/u.test(value)) return null;
  if (
    [...value].some(
      (char) => char.charCodeAt(0) < 32 || char.charCodeAt(0) === 127,
    )
  )
    return null;

  try {
    const url = new URL(value);

    if (url.protocol !== "https:" || url.username || url.password || url.port)
      return null;
    return url;
  } catch {
    return null;
  }
};

const isValidProxyUrl = (url) => {
  if (url.pathname !== "/" || url.hash) return false;

  for (const key of url.searchParams.keys()) {
    if (!PROXY_PARAMS.has(key) || url.searchParams.getAll(key).length !== 1)
      return false;
  }

  const source = url.searchParams.get("url");

  if (!source) return false;

  const original = parseHttpsUrl(
    source.startsWith(`${IMAGE_HOST}/`) ? `https://${source}` : source,
  );

  if (original?.hostname !== IMAGE_HOST) return false;

  const width = url.searchParams.get("w");
  const quality = url.searchParams.get("q");
  const output = url.searchParams.get("output");

  if (
    width !== null &&
    (!/^\d+$/.test(width) || Number(width) < 1 || Number(width) > 4096)
  )
    return false;

  if (
    quality !== null &&
    (!/^\d+$/.test(quality) || Number(quality) < 1 || Number(quality) > 100)
  )
    return false;

  if (output !== null && output !== "webp") return false;

  return true;
};

export const getSafeImageUrl = (value) => {
  const url = parseHttpsUrl(value);

  if (!url) return undefined;
  if (url.hostname === IMAGE_HOST) return url.href;
  if (url.hostname === PROXY_HOST && isValidProxyUrl(url)) return url.href;

  return undefined;
};
