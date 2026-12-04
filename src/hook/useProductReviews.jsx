import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { getReviews } from "../api/reviewsApi";

function useProductReviews(id, user) {
  const [reviewState, setReviewState] = useState(null);
  const context = useMemo(() => ({ id, user }), [id, user]);
  const activeScopeRef = useRef(null);

  const loadReviews = useCallback(
    async (scope) => {
      const requestId = ++scope.requestId;

      const isCurrent = () =>
        activeScopeRef.current === scope && scope.requestId === requestId;

      try {
        const data = await getReviews(context.id);
        if (!isCurrent()) return "ignored";
        if (!Array.isArray(data?.reviews))
          throw new Error("리뷰 응답 형식 오류");

        setReviewState({
          context,
          reviews: data.reviews,
          error: false,
        });

        return "success";
      } catch {
        if (!isCurrent()) return "ignored";
        setReviewState({
          context,
          reviews: [],
          error: true,
        });
        return "error";
      }
    },
    [context],
  );

  useEffect(() => {
    const scope = {
      context,
      requestId: 0,
    };

    activeScopeRef.current = scope;
    loadReviews(scope);

    return () => {
      if (activeScopeRef.current === scope) {
        activeScopeRef.current = null;
      }
    };
  }, [context, loadReviews]);

  const reloadReviews = useCallback(() => {
    const scope = activeScopeRef.current;

    if (scope?.context !== context) return Promise.resolve("ignored");

    return loadReviews(scope);
  }, [context, loadReviews]);

  const reviewsLoaded = reviewState?.context === context;
  const reviews = reviewsLoaded ? reviewState.reviews : [];
  const reviewError = reviewsLoaded && reviewState.error;

  return {
    reviews,
    reviewsLoaded,
    reviewError,
    reloadReviews,
  };
}

export default useProductReviews;
