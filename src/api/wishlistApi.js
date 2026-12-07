import { clientApi } from "./clientApi";
import { getProductIdSegment } from "../utils/productId";

export const wishlistApi = {
  // 전체 조회
  getWishlist: () => clientApi("/wishlist"),

  // 상품 추가 (찜하기)
  addWishlistItem: async (productId) =>
    clientApi(`/wishlist/${getProductIdSegment(productId)}`, {
      method: "POST",
    }),

  // 개별 상품 삭제 (찜 취소)
  removeWishlistItem: async (productId) =>
    clientApi(`/wishlist/${getProductIdSegment(productId)}`, {
      method: "DELETE",
    }),

  // 전체 삭제 (All Delete)
  clearWishlist: () =>
    clientApi("/wishlist", {
      method: "DELETE",
    }),
};
