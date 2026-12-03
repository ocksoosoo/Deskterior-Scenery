const BASE_URL = import.meta.env.VITE_API_BASE_URL;

let unauthorizedHandler = null;

export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = handler;
}

export class ApiError extends Error {
  constructor(message, { status = null, code = null, cause } = {}) {
    super(message, { cause });
    this.name = "ApiError";
    this.status = status;
    this.code = code;
  }
}

export async function clientApi(endpoint, option = {}) {
  const { skipAuthCheck = false, ...fetchOption } = option;
  const token = localStorage.getItem("token");
  const handler = unauthorizedHandler;
  const session = !skipAuthCheck && token ? handler?.getSession() : null;
  let response;

  try {
    response = await fetch(`${BASE_URL}${endpoint}`, {
      cache: "no-store",
      ...fetchOption,
      headers: {
        "Content-Type": "application/json",
        ...(token && {
          Authorization: `Bearer ${token}`,
        }),
        ...fetchOption.headers,
      },
    });
  } catch (error) {
    if (error?.name === "AbortError" || fetchOption.signal?.aborted)
      throw error;

    throw new ApiError("서버에 연결하지 못했습니다. 다시 시도해주세요.", {
      code: "NETWORK_ERROR",
      cause: error,
    });
  }

  let result;

  try {
    result = await response.json();
  } catch (error) {
    if (error?.name === "AbortError" || fetchOption.signal?.aborted)
      throw error;
    if (response.ok) {
      throw new ApiError("서버 응답을 읽지 못했습니다.", {
        status: response.status,
        code: "INVALID_RESPONSE",
        cause: error,
      });
    }
  }

  if (!response.ok) {
    const serverMessage =
      typeof result?.message === "string" && result.message.trim()
        ? result.message
        : null;
    const message =
      response.status >= 500 && response.status <= 599
        ? "서버 오류가 발생했습니다. 다시 시도해주세요."
        : serverMessage || `요청 처리에 실패했습니다. (${response.status})`;

    if (response.status === 401 && session && handler) {
      await handler.handleUnauthorized({
        endpoint,
        method: fetchOption.method ?? "GET",
        token,
        session,
      });
    }
    throw new ApiError(message, {
      status: response.status,
    });
  }

  return result;
}
