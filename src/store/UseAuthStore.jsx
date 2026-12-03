import { create } from "zustand";
import { clearCategoryProductsCache } from "../utils/categoryProductsCache";

const useAuthStore = create((set) => ({
  user: null,
  authStatus: "checking",
  restoreError: null,

  setUser: (user) => {
    clearCategoryProductsCache();
    set({
      user: user ?? null,
      authStatus: user ? "authenticated" : "unauthenticated",
      restoreError: null,
    });
  },

  clearUser: () => {
    clearCategoryProductsCache();
    set({
      user: null,
      authStatus: "unauthenticated",
      restoreError: null,
    });
  },

  setRestoreError: (message) => {
    set({
      user: null,
      authStatus: "restoreError",
      restoreError: message,
    });
  },

  retryRestoreLogin: () => {
    set((state) =>
      state.authStatus === "restoreError" ? { authStatus: "checking" } : state,
    );
  },
}));

export default useAuthStore;
