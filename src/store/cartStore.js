import { create } from "zustand";
import { persist } from "zustand/middleware";
import { cartApi } from "../api/cartApi";
import useAuthStore from "./UseAuthStore";

const checkIsLoggedIn = () => !!useAuthStore.getState().user;
const isGuestItem = (item) => String(item.cartItemId).startsWith("local_");

let cartSessionVersion = 0;
let cartRequestId = 0;
let mergingSession = null;
let pendingCartFetch = null;
let cartDataVersion = 0;
let activeCartAction = null;

const getMemberSession = () => {
  const user = useAuthStore.getState().user;
  const token = localStorage.getItem("token");

  if (!user || !token) return null;

  return { user, token, version: cartSessionVersion };
};

const isCurrentSession = (session) =>
  session.version === cartSessionVersion &&
  session.user === useAuthStore.getState().user &&
  session.token === localStorage.getItem("token");

const getOwnerId = (session) =>
  session.user.id == null ? null : String(session.user.id);

const createMemberSelection = (session, ids) => {
  const ownerId = getOwnerId(session);

  return ownerId !== null && ids.length > 0 ? { ownerId, ids } : null;
};

const useCartStore = create(
  persist(
    (set, get) => {
      const getActionSession = () => {
        const session = getMemberSession();

        if (
          get().isMerging ||
          (!session && (checkIsLoggedIn() || localStorage.getItem("token")))
        ) {
          throw new Error("장바구니를 동기화 중입니다.");
        }

        return session;
      };

      const setCart = (cartItems, unselectedItemIds, session) => {
        if (session) {
          if (!isCurrentSession(session))
            throw new Error("로그인 상태가 변경되었습니다.");

          set({
            cartItems,
            unselectedItemIds,
            memberSelection: createMemberSelection(session, unselectedItemIds),
          });
        } else {
          set({
            cartItems,
            unselectedItemIds,
            guestCartItems: cartItems,
            guestUnselectedItemIds: unselectedItemIds,
          });
        }
      };

      const withCartActionLock =
        (action) =>
        async (...args) => {
          if (activeCartAction || get().isMerging) return false;

          const request = {};
          activeCartAction = request;

          try {
            set({ isCartMutating: true });

            const result = await action(...args);

            return result !== false;
          } finally {
            if (activeCartAction === request) {
              activeCartAction = null;
              set({ isCartMutating: false });
            }
          }
        };

      const runMemberAction = async (session, action) => {
        const result = await action();

        if (!isCurrentSession(session))
          throw new Error("로그인 상태가 변경되었습니다.");
        if (result?.success === false)
          throw new Error("장바구니 처리에 실패했습니다.");

        cartDataVersion += 1;
      };

      const setSelection = (ids) => {
        const session = getMemberSession();

        if (
          activeCartAction ||
          get().isMerging ||
          (!session && (checkIsLoggedIn() || localStorage.getItem("token")))
        )
          return;

        setCart(get().cartItems, ids, session);
      };

      return {
        cartItems: [],
        unselectedItemIds: [],
        isLoading: false,
        cartFetchError: null,
        guestCartItems: [],
        guestUnselectedItemIds: [],
        memberSelection: null,
        memberCartLoaded: false,
        isMerging: false,
        isCartMutating: false,
        toggleItemSelection: (cartItemId) => {
          const ids = get().unselectedItemIds;
          setSelection(
            ids.includes(cartItemId)
              ? ids.filter((id) => id !== cartItemId)
              : [...ids, cartItemId],
          );
        },

        setAllSelected: (isSelected, allAvailableIds = []) =>
          setSelection(isSelected ? [] : allAvailableIds),

        fetchCart: () => {
          const session = getMemberSession();

          if (!session || get().isMerging) return Promise.resolve();
          if (pendingCartFetch && isCurrentSession(pendingCartFetch.session))
            return pendingCartFetch.promise;

          const requestId = ++cartRequestId;
          const isCurrentRequest = () =>
            isCurrentSession(session) && requestId === cartRequestId;

          const loadCart = async () => {
            try {
              while (isCurrentRequest()) {
                const dataVersion = cartDataVersion;

                try {
                  const res = await cartApi.getCart();

                  if (!isCurrentRequest()) return;
                  if (dataVersion !== cartDataVersion) continue;
                  if (res?.success === false || !Array.isArray(res?.data))
                    throw new Error("장바구니 응답 오류");

                  const cartItems = res.data;
                  const selection = get().memberSelection;
                  const ids =
                    selection?.ownerId === getOwnerId(session)
                      ? selection.ids
                      : [];
                  const unselectedItemIds = ids.filter((id) =>
                    cartItems.some((item) => item.cartItemId === id),
                  );

                  set({
                    cartItems,
                    unselectedItemIds,
                    memberSelection: createMemberSelection(
                      session,
                      unselectedItemIds,
                    ),
                    memberCartLoaded: true,
                    isLoading: false,
                    cartFetchError: null,
                  });

                  return;
                } catch {
                  if (!isCurrentRequest()) return;
                  if (dataVersion !== cartDataVersion) continue;

                  set({
                    cartFetchError: "장바구니를 불러오지 못했습니다.",
                    isLoading: false,
                  });
                  return;
                }
              }
            } finally {
              if (pendingCartFetch === request) pendingCartFetch = null;
            }
          };

          const promise = Promise.resolve().then(loadCart);
          const request = { session, promise };

          pendingCartFetch = request;

          set({
            isLoading: true,
            cartFetchError: null,
            ...(!get().memberCartLoaded && {
              cartItems: [],
              unselectedItemIds: [],
            }),
          });

          return promise;
        },

        addToCart: withCartActionLock(async (product, quantity = 1) => {
          const session = getActionSession();

          if (session) {
            await runMemberAction(session, () =>
              cartApi.addToCart(product.productId, quantity),
            );

            if (!isCurrentSession(session))
              throw new Error("로그인 상태가 변경되었습니다.");

            await get().fetchCart();

            if (!isCurrentSession(session))
              throw new Error("로그인 상태가 변경되었습니다.");

            return;
          }

          const { cartItems, unselectedItemIds } = get();
          const existing = cartItems.find(
            (i) => i.productId === product.productId,
          );

          const nextItems = existing
            ? cartItems.map((i) =>
                i.productId === product.productId
                  ? { ...i, quantity: i.quantity + quantity }
                  : i,
              )
            : [
                ...cartItems,
                {
                  ...product,
                  cartItemId: `local_${product.productId}`,
                  quantity,
                },
              ];

          setCart(nextItems, unselectedItemIds, null);
        }),

        updateQuantity: withCartActionLock(async (cartItemId, quantity) => {
          if (
            !Number.isInteger(quantity) ||
            quantity < 1 ||
            !get().cartItems.some((item) => item.cartItemId === cartItemId)
          )
            return false;

          const session = getActionSession();

          if (session) {
            await runMemberAction(session, () =>
              cartApi.updateQuantity(cartItemId, quantity),
            );
          }

          const { cartItems, unselectedItemIds } = get();

          setCart(
            cartItems.map((item) =>
              item.cartItemId === cartItemId ? { ...item, quantity } : item,
            ),
            unselectedItemIds,
            session,
          );
        }),

        increaseQuantity: (cartItemId) => {
          const item = get().cartItems.find((i) => i.cartItemId === cartItemId);
          if (!item) return false;
          return get().updateQuantity(cartItemId, item.quantity + 1);
        },

        decreaseQuantity: (cartItemId) => {
          const item = get().cartItems.find((i) => i.cartItemId === cartItemId);
          if (!item || item.quantity <= 1) return false;
          return get().updateQuantity(cartItemId, item.quantity - 1);
        },

        removeItem: withCartActionLock(async (cartItemId) => {
          if (!get().cartItems.some((item) => item.cartItemId === cartItemId))
            return false;

          const session = getActionSession();

          if (session) {
            await runMemberAction(session, () =>
              cartApi.removeItem(cartItemId),
            );
          }

          const { cartItems, unselectedItemIds } = get();

          setCart(
            cartItems.filter((item) => item.cartItemId !== cartItemId),
            unselectedItemIds.filter((id) => id !== cartItemId),
            session,
          );
        }),

        removeSelectedItems: withCartActionLock(async (cartItemIds) => {
          if (!Array.isArray(cartItemIds) || cartItemIds.length === 0)
            return false;

          const validIds = [...new Set(cartItemIds)].filter((id) =>
            get().cartItems.some((item) => item.cartItemId === id),
          );

          if (validIds.length !== cartItemIds.length) return false;

          const session = getActionSession();

          if (session) {
            await runMemberAction(session, () =>
              cartApi.removeSelectedItems(validIds),
            );
          }

          const { cartItems, unselectedItemIds } = get();

          setCart(
            cartItems.filter((item) => !validIds.includes(item.cartItemId)),
            unselectedItemIds.filter((id) => !validIds.includes(id)),
            session,
          );
        }),

        clearCart: withCartActionLock(async () => {
          if (get().cartItems.length === 0) return false;

          const session = getActionSession();

          if (session)
            await runMemberAction(session, () => cartApi.clearCart());

          setCart([], [], session);
        }),

        clearLocalCart: () => {
          cartSessionVersion += 1;
          cartRequestId += 1;
          mergingSession = null;
          pendingCartFetch = null;
          activeCartAction = null;

          set({
            cartItems: [],
            unselectedItemIds: [],
            guestCartItems: [],
            guestUnselectedItemIds: [],
            memberSelection: null,
            memberCartLoaded: false,
            isLoading: false,
            isMerging: false,
            isCartMutating: false,
            cartFetchError: null,
          });
        },

        restoreGuestCart: () => {
          cartSessionVersion += 1;
          cartRequestId += 1;
          mergingSession = null;
          pendingCartFetch = null;
          activeCartAction = null;

          set({
            cartItems: get().guestCartItems,
            unselectedItemIds: get().guestUnselectedItemIds,
            memberSelection: null,
            memberCartLoaded: false,
            isLoading: false,
            isMerging: false,
            isCartMutating: false,
            cartFetchError: null,
          });
        },

        mergeLocalCartToServer: async () => {
          const session = getMemberSession();

          if (!session) return;
          if (mergingSession && isCurrentSession(mergingSession)) return;
          mergingSession = session;
          const guestItems = [...get().guestCartItems];
          const selection = get().memberSelection;
          cartRequestId += 1;
          pendingCartFetch = null;

          set({
            cartItems: [],
            unselectedItemIds: [],
            memberSelection:
              selection?.ownerId === getOwnerId(session) ? selection : null,
            memberCartLoaded: false,
            isMerging: true,
            isLoading: true,
            cartFetchError: null,
          });

          let failedCount = 0;

          try {
            for (const item of guestItems) {
              if (!isCurrentSession(session)) return;

              try {
                const result = await cartApi.addToCart(
                  item.productId,
                  item.quantity,
                );

                if (result?.success === false)
                  throw new Error("장바구니 병합 실패");
              } catch {
                if (!isCurrentSession(session)) return;
                failedCount += 1;
                continue;
              }

              if (!isCurrentSession(session)) return;

              // 서버로 이동한 비회원 상품만 제거
              set((state) => ({
                guestCartItems: state.guestCartItems.filter(
                  (i) => i.cartItemId !== item.cartItemId,
                ),
                guestUnselectedItemIds: state.guestUnselectedItemIds.filter(
                  (id) => id !== item.cartItemId,
                ),
              }));
            }
          } finally {
            if (isCurrentSession(session)) {
              mergingSession = null;
              set({ isMerging: false });
            }
          }

          if (!isCurrentSession(session)) return;
          await get().fetchCart();
          if (!isCurrentSession(session)) return;
          return { failedCount };
        },

        // 장바구니 아이콘 숫자 동기화
        syncCartWithServer: async () => {
          const session = getMemberSession();

          if (!session || get().isMerging) return;
          if (pendingCartFetch && isCurrentSession(pendingCartFetch.session)) {
            await pendingCartFetch.promise;
            return;
          }
          if (!get().memberCartLoaded) {
            await get().fetchCart();
            return;
          }

          try {
            const res = await cartApi.getCartCount();

            if (!isCurrentSession(session) || get().isMerging) return;

            const serverCount = res.data ? res.data.count : res.count;
            const localCount = get().cartItems.length;

            if (serverCount !== localCount) await get().fetchCart();
          } catch {}
        },
      };
    },
    {
      name: "cart-storage",

      // 비회원 장바구니 및 체크 해제 상태만 저장
      partialize: (state) => ({
        cartItems: state.guestCartItems,
        unselectedItemIds: state.guestUnselectedItemIds,
        memberSelection: state.memberSelection,
      }),

      // 기존 저장 데이터에서 비회원 상품만 복구
      merge: (persistedState, currentState) => {
        const saved = persistedState ?? {};

        const guestCartItems = Array.isArray(saved.cartItems)
          ? saved.cartItems.filter(isGuestItem)
          : [];

        const guestUnselectedItemIds = Array.isArray(saved.unselectedItemIds)
          ? saved.unselectedItemIds.filter((id) =>
              guestCartItems.some((item) => item.cartItemId === id),
            )
          : [];

        const selection = saved.memberSelection;

        return {
          ...currentState,
          cartItems: guestCartItems,
          unselectedItemIds: guestUnselectedItemIds,
          guestCartItems,
          guestUnselectedItemIds,
          memberSelection:
            typeof selection?.ownerId === "string" &&
            Array.isArray(selection.ids)
              ? selection
              : null,
        };
      },
    },
  ),
);

export default useCartStore;
