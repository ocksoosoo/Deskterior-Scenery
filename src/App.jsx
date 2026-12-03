import { lazy, Suspense, useEffect, useLayoutEffect } from "react";
import { Global } from "@emotion/react";
import { reset } from "./styles/reset";
import { Routes, Route, useLocation } from "react-router";
import useAuthStore from "./store/UseAuthStore";
import useLoadingStore from "./store/UseLoadingStore";
import useWishlistStore from "./store/wishlistStore";
import useRestoreLogin from "./hook/useRestoreLogin";
import ProtectedRoute from "./components/common/ProtectedRoute";
import AuthRestoreError from "./components/common/AuthRestoreError";
import categories from "./data/categories";
import Toast from "./components/common/Toast";
import { showFailToast } from "./components/common/ShowToast";
import CommonLayout from "./pages/commonLayout";
import Loading from "./components/common/Loading";
import { MotionConfig } from "motion/react";
const HomePage = lazy(() => import("./pages/Home/HomePage"));
import LoginForm from "./pages/LoginForm";
import SignupForm from "./pages/SignupForm";
import MyPage from "./pages/MyPage";
import CartPage from "./pages/Cart/CartPage";
const CategoryPage = lazy(() => import("./pages/Category/CategoryPage"));
const ProductDetailPage = lazy(
  () => import("./pages/Product/ProductDetailPage"),
);
const NotFoundPage = lazy(() => import("./pages/NotFoundPage"));

function App() {
  const user = useAuthStore((state) => state.user);
  const authStatus = useAuthStore((state) => state.authStatus);
  const restoreError = useAuthStore((state) => state.restoreError);
  const location = useLocation();
  const fetchWishlist = useWishlistStore((state) => state.fetchWishlist);
  const readyPage = useLoadingStore((state) => state.readyPage);
  const startPageLoading = useLoadingStore((state) => state.startPageLoading);
  const isPageLoading = readyPage !== location.pathname;
  const isRestoreBlocked = restoreError !== null;

  useLayoutEffect(() => {
    startPageLoading(location.pathname);
  }, [location.pathname, startPageLoading, isRestoreBlocked]);

  useRestoreLogin();

  useEffect(() => {
    if (!user) return;

    let ignore = false;
    const token = localStorage.getItem("token");

    fetchWishlist().catch(() => {
      if (
        !ignore &&
        useAuthStore.getState().user === user &&
        localStorage.getItem("token") === token
      ) {
        showFailToast("찜 목록 조회 실패");
      }
    });

    return () => {
      ignore = true;
    };
  }, [user, fetchWishlist]);

  return (
    <MotionConfig reducedMotion="user">
      <Global styles={reset} />

      <Toast />

      {isRestoreBlocked ? (
        authStatus === "checking" ? (
          <Loading />
        ) : (
          <AuthRestoreError message={restoreError} />
        )
      ) : (
        <>
          {isPageLoading && <Loading />}

          <Suspense fallback={null}>
            <Routes>
              <Route element={<CommonLayout />}>
                <Route path="/" element={<HomePage />} />
                <Route path="/login" element={<LoginForm />} />
                <Route path="/signup" element={<SignupForm />} />
                <Route
                  path="/mypage"
                  element={
                    <ProtectedRoute>
                      <MyPage />
                    </ProtectedRoute>
                  }
                />
                {categories.map((category) => (
                  <Route
                    key={category.id}
                    path={category.path}
                    element={
                      <CategoryPage
                        key={category.id}
                        categoryId={category.id}
                      />
                    }
                  />
                ))}
                <Route path="/products/:id" element={<ProductDetailPage />} />
                <Route path="/cartpage" element={<CartPage />} />
              </Route>
              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </Suspense>
        </>
      )}
    </MotionConfig>
  );
}

export default App;
