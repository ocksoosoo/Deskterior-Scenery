import { useState, useRef } from "react";
import { checkId } from "../api/authApi";
import { IconEye, IconEyeClosed, IconCircleCheck } from "@tabler/icons-react";
import { showSuccessToast } from "./common/ShowToast";
import useRequestLock from "../hook/useRequestLock";
import {
  loginSchema,
  signupSchema,
  NEW_PASSWORD_PLACEHOLDER,
} from "../schema/AuthSchema";
import useToggle from "../hook/useToggle";
import { useNavigate } from "react-router";
import {
  Form,
  Label,
  Input,
  Button,
  InputIdGroup,
  IdCheckButton,
  NameGroup,
  AllTerms,
  TermsGroup,
  ItemCheckbox,
  SuccessMessage,
  ErrorMessage,
  ErrorIcon,
  Required,
  PasswordGroup,
  PasswordHidenButton,
} from "../styles/AuthForm.styles";

const inputForm = {
  firstName: "",
  lastName: "",
  id: "",
  password: "",
  passwordConfirm: "",
  contact: "",
  address: "",
  terms: false,
  privacy: false,
  marketing: false,
};

function AuthForm({ mode, onSubmit }) {
  const [formData, setFormData] = useState(inputForm);
  const [idCheck, setIdCheck] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [message, setMessage] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [showPassword, togglePassword] = useToggle();
  const [showPasswordConfirm, togglePasswordConfirm] = useToggle();
  const [shakingButton, setShakingButton] = useState(false);
  const [idShakingButton, setIdShakingButton] = useState(false);
  const navigate = useNavigate();

  const { pendingAction, startRequest } = useRequestLock();
  const isSubmitting = pendingAction === "submit";
  const isCheckingId = pendingAction === "checkId";
  const isBusy = pendingAction !== null;

  const firstNameRef = useRef(null);
  const lastNameRef = useRef(null);
  const idRef = useRef(null);
  const passwordRef = useRef(null);
  const passwordConfirmRef = useRef(null);
  const contactRef = useRef(null);
  const addressRef = useRef(null);
  const termsRef = useRef(null);
  const privacyRef = useRef(null);
  const idRevisionRef = useRef(0);

  const { terms, privacy, marketing } = formData;
  const isAllChecked = terms && privacy && marketing;

  const submitForm = async (e) => {
    e.preventDefault();

    if (isBusy) return;
    const data = { ...formData };

    if (!dataCheckForm(data)) return;

    if (mode === "signup") {
      data.firstName = data.firstName.trim();
      data.lastName = data.lastName.trim();
      if (data.contact) data.contact = formatPhoneNumber(data.contact);
      delete data.passwordConfirm;
    }

    const request = startRequest("submit");
    if (!request) return;

    try {
      setMessage("");
      const result = await onSubmit(data);
      if (!request.isCurrent() || result === false) return;

      resetUser();

      if (mode === "login") {
        showSuccessToast("로그인되었습니다.");
        navigate("/");
      } else if (mode === "signup") {
        showSuccessToast("회원가입이 완료되었습니다.");
        navigate("/login");
      }
    } catch (error) {
      if (!request.isCurrent()) return;
      setMessage(error.message || "요청 처리에 실패했습니다.");
      setShakingButton(true);
    } finally {
      request.finish();
    }
  };

  const handleChange = (e) => {
    if (isSubmitting) return;

    const { name, value, type, checked } = e.target;

    setFormData((data) => ({
      ...data,
      [name]: type === "checkbox" ? checked : value,
    }));
    setFieldErrors((errors) => ({
      ...errors,
      [name]: "",
      ...((name === "terms" || name === "privacy") && {
        agreement: "",
      }),
    }));

    setShakingButton(false);

    if (name === "id") {
      idRevisionRef.current += 1;
      setIdCheck("");
      setSuccessMessage("");
      setMessage("");
    }
  };

  const dataCheckForm = (data) => {
    const zodCheck = mode === "signup" ? signupSchema : loginSchema;
    const result = zodCheck.safeParse(data);
    const errors = {};

    if (!result.success) {
      result.error.issues.forEach((issue) => {
        const field = issue.path[0];

        if (!errors[field]) errors[field] = issue.message;
      });
    }

    if (mode === "signup") {
      if (!errors.id && idCheck !== data.id)
        errors.id = "아이디 중복 확인을 해주세요.";

      if (!errors.passwordConfirm && data.password !== data.passwordConfirm) {
        errors.passwordConfirm = "비밀번호가 일치하지 않습니다.";
      }

      if (!data.terms || !data.privacy)
        errors.agreement = "필수 약관에 동의해 주세요.";
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      setShakingButton(true);

      const refs = {
        firstName: firstNameRef,
        lastName: lastNameRef,
        id: idRef,
        password: passwordRef,
        passwordConfirm: passwordConfirmRef,
        contact: contactRef,
        address: addressRef,
      };

      const firstField = Object.keys(errors)[0];

      if (firstField === "agreement") {
        (!data.terms ? termsRef : privacyRef).current?.focus();
      } else {
        refs[firstField]?.current?.focus();
      }
      return false;
    }
    return true;
  };

  const handleIdCheck = async () => {
    if (mode !== "signup" || isBusy) return;

    const id = formData.id;
    const validation = signupSchema.shape.id.safeParse(id);

    if (!validation.success) {
      setIdCheck("");
      setSuccessMessage("");
      setFieldErrors((errors) => ({
        ...errors,
        id: validation.error.issues[0].message,
      }));
      idRef.current?.focus();
      setIdShakingButton(true);
      return;
    }

    const request = startRequest("checkId");
    if (!request) return;
    const revision = idRevisionRef.current;
    const isCurrent = () =>
      request.isCurrent() && revision === idRevisionRef.current;

    try {
      setIdCheck("");
      setSuccessMessage("");
      setMessage("");
      setFieldErrors((errors) => ({
        ...errors,
        id: "",
      }));

      const result = await checkId(id);

      if (!isCurrent()) return;
      if (!result?.success) {
        setMessage(result?.message || "아이디 중복 확인에 실패했습니다.");

        setIdShakingButton(true);
        return;
      }
      setIdCheck(id);
      setFieldErrors((errors) => ({
        ...errors,
        id: "",
      }));
      setSuccessMessage("사용 가능한 ID입니다!");
    } catch (error) {
      if (!isCurrent()) return;

      setIdCheck("");
      setSuccessMessage("");
      setMessage(error.message || "아이디 중복 확인에 실패했습니다.");
      setIdShakingButton(true);
    } finally {
      request.finish();
    }
  };

  const formatPhoneNumber = (phone) => {
    const numbers = phone.replace(/\D/g, "");

    if (numbers.length !== 11) return phone;

    return `${numbers.slice(0, 3)}-${numbers.slice(3, 7)}-${numbers.slice(7)}`;
  };

  const resetUser = () => {
    setFormData({ ...inputForm });
    idRevisionRef.current += 1;
    setIdCheck("");
    clearMessage();
  };

  const handleAllCheck = (e) => {
    if (isSubmitting) return;

    const checked = e.target.checked;

    setFormData((data) => ({
      ...data,
      terms: checked,
      privacy: checked,
      marketing: checked,
    }));

    clearMessage();
  };

  const clearMessage = () => {
    setSuccessMessage("");
    setMessage("");
  };

  return (
    <>
      <Form onSubmit={submitForm}>
        {mode === "signup" && (
          <NameGroup>
            <Label>
              <span>
                First Name <Required>*</Required>
              </span>
              <Input
                ref={firstNameRef}
                name="firstName"
                type="text"
                placeholder="길동"
                value={formData.firstName}
                onChange={handleChange}
                disabled={isSubmitting}
                autoFocus
              />
              <ErrorMessage $visible={!!fieldErrors.firstName} $firstName>
                {fieldErrors.firstName && (
                  <>
                    <ErrorIcon />
                    <span>{fieldErrors.firstName}</span>
                  </>
                )}
              </ErrorMessage>
            </Label>

            <Label>
              <span>
                Last Name <Required>*</Required>
              </span>
              <Input
                ref={lastNameRef}
                name="lastName"
                type="text"
                placeholder="홍"
                value={formData.lastName}
                onChange={handleChange}
                disabled={isSubmitting}
              />
              <ErrorMessage $visible={!!fieldErrors.lastName}>
                {fieldErrors.lastName && (
                  <>
                    <ErrorIcon />
                    <span>{fieldErrors.lastName}</span>
                  </>
                )}
              </ErrorMessage>
            </Label>
          </NameGroup>
        )}

        <Label>
          <span>ID {mode === "signup" && <Required>*</Required>}</span>
          <InputIdGroup>
            <Input
              className="id-input"
              ref={idRef}
              name="id"
              type="text"
              autoComplete="username"
              placeholder={
                mode === "signup" ? "특수문자와 한글을 제외한 4자 이상" : ""
              }
              value={formData.id}
              onChange={handleChange}
              disabled={isSubmitting}
              autoFocus={mode === "login"}
            />

            {mode === "signup" && (
              <IdCheckButton
                className={idShakingButton ? "shake" : ""}
                type="button"
                disabled={isBusy}
                aria-busy={isCheckingId}
                onAnimationEnd={() => setIdShakingButton(false)}
                onClick={handleIdCheck}
              >
                {isCheckingId ? "확인 중" : "중복 확인"}
              </IdCheckButton>
            )}
          </InputIdGroup>
          {fieldErrors.id ? (
            <ErrorMessage $visible>
              <ErrorIcon />
              <span>{fieldErrors.id}</span>
            </ErrorMessage>
          ) : (
            <SuccessMessage $visible={!!successMessage}>
              {successMessage && (
                <>
                  <IconCircleCheck size={20} />
                  <span>{successMessage}</span>
                </>
              )}
            </SuccessMessage>
          )}
        </Label>

        <Label>
          <span>Password {mode === "signup" && <Required>*</Required>}</span>
          <PasswordGroup>
            <Input
              ref={passwordRef}
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete={
                mode === "signup" ? "new-password" : "current-password"
              }
              placeholder={mode === "signup" ? NEW_PASSWORD_PLACEHOLDER : ""}
              value={formData.password}
              onChange={handleChange}
              disabled={isSubmitting}
            />

            <PasswordHidenButton
              type="button"
              onClick={togglePassword}
              aria-label={showPassword ? "비밀번호 숨기기" : "비밀번호 보기"}
              title={showPassword ? "비밀번호 숨기기" : "비밀번호 보기"}
            >
              {showPassword ? (
                <IconEyeClosed size={25} />
              ) : (
                <IconEye size={25} />
              )}
            </PasswordHidenButton>
          </PasswordGroup>
          <ErrorMessage
            className="password-error"
            $visible={!!fieldErrors.password}
          >
            {fieldErrors.password && (
              <>
                <ErrorIcon />
                <span>{fieldErrors.password}</span>
              </>
            )}
          </ErrorMessage>
        </Label>

        {mode === "signup" && (
          <Label>
            <span>
              Password Confirm <Required>*</Required>
            </span>
            <PasswordGroup>
              <Input
                ref={passwordConfirmRef}
                name="passwordConfirm"
                type={showPasswordConfirm ? "text" : "password"}
                autoComplete="new-password"
                placeholder="비밀번호 재확인"
                value={formData.passwordConfirm}
                onChange={handleChange}
                disabled={isSubmitting}
              />

              <PasswordHidenButton
                type="button"
                onClick={togglePasswordConfirm}
                aria-label={
                  showPasswordConfirm
                    ? "비밀번호 재확인 숨기기"
                    : "비밀번호 재확인 보기"
                }
                title={
                  showPasswordConfirm
                    ? "비밀번호 재확인 숨기기"
                    : "비밀번호 재확인 보기"
                }
              >
                {showPasswordConfirm ? (
                  <IconEyeClosed size={25} />
                ) : (
                  <IconEye size={25} />
                )}
              </PasswordHidenButton>
            </PasswordGroup>
            <ErrorMessage $visible={!!fieldErrors.passwordConfirm}>
              {fieldErrors.passwordConfirm && (
                <>
                  <ErrorIcon />
                  <span>{fieldErrors.passwordConfirm}</span>
                </>
              )}
            </ErrorMessage>
          </Label>
        )}

        {mode === "signup" && (
          <>
            <Label>
              Contact
              <Input
                ref={contactRef}
                name="contact"
                type="tel"
                placeholder="010-0000-0000"
                value={formData.contact}
                onChange={handleChange}
                disabled={isSubmitting}
                onBlur={() => {
                  setFormData((data) => ({
                    ...data,
                    contact: formatPhoneNumber(data.contact),
                  }));
                }}
              />
              <ErrorMessage $visible={!!fieldErrors.contact}>
                {fieldErrors.contact && (
                  <>
                    <ErrorIcon />
                    <span>{fieldErrors.contact}</span>
                  </>
                )}
              </ErrorMessage>
            </Label>

            <Label>
              Address
              <Input
                ref={addressRef}
                name="address"
                type="text"
                placeholder="주소"
                value={formData.address}
                onChange={handleChange}
                disabled={isSubmitting}
              />
              <ErrorMessage $visible={!!fieldErrors.address}>
                {fieldErrors.address && (
                  <>
                    <ErrorIcon />
                    <span>{fieldErrors.address}</span>
                  </>
                )}
              </ErrorMessage>
            </Label>
          </>
        )}

        {mode === "signup" && (
          <TermsGroup>
            <p>약관 동의</p>

            <AllTerms>
              <label>
                <ItemCheckbox
                  type="checkbox"
                  checked={isAllChecked}
                  onChange={handleAllCheck}
                  disabled={isSubmitting}
                />
                전체 동의
              </label>
            </AllTerms>

            <label>
              <ItemCheckbox
                ref={termsRef}
                name="terms"
                type="checkbox"
                checked={terms}
                onChange={handleChange}
                disabled={isSubmitting}
              />
              [필수] 이용약관 동의
            </label>

            <label>
              <ItemCheckbox
                ref={privacyRef}
                name="privacy"
                type="checkbox"
                checked={privacy}
                onChange={handleChange}
                disabled={isSubmitting}
              />
              [필수] 개인정보 수집 및 이용 동의
            </label>

            <label>
              <ItemCheckbox
                name="marketing"
                type="checkbox"
                checked={marketing}
                onChange={handleChange}
                disabled={isSubmitting}
              />
              [선택] 마케팅 정보 수신 동의
            </label>
            <ErrorMessage $visible={!!fieldErrors.agreement}>
              {fieldErrors.agreement && (
                <>
                  <ErrorIcon />
                  <span>{fieldErrors.agreement}</span>
                </>
              )}
            </ErrorMessage>
          </TermsGroup>
        )}
        {message && (
          <ErrorMessage $visible>
            <ErrorIcon />
            <span>{message}</span>
          </ErrorMessage>
        )}

        <Button
          className={shakingButton ? "shake" : ""}
          type="submit"
          title={mode === "signup" ? "회원가입" : "로그인"}
          disabled={isBusy}
          aria-busy={isSubmitting}
          onAnimationEnd={() => setShakingButton(false)}
        >
          {isSubmitting
            ? "처리 중..."
            : mode === "signup"
              ? "Sign Up"
              : "Log in"}
        </Button>
      </Form>
    </>
  );
}

export default AuthForm;
