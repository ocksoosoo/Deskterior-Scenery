import { z } from "zod";

export const NEW_PASSWORD_MIN_LENGTH = 8;
export const MIN_SPECIAL_CHAR_COUNT = 3;
export const NEW_PASSWORD_PLACEHOLDER = `영문/숫자/특수문자 포함 ${NEW_PASSWORD_MIN_LENGTH}개, 특수문자 ${MIN_SPECIAL_CHAR_COUNT}자 이상`;
export const NEW_PASSWORD_REQUIREMENT_MESSAGE = `영문/숫자/특수문자 포함 ${NEW_PASSWORD_MIN_LENGTH}개, 특수문자 (${MIN_SPECIAL_CHAR_COUNT}자 이상)`;
const SPECIAL_CHARACTER_PATTERN = /[\x21-\x2F\x3A-\x40\x5B-\x60\x7B-\x7E]/g;

const isValidNewPassword = (value) =>
  value.length >= NEW_PASSWORD_MIN_LENGTH &&
  !/[^\x21-\x7E]/.test(value) &&
  /[a-zA-Z]/.test(value) &&
  /[0-9]/.test(value) &&
  (value.match(SPECIAL_CHARACTER_PATTERN)?.length ?? 0) >=
    MIN_SPECIAL_CHAR_COUNT;

export const newPasswordSchema = z
  .string()
  .min(1, "비밀번호를 입력해주세요.")
  .refine((value) => value === "" || isValidNewPassword(value), {
    message: NEW_PASSWORD_REQUIREMENT_MESSAGE,
  });

export const loginSchema = z.object({
  id: z.string().min(1, "아이디를 입력해주세요."),
  password: z.string().min(1, "비밀번호를 입력해주세요."),
});

export const signupSchema = z.object({
  firstName: z.string().trim().min(1, "First Name을 입력해주세요."),
  lastName: z.string().trim().min(1, "Last Name을 입력해주세요."),
  id: z
    .string()
    .min(1, "아이디를 입력해주세요.")
    .min(4, "아이디는 4자 이상 입력해주세요.")
    .regex(/^[a-zA-Z0-9]+$/, "아이디는 영문과 숫자만 사용할 수 있습니다."),
  password: newPasswordSchema,
  passwordConfirm: z.string().min(1, "비밀번호를 다시 입력해주세요."),
  contact: z
    .string()
    .refine(
      (data) =>
        data === "" ||
        /^010\d{8}$/.test(data) ||
        /^010-\d{4}-\d{4}$/.test(data),
      {
        message: "알맞은 전화번호 형식으로 입력해주세요.",
      },
    ),
  address: z
    .string()
    .refine(
      (data) =>
        data === "" ||
        /(?:특별시|광역시|특별자치시|특별자치도|시|도).+(?:시|군|구).+(?:동|읍|면|리)/.test(
          data,
        ),
      {
        message: "올바른 주소 형식으로 입력해주세요.",
      },
    ),

  terms: z.boolean(),
  privacy: z.boolean(),
  marketing: z.boolean(),
});
