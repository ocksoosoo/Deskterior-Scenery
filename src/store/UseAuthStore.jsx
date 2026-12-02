import { create } from "zustand";
import { clearCategoryProductsCache } from "../utils/categoryProductsCache";

const useAuthStore = create((set) => ({
  user: null,
  authStatus: "checking",

  setUser: (user) => {
    clearCategoryProductsCache();
    set({
      user: user ?? null,
      authStatus: user ? "authenticated" : "unauthenticated",
    });
  },

  clearUser: () => {
    clearCategoryProductsCache();
    set({
      user: null,
      authStatus: "unauthenticated",
    });
  },
}));

export default useAuthStore;
