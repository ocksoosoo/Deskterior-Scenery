import { useEffect, useRef, useState } from "react";
import useCartStore from "../store/cartStore";
import { showFailToast } from "../components/common/ShowToast";
import { createAuthSessionGuard } from "../utils/createAuthSessionGuard";

function useCartMerge() {
  const mergeLocalCartToServer = useCartStore(
    (state) => state.mergeLocalCartToServer,
  );
  const fetchCart = useCartStore((state) => state.fetchCart);
  const [isMergeModalOpen, setIsMergeModalOpen] = useState(false);
  const mountedRef = useRef(false);
  const mergeDecisionRef = useRef(null);

  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;

      const resolve = mergeDecisionRef.current;
      mergeDecisionRef.current = null;
      resolve?.(null);
    };
  }, []);

  const requestMergeDecision = async () => {
    if (!mountedRef.current) return null;

    const hasGuestItems = useCartStore.getState().guestCartItems.length > 0;

    if (!hasGuestItems) return false;

    return new Promise((resolve) => {
      mergeDecisionRef.current = resolve;
      setIsMergeModalOpen(true);
    });
  };

  const resolveMergeDecision = (shouldMerge) => {
    const resolve = mergeDecisionRef.current;

    if (!resolve) return;

    mergeDecisionRef.current = null;
    setIsMergeModalOpen(false);
    resolve(shouldMerge);
  };

  const syncCart = async (shouldMerge) => {
    if (!mountedRef.current) return false;

    const isSessionChanged = createAuthSessionGuard();
    const isCurrent = () => mountedRef.current && !isSessionChanged();

    try {
      if (shouldMerge) {
        const result = await mergeLocalCartToServer();

        if (!isCurrent()) return false;
        if (result?.failedCount > 0)
          showFailToast(
            `${result.failedCount}개의 상품을 장바구니로 옮기지 못했습니다.`,
          );
      } else {
        await fetchCart();
      }

      if (!isCurrent()) return false;
      if (useCartStore.getState().cartFetchError)
        showFailToast("장바구니를 불러오지 못했습니다.");
    } catch {
      if (!isCurrent()) return false;

      showFailToast(
        shouldMerge
          ? "장바구니 병합 중 오류가 발생했습니다."
          : "장바구니를 불러오지 못했습니다.",
      );
    }

    return isCurrent();
  };

  return {
    isMergeModalOpen,
    requestMergeDecision,
    resolveMergeDecision,
    syncCart,
  };
}

export default useCartMerge;
