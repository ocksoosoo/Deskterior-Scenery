import AuthForm from "../components/AuthForm";
import { login } from "../api/authApi";
import loginbanner from "../assets/login_image.webp";
import useAuthStore from "../store/UseAuthStore";
import usePageLoading from "../hook/usePageLoading";
import useCartMerge from "../hook/useCartMerge";
import Modal from "../components/common/Modal";
import { IconShoppingCart } from "@tabler/icons-react";
import { createPortal } from "react-dom";

import {
  LoginPage,
  LoginImage,
  LoginCard,
  Title,
  SignupLink,
  LoginImageWrap,
} from "../styles/LoginForm.styles";

function LoginForm() {
  const setUser = useAuthStore((state) => state.setUser);

  usePageLoading();

  // 장바구니 병합 함수
  const {
    isMergeModalOpen,
    requestMergeDecision,
    resolveMergeDecision,
    syncCart,
  } = useCartMerge();

  const handleLogin = async (data) => {
    const result = await login(data);
    const shouldMerge = await requestMergeDecision();
    if (shouldMerge === null) return false;
    localStorage.setItem("token", result.token);
    setUser(result.userInfo);
    const isLoginPageMounted = await syncCart(shouldMerge);
    return isLoginPageMounted && localStorage.getItem("token") === result.token;
  };

  return (
    <>
      <LoginPage>
        <LoginImageWrap>
          <LoginImage
            src={loginbanner}
            alt="Login banner"
            fetchPriority="high"
          />
        </LoginImageWrap>

        <LoginCard>
          <Title>Log In</Title>

          <AuthForm mode="login" onSubmit={handleLogin} />

          <SignupLink to="/signup" title="회원가입">
            Create an account
          </SignupLink>
        </LoginCard>
      </LoginPage>

      {isMergeModalOpen &&
        createPortal(
          <Modal
            title="Merge Cart?"
            description={
              "비회원 장바구니에 담긴 상품이 있습니다.\n회원 장바구니로 옮기시겠습니까?"
            }
            cancelText="건너뛰기"
            cancelTitle="장바구니 병합 건너뛰기"
            confirmText="상품 병합"
            confirmTitle="상품 병합"
            icon={<IconShoppingCart size={24} color="#C8473F" />}
            closeOnOverlayClick={false}
            onClose={() => resolveMergeDecision(false)}
            onConfirm={() => resolveMergeDecision(true)}
          />,
          document.body,
        )}
    </>
  );
}

export default LoginForm;
