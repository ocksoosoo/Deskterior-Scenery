import { clientApi } from "./clientApi";

export async function signUp(data) {
  return clientApi("/auth/signup", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export function checkId(id) {
  return clientApi("/auth/check-id", {
    method: "POST",
    body: JSON.stringify({
      id,
    }),
  });
}

export async function login(data) {
  const result = await clientApi("/auth/login", {
    method: "POST",
    body: JSON.stringify({
      id: data.id,
      password: data.password,
    }),
  });

  if (result?.success === false)
    throw new Error(result.message || "로그인에 실패했습니다.");

  if (
    typeof result?.token !== "string" ||
    !result.token ||
    /\s/.test(result.token) ||
    !result.userInfo ||
    typeof result.userInfo !== "object" ||
    Array.isArray(result.userInfo)
  ) {
    throw new Error("로그인 응답이 올바르지 않습니다.");
  }

  return result;
}

export function logout() {
  return clientApi("/auth/logout", {
    method: "POST",
  });
}

export function getMe() {
  return clientApi("/auth/me");
}

export function updateMe(data) {
  return clientApi("/auth/me", {
    method: "PATCH",
    body: JSON.stringify(data),
  });
}

export function updatePassword(data) {
  return clientApi("/auth/password", {
    method: "PATCH",
    body: JSON.stringify(data),
  });
}

export function deleteMe() {
  return clientApi("/auth/me", {
    method: "DELETE",
  });
}
