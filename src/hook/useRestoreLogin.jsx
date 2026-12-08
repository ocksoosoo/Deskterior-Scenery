import { useEffect } from "react";
import { getMe } from "../api/authApi";
import useAuthStore from "../store/UseAuthStore";
import { clearAuthSession } from "../utils/clearAuthSession";

let pendingRestore = null;

function getRestoreRequest(token, initialState) {
  if (
    pendingRestore?.token === token &&
    pendingRestore.initialState === initialState
  ) {
    return pendingRestore.promise;
  }

  const promise = getMe();
  const request = { token, initialState, promise };
  pendingRestore = request;

  const finish = () => {
    if (pendingRestore === request) pendingRestore = null;
  };
  promise.then(finish, finish);
  return promise;
}

function useRestoreLogin() {
  const authStatus = useAuthStore((state) => state.authStatus);

  useEffect(() => {
    const handleStorage = (event) => {
      if (event.storageArea !== window.localStorage) return;
      if (event.key === "token" || event.key === null) window.location.reload();
    };
    window.addEventListener("storage", handleStorage);

    return () => {
      window.removeEventListener("storage", handleStorage);
    };
  }, []);

  useEffect(() => {
    if (authStatus !== "checking") return;

    let ignore = false;
    const initialState = useAuthStore.getState();
    if (initialState.authStatus !== "checking") return;
    const token = localStorage.getItem("token");
    const isCurrent = () =>
      !ignore &&
      useAuthStore.getState() === initialState &&
      localStorage.getItem("token") === token;
    const restoreLogin = async () => {
      if (!token) {
        clearAuthSession();
        return;
      }

      try {
        const result = await getRestoreRequest(token, initialState);

        if (!isCurrent()) return;
        if (result?.success === false || !result?.userInfo)
          throw new Error("사용자 정보를 불러오지 못했습니다.");

        initialState.setUser(result.userInfo);
      } catch (error) {
        if (!isCurrent()) return;
        if (error?.status === 401) {
          clearAuthSession();
          return;
        }

        initialState.setRestoreError(
          error?.code === "NETWORK_ERROR"
            ? "서버에 연결하지 못했습니다. 다시 시도해주세요."
            : "잠시 후 다시 시도해주세요.",
        );
      }
    };
    restoreLogin();
    return () => {
      ignore = true;
    };
  }, [authStatus]);
}

export default useRestoreLogin;
