const BASE_URL = import.meta.env.VITE_API_BASE_URL;

export class ApiError extends Error {
  constructor(message, { status = null, code = "HTTP_ERROR", cause } = {}) {
    super(message, { cause });
    this.name = "ApiError";
    this.status = status;
    this.code = code;
  }
}

function getHttpError(status, result) {
  const serverMessage =
    typeof result?.message === "string" && result.message.trim()
      ? result.message
      : null;

  if (status >= 500 && status <= 599) {
    return new ApiError("서버 오류가 발생했습니다. 다시 시도해주세요.", {
      status,
      code: "SERVER_ERROR",
    });
  }

  const errors = {
    400: ["BAD_REQUEST", "잘못된 요청입니다."],
    401: ["UNAUTHORIZED", "인증에 실패했습니다."],
    403: ["FORBIDDEN", "접근 권한이 없습니다."],
    404: ["NOT_FOUND", "요청한 정보를 찾을 수 없습니다."],
    429: [
      "TOO_MANY_REQUESTS",
      "요청이 너무 많습니다. 잠시 후 다시 시도해주세요.",
    ],
  };

  const [code, message] = errors[status] ?? [
    "HTTP_ERROR",
    `API Error : ${status}`,
  ];

  return new ApiError(serverMessage || message, { status, code });
}

export async function clientApi(endpoint, option = {}) {
  const token = localStorage.getItem("token");
  let response;

  try {
    response = await fetch(`${BASE_URL}${endpoint}`, {
      // 로그인 여부에 따라 같은 URL이어도 응답이 달라질 수 있어서, 브라우저가
      // 예전(다른 로그인 상태의) 응답을 재사용(304)하지 않게 캐시를 아예 안 쓴다.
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

  if (!response.ok) throw getHttpError(response.status, result);

  return result;
}
