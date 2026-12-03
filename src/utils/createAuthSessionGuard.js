import useAuthStore from "../store/UseAuthStore";

export function createAuthSessionGuard() {
  const initialState = useAuthStore.getState();
  const initialToken = localStorage.getItem("token");

  return () =>
    useAuthStore.getState() !== initialState ||
    localStorage.getItem("token") !== initialToken;
}
