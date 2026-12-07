import { clientApi } from "./clientApi";
import { getProductIdSegment, getResourceIdSegment } from "../utils/productId";

const getCartItemIdSegment = (cartItemId) => {
  const safeCartItemId = getResourceIdSegment(cartItemId, "장바구니 상품");

  if (safeCartItemId.startsWith("local_"))
    throw new Error("비회원 장바구니 ID는 서버에서 사용할 수 없습니다.");

  return safeCartItemId;
};

export const cartApi = {
  // 전체 조회
  getCart: () => clientApi("/cart"),

  // 상품 담기
  addToCart: async (productId, quantity) => {
    getProductIdSegment(productId);

    return clientApi("/cart/items", {
      method: "POST",
      body: JSON.stringify({ productId, quantity }),
    });
  },

  // 수량 변경
  updateQuantity: async (cartItemId, quantity) =>
    clientApi(`/cart/items/${getCartItemIdSegment(cartItemId)}`, {
      method: "PATCH",
      body: JSON.stringify({ quantity }),
    }),

  // 개별 상품 삭제
  removeItem: async (cartItemId) =>
    clientApi(`/cart/items/${getCartItemIdSegment(cartItemId)}`, {
      method: "DELETE",
    }),

  // 선택 상품 삭제
  removeSelectedItems: async (cartItemIds) => {
    if (!Array.isArray(cartItemIds) || cartItemIds.length === 0)
      throw new Error("삭제할 장바구니 상품이 없습니다.");

    for (const cartItemId of cartItemIds) {
      getCartItemIdSegment(cartItemId);
    }

    return clientApi("/cart/items", {
      method: "DELETE",
      body: JSON.stringify({ cartItemIds }),
    });
  },

  // 전체 삭제
  clearCart: () => clientApi("/cart", { method: "DELETE" }),

  // 상품 개수 조회(아이콘)
  getCartCount: () => clientApi("/cart/count"),
};
