import styled from "@emotion/styled";
import useAuthStore from "../../store/UseAuthStore";
import { clearAuthSession } from "../../utils/clearAuthSession";
import { LoadingBox, LoadingText } from "../../styles/Loading.styles";

const ErrorBox = styled(LoadingBox)(({ theme }) => ({
  padding: theme.spacing.md,
  textAlign: "center",
  backgroundColor: theme.colors.background,
}));

const ErrorTitle = styled.h2(({ theme }) => ({
  margin: 0,
  color: theme.colors.textMain,
  fontSize: theme.fontSize.lg,
  fontWeight: theme.fontWeight.semiBold,
}));

const RetryButton = styled.button(({ theme }) => ({
  width: "190px",
  padding: theme.spacing.sm,
  backgroundColor: theme.colors.textMain,
  color: theme.colors.cards,
  border: "none",
  borderRadius: theme.radius.sm,
  cursor: "pointer",
}));

const GuestButton = styled.button(({ theme }) => ({
  color: theme.colors.secondText,
  background: "transparent",
  border: "none",
  padding: theme.spacing.xs,
  cursor: "pointer",
}));

function AuthRestoreError({ message }) {
  const retryRestoreLogin = useAuthStore((state) => state.retryRestoreLogin);

  return (
    <ErrorBox>
      <ErrorTitle>로그인 상태를 확인하지 못했습니다.</ErrorTitle>
      <LoadingText role="alert">{message}</LoadingText>
      <RetryButton type="button" onClick={retryRestoreLogin}>
        다시 시도
      </RetryButton>
      <GuestButton type="button" onClick={clearAuthSession}>
        비회원으로 계속하기
      </GuestButton>
    </ErrorBox>
  );
}

export default AuthRestoreError;
