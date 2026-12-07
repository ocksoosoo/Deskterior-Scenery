import { useEffect } from "react";

function useReviewHashScroll({ hash, isCurrentProduct, reviewsLoaded }) {
  useEffect(() => {
    if (hash !== "#review" || !isCurrentProduct || !reviewsLoaded) return;

    let settleTimer;
    let scrolled = false;
    let cancelled = false;

    const scrollToHash = () => {
      if (cancelled || scrolled) return;

      const target = document.getElementById("review");

      if (!target) return;

      scrolled = true;
      observer.disconnect();
      target.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    };

    const scheduleScroll = () => {
      if (cancelled || scrolled) return;
      clearTimeout(settleTimer);
      settleTimer = setTimeout(scrollToHash, 150);
    };

    const observer = new ResizeObserver(scheduleScroll);
    observer.observe(document.body);
    scheduleScroll();

    return () => {
      cancelled = true;
      clearTimeout(settleTimer);
      observer.disconnect();
    };
  }, [hash, isCurrentProduct, reviewsLoaded]);
}

export default useReviewHashScroll;
