import { useEffect, useRef, useState } from "react";
import { Navigate } from "react-router";
import useAuthStore from "../../store/UseAuthStore";
import { showFailToast } from "./ShowToast";

function ProtectedRoute({ children }) {
  const authStatus = useAuthStore((state) => state.authStatus);
  const user = useAuthStore((state) => state.user);
  const isAuthenticated = authStatus === "authenticated" && Boolean(user);
  const [wasAuthenticated, setWasAuthenticated] = useState(isAuthenticated);
  const hasShownToast = useRef(false);

  if (isAuthenticated && !wasAuthenticated) setWasAuthenticated(true);

  const shouldShowToast =
    authStatus !== "checking" && !isAuthenticated && !wasAuthenticated;

  useEffect(() => {
    if (!shouldShowToast || hasShownToast.current) return;

    hasShownToast.current = true;
    showFailToast("로그인 후 이용할 수 있습니다.");
  }, [shouldShowToast]);

  if (authStatus === "checking") return null;
  if (!isAuthenticated) {
    return <Navigate to={wasAuthenticated ? "/" : "/login"} replace />;
  }

  return children;
}

export default ProtectedRoute;
