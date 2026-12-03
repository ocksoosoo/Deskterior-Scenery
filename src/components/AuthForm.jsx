import { useState, useRef } from "react";
import { checkId } from "../api/authApi";
import { IconEye, IconEyeClosed, IconCircleCheck } from "@tabler/icons-react";
import { showSuccessToast, showFailToast } from "./common/ShowToast";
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

  const firstNameRef = useRef(null);
  const lastNameRef = useRef(null);
  const idRef = useRef(null);
  const passwordRef = useRef(null);
  const passwordConfirmRef = useRef(null);
  const contactRef = useRef(null);
  const addressRef = useRef(null);
  const termsRef = useRef(null);
  const privacyRef = useRef(null);
  const currentIdRef = useRef("");
  const isLoginSubmittingRef = useRef(false);

  const { terms, privacy, marketing } = formData;
  const isAllChecked = terms && privacy && marketing;

  const submitForm = async (e) => {
    e.preventDefault();

    if (mode === "login" && isLoginSubmittingRef.current) return;

    const data = { ...formData };

    if (!dataCheckForm(data)) return;

    if (mode === "signup") {
      data.firstName = data.firstName.trim();
      data.lastName = data.lastName.trim();

      if (data.contact) data.contact = formatPhoneNumber(data.contact);

      delete data.passwordConfirm;
    }

    if (mode === "login") isLoginSubmittingRef.current = true;

    try {
      const result = await onSubmit(data);

      if (mode === "login" && result === false) return;

      resetUser();

      if (mode === "login") {
        showSuccessToast("로그인되었습니다.");
        navigate("/");
      } else if (mode === "signup") {
        showSuccessToast("회원가입이 완료되었습니다.");
        navigate("/login");
      }
    } catch (error) {
      setMessage(error.message);
      setShakingButton(true);
    } finally {
      if (mode === "login") isLoginSubmittingRef.current = false;
    }
  };

  const handleChange = (e) => {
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
      currentIdRef.current = value;
      setIdCheck("");
      setSuccessMessage("");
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
    const id = formData.id;

    if (!id) {
      setFieldErrors((errors) => ({
        ...errors,
        id: "아이디를 입력해주세요.",
      }));

      idRef.current?.focus();
      setIdShakingButton(true);

      return;
    }

    try {
      const result = await checkId(id);

      if (currentIdRef.current !== id) {
        setMessage("서버 응답이 오기 전 확인할 아이디와 다릅니다.");
        return;
      }

      if (!result.success) {
        setIdCheck("");
        setSuccessMessage("");
        setMessage(result.message || "아이디 중복 확인에 실패했습니다.");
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
      if (currentIdRef.current !== id) {
        return;
      }

      setIdCheck("");
      setSuccessMessage("");
      setMessage(error.message || "아이디 중복 확인에 실패했습니다.");
      setIdShakingButton(true);
    }
  };

  const formatPhoneNumber = (phone) => {
    const numbers = phone.replace(/\D/g, "");

    if (numbers.length !== 11) return phone;

    return `${numbers.slice(0, 3)}-${numbers.slice(3, 7)}-${numbers.slice(7)}`;
  };

  const showError = (errorMessage, ref) => {
    setMessage(errorMessage);
    setShakingButton(true);
    ref?.current?.focus();
  };

  const resetUser = () => {
    setFormData({ ...inputForm });
    currentIdRef.current = "";
    setIdCheck("");
    clearMessage();
  };

  const handleAllCheck = (e) => {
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
              autoFocus={mode === "login"}
            />

            {mode === "signup" && (
              <IdCheckButton
                className={idShakingButton ? "shake" : ""}
                type="button"
                onAnimationEnd={() => setIdShakingButton(false)}
                onClick={handleIdCheck}
              >
                중복 확인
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
              />
              [필수] 개인정보 수집 및 이용 동의
            </label>

            <label>
              <ItemCheckbox
                name="marketing"
                type="checkbox"
                checked={marketing}
                onChange={handleChange}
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
          onAnimationEnd={() => setShakingButton(false)}
        >
          {mode === "signup" ? "Sign Up" : "Log in"}
        </Button>
      </Form>
    </>
  );
}

export default AuthForm;
