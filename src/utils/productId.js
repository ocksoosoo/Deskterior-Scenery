export const isValidProductId = (value) => {
  if (typeof value === "number") {
    return Number.isSafeInteger(value) && value > 0;
  }

  if (typeof value !== "string") return false;

  const parsed = Number(value);

  return Number.isSafeInteger(parsed) && parsed > 0 && String(parsed) === value;
};

export const getProductIdSegment = (value) => {
  if (!isValidProductId(value)) {
    throw new Error("상품 ID가 올바르지 않습니다.");
  }

  return String(value);
};

export const getResourceIdSegment = (value, label) => {
  if (typeof value === "number") {
    if (Number.isSafeInteger(value) && value > 0) return String(value);
  } else if (
    typeof value === "string" &&
    value.length > 0 &&
    !/[^A-Za-z0-9._~-]/.test(value) &&
    value !== "." &&
    value !== ".."
  ) {
    return value;
  }

  throw new Error(`${label} ID가 올바르지 않습니다.`);
};
