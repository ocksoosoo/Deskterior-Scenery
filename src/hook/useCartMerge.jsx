import { useEffect, useRef, useState } from "react";
import useCartStore from "../store/cartStore";

export default function useCartMerge() {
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

    try {
      if (shouldMerge) {
        await mergeLocalCartToServer();
      } else {
        await fetchCart();
      }
    } catch (error) {}

    return mountedRef.current;
  };

  return {
    isMergeModalOpen,
    requestMergeDecision,
    resolveMergeDecision,
    syncCart,
  };
}
