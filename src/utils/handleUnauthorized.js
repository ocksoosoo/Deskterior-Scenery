import { clientApi, setUnauthorizedHandler } from "../api/clientApi";
import useAuthStore from "../store/UseAuthStore";
import { clearAuthSession } from "./clearAuthSession";
import { showFailToast } from "../components/common/ShowToast";

let pendingCheck = null;

const excludedEndpoints = new Set([
  "/auth/login",
  "/auth/signup",
  "/auth/check-id",
  "/auth/logout",
]);

function getSession() {
  const state = useAuthStore.getState();

  return state.authStatus === "authenticated" && state.user ? state : null;
}

function isCurrentSession({ token, session }) {
  return (
    localStorage.getItem("token") === token &&
    useAuthStore.getState() === session
  );
}

function invalidateSession(request) {
  if (!isCurrentSession(request)) return;
  clearAuthSession();
  showFailToast("로그인 세션이 종료되었습니다.");
}

async function verifySession(request) {
  try {
    await clientApi("/auth/me", {
      skipAuthCheck: true,
      signal: AbortSignal.timeout(8000),
    });
  } catch (error) {
    if (error?.status === 401) {
      invalidateSession(request);
    }
  }
}

async function handleUnauthorized(request) {
  const { endpoint, method, token, session } = request;
  const path = endpoint.split("?")[0];

  if (excludedEndpoints.has(path) || !isCurrentSession(request)) return;
  if (path === "/auth/me" && method.toUpperCase() === "GET") {
    invalidateSession(request);
    return;
  }
  if (pendingCheck?.token === token && pendingCheck.session === session) {
    return pendingCheck.promise;
  }

  const promise = verifySession(request);
  const check = { token, session, promise };

  pendingCheck = check;

  const finish = () => {
    if (pendingCheck === check) pendingCheck = null;
  };

  promise.then(finish, finish);

  return promise;
}

export function initializeAuthSessionHandler() {
  setUnauthorizedHandler({
    getSession,
    handleUnauthorized,
  });
}
