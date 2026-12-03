const BASE_URL = import.meta.env.VITE_API_BASE_URL;

export class ApiError extends Error {
  constructor(message, { status = null, code = null, cause } = {}) {
    super(message, { cause });
    this.name = "ApiError";
    this.status = status;
    this.code = code;
  }
}

export async function clientApi(endpoint, option = {}) {
  const token = localStorage.getItem("token");
  let response;

  try {
    response = await fetch(`${BASE_URL}${endpoint}`, {
      cache: "no-store",
      ...option,
      headers: {
        "Content-Type": "application/json",
        ...(token && {
          Authorization: `Bearer ${token}`,
        }),
        ...option.headers,
      },
    });
  } catch (error) {
    if (error?.name === "AbortError" || option.signal?.aborted) throw error;

    throw new ApiError("서버에 연결하지 못했습니다. 다시 시도해주세요.", {
      code: "NETWORK_ERROR",
      cause: error,
    });
  }

  let result;

  try {
    result = await response.json();
  } catch (error) {
    if (error?.name === "AbortError" || option.signal?.aborted) throw error;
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
    throw new ApiError(message, {
      status: response.status,
    });
  }

  return result;
}
