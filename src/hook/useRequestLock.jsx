import { useEffect, useRef, useState } from "react";

function useRequestLock() {
  const [pendingAction, setPendingAction] = useState(null);
  const activeRequestRef = useRef(null);
  const mountedRef = useRef(false);

  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;
      activeRequestRef.current = null;
    };
  }, []);

  const startRequest = (action) => {
    if (!mountedRef.current || activeRequestRef.current) return null;

    const request = {};
    activeRequestRef.current = request;
    setPendingAction(action);
    const isCurrent = () =>
      mountedRef.current && activeRequestRef.current === request;
    const finish = () => {
      if (!isCurrent()) return;

      activeRequestRef.current = null;
      setPendingAction(null);
    };
    return { isCurrent, finish };
  };
  return { pendingAction, startRequest };
}

export default useRequestLock;
