import { useCallback } from "react";
import {
  showSuccessToast,
  showFailToast,
} from "../components/common/ShowToast";

export default function useProductShare({ productId, productName }) {
  const handleShare = useCallback(async () => {
    if (
      productId === null ||
      productId === undefined ||
      String(productId).trim() === ""
    ) {
      showFailToast("공유할 상품 정보를 확인할 수 없습니다.");
      return;
    }

    const url = new URL(
      `/products/${encodeURIComponent(String(productId))}`,
      window.location.origin,
    ).href;
    const isTouchDevice = window.matchMedia("(pointer: coarse)").matches;

    if (isTouchDevice && typeof navigator.share === "function") {
      try {
        await navigator.share({
          title: `${productName || "상품"} | SCENERY`,
          url,
        });
        return;
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") {
          return;
        }
      }
    }

    try {
      if (!navigator.clipboard?.writeText)
        throw new Error("Clipboard API를 사용할 수 없습니다.");

      await navigator.clipboard.writeText(url);
      showSuccessToast("상품 링크가 복사되었습니다.");
    } catch {
      showFailToast("상품 링크를 복사하지 못했습니다.");
    }
  }, [productId, productName]);

  return handleShare;
}
