import AuthForm from "../components/AuthForm";
import signupbanner from "../assets/SignUp_image.webp";
import { signUp } from "../api/authApi";
import usePageLoading from "../hook/usePageLoading";
import {
  SignupPage,
  SignupImageWrap,
  SignupImage,
  SignupCard,
  Title,
} from "../styles/SignupForm.styles";

function SignupForm() {
  usePageLoading();

  const handleSignUp = async (data) => {
    const result = await signUp(data);

    if (result?.success === false)
      throw new Error(result.message || "회원가입에 실패했습니다.");
  };

  return (
    <>
      <SignupPage>
        <SignupImageWrap>
          <SignupImage
            src={signupbanner}
            alt="Signup banner"
            fetchPriority="high"
          />
        </SignupImageWrap>

        <SignupCard>
          <Title>Create an account</Title>
          <AuthForm mode="signup" onSubmit={handleSignUp} />
        </SignupCard>
      </SignupPage>
    </>
  );
}

export default SignupForm;
