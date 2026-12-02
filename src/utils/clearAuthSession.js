import useAuthStore from "../store/UseAuthStore";
import useCartStore from "../store/cartStore";
import useWishlistStore from "../store/wishlistStore";

export function clearAuthSession() {
  localStorage.removeItem("token");
  useAuthStore.getState().clearUser();
  useCartStore.getState().restoreGuestCart();
  useWishlistStore.getState().clearWishlist();
}
