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
  useEffect(() => {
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
        clearAuthSession();
      }
    };

    restoreLogin();

    return () => {
      ignore = true;
    };
  }, []);
}

export default useRestoreLogin;
