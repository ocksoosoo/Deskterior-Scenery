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
