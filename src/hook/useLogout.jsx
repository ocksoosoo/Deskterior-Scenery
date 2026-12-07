import { useNavigate } from "react-router";
import { logout } from "../api/authApi";
import { clearAuthSession } from "../utils/clearAuthSession";
import { createAuthSessionGuard } from "../utils/createAuthSessionGuard";
import {
  showSuccessToast,
  showFailToast,
} from "../components/common/ShowToast";

let isLoggingOut = false;

function useLogout() {
  const navigate = useNavigate();
  const handleLogout = async () => {
    if (isLoggingOut) return;

    isLoggingOut = true;

    try {
      const isSessionChanged = createAuthSessionGuard();
      let serverLogoutFailed = false;

      try {
        const result = await logout();
        serverLogoutFailed = result?.success === false;
      } catch {
        serverLogoutFailed = true;
      }

      if (isSessionChanged()) return;
      clearAuthSession();

      if (serverLogoutFailed) showFailToast("이 기기에서만 로그아웃됨.");
      else showSuccessToast("로그아웃되었습니다.");
      navigate("/");
    } finally {
      isLoggingOut = false;
    }
  };

  return handleLogout;
}

export default useLogout;
