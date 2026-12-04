import { create } from "zustand";
import { wishlistApi } from "../api/wishlistApi";
import useAuthStore from "./UseAuthStore";

let sessionVersion = 0;
let requestQueue = Promise.resolve();
let pendingFetch = null;
let activeMutation = null;

const getSession = () => {
  const user = useAuthStore.getState().user;
  const token = localStorage.getItem("token");

  return user && token ? { user, token, version: sessionVersion } : null;
};

const isCurrentSession = (session) =>
  session.version === sessionVersion &&
  session.user === useAuthStore.getState().user &&
  session.token === localStorage.getItem("token");

const runForSession = (session, action) => {
  const request = requestQueue.then(async () => {
    if (!isCurrentSession(session)) return null;

    try {
      return await action();
    } catch (error) {
      if (!isCurrentSession(session)) return null;
      throw error;
    }
  });

  requestQueue = request.catch(() => {});
  return request;
};

const useWishlistStore = create((set, get) => {
  const runWishlistMutation = async (session, action) => {
    if (!isCurrentSession(session) || activeMutation) return null;

    const request = {};

    activeMutation = request;
    pendingFetch = null;

    try {
      set({ isWishlistMutating: true });

      const result = await runForSession(session, action);

      return isCurrentSession(session) ? result : null;
    } finally {
      if (activeMutation === request) {
        activeMutation = null;
        set({ isWishlistMutating: false });
      }
    }
  };

  const readWishlist = async (session) => {
    const response = await wishlistApi.getWishlist();

    if (!isCurrentSession(session)) return null;
    if (!response.success)
      throw new Error(response.message || "위시리스트를 불러오지 못했습니다.");

    const products = response.data?.products ?? response.data ?? [];

    if (!Array.isArray(products))
      throw new Error("위시리스트 응답 형식이 올바르지 않습니다.");

    set({
      likedIds: new Set(products.map((item) => item.id ?? item.productId)),
      isReady: true,
    });

    return products;
  };

  return {
    likedIds: new Set(),
    isReady: false,
    isWishlistMutating: false,

    fetchWishlist: () => {
      const session = getSession();

      if (!session) return Promise.resolve(null);
      if (pendingFetch && isCurrentSession(pendingFetch.session))
        return pendingFetch.promise;

      const promise = runForSession(session, () => readWishlist(session));
      const request = { session, promise };
      pendingFetch = request;
      const finish = () => {
        if (pendingFetch === request) pendingFetch = null;
      };
      promise.then(finish, finish);
      return promise;
    },

    toggleLike: async (productId, wasLiked) => {
      const session = getSession();

      if (!session) throw new Error("로그인 후 이용할 수 있습니다.");

      return runWishlistMutation(session, async () => {
        if (!get().isReady) {
          const products = await readWishlist(session);
          if (products === null || !isCurrentSession(session)) return null;
        }

        const shouldLike = !wasLiked;

        // 이미 원하는 상태라면 변경 요청 생략
        if (get().likedIds.has(productId) === shouldLike) return null;

        const response = shouldLike
          ? await wishlistApi.addWishlistItem(productId)
          : await wishlistApi.removeWishlistItem(productId);

        if (!isCurrentSession(session)) return null;
        if (!response.success)
          throw new Error(response.message || "찜 변경에 실패했습니다.");

        set((state) => {
          const next = new Set(state.likedIds);

          if (shouldLike) next.add(productId);
          else next.delete(productId);

          return { likedIds: next };
        });

        return { liked: shouldLike };
      });
    },

    deleteAllWishlist: async () => {
      const session = getSession();

      if (!session) return null;

      return runWishlistMutation(session, async () => {
        if (get().isReady && get().likedIds.size === 0) return null;

        const response = await wishlistApi.clearWishlist();

        if (!isCurrentSession(session)) return null;
        if (!response.success)
          throw new Error(response.message || "전체 삭제에 실패했습니다.");

        set({
          likedIds: new Set(),
          isReady: true,
        });

        return true;
      });
    },

    clearWishlist: () => {
      sessionVersion += 1;
      requestQueue = Promise.resolve();
      pendingFetch = null;
      activeMutation = null;

      set({
        likedIds: new Set(),
        isReady: false,
        isWishlistMutating: false,
      });
    },
  };
});

if (typeof window !== "undefined") localStorage.removeItem("wishlist-storage");

useAuthStore.subscribe((state, previousState) => {
  if (state.user !== previousState.user)
    useWishlistStore.getState().clearWishlist();
});

export default useWishlistStore;
