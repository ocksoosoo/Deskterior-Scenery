import { useEffect, useLayoutEffect, useState } from "react";
import { Global, css } from "@emotion/react";
import { useLocation, useParams } from "react-router";
import useAuthStore from "../../store/UseAuthStore";
import ProductBreadcrumb from "../../components/product/ProductBreadcrumb";
import ProductImageGallery from "../../components/product/ProductImageGallery";
import ProductInfo from "../../components/product/ProductInfo";
import PurchaseBox from "../../components/product/PurchaseBox";
import MobileCtaBar from "../../components/product/MobileCtaBar";
import { createAuthSessionGuard } from "../../utils/createAuthSessionGuard";
import ProductDetailContent from "../../components/product/ProductDetailContent";
import ReviewSection from "../../components/review/ReviewSection";
import PaymentModal from "../../components/common/PaymentModal";
import useLoadingStore from "../../store/UseLoadingStore";
import useProductShare from "../../hook/useProductShare";
import {
  showSuccessToast,
  showFailToast,
} from "../../components/common/ShowToast";
import { getProduct } from "../../api/productsApi";
import useCartStore from "../../store/cartStore";
import useWishlistStore from "../../store/wishlistStore";
import { createReview, updateReview, deleteReview } from "../../api/reviewsApi";
import useProductReviews from "../../hook/useProductReviews";
import * as S from "../../styles/ProductDetail/ProductDetailPage.styles";

const ProductDetailPage = () => {
  const user = useAuthStore((state) => state.user);

  const finishPageLoading = useLoadingStore((state) => state.finishPageLoading);

  const { id } = useParams();
  const { hash, pathname } = useLocation();

  useLayoutEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, [id]);

  const [quantity, setQuantity] = useState(1);
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const addToCart = useCartStore((s) => s.addToCart);
  const isCartMutating = useCartStore((s) => s.isCartMutating || s.isMerging);
  const [product, setProduct] = useState(null);
  const [productError, setProductError] = useState(false);

  const handleShare = useProductShare({
    productId: product?.id,
    productName: product?.name,
  });

  // ProductCard와 동일한 전역 스토어를 사용

  const isWished = useWishlistStore((state) => state.likedIds.has(product?.id));
  const toggleWish = useWishlistStore((state) => state.toggleLike);
  const isWishlistPending = useWishlistStore(
    (state) => state.isWishlistMutating,
  );
  const [loadedProductForId, setLoadedProductForId] = useState(null);

  useEffect(() => {
    let alive = true;

    const loadProduct = async () => {
      try {
        const data = await getProduct(id);

        if (!alive) return;

        setProduct(data);
        setProductError(false);
      } catch {
        if (alive) setProductError(true);
      } finally {
        if (alive) setLoadedProductForId(id);
      }
    };

    loadProduct();

    return () => {
      alive = false;
    };
  }, [id]);

  const isCurrentProduct = product != null && String(product.id) === id;
  const { reviews, reviewsLoaded, reviewError, reloadReviews } =
    useProductReviews(id, user);
  const productLoaded = loadedProductForId === id;

  useEffect(() => {
    if (!productLoaded || !reviewsLoaded) return;

    finishPageLoading(pathname);
  }, [productLoaded, reviewsLoaded, pathname, finishPageLoading]);

  useEffect(() => {
    if (!hash || !isCurrentProduct || !reviewsLoaded) return;

    let settleTimer;
    let scrolled = false;
    const scrollToHash = () => {
      if (scrolled) return;
      scrolled = true;
      observer.disconnect();
      document
        .querySelector(hash)
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
    };
    const scheduleScroll = () => {
      clearTimeout(settleTimer);
      settleTimer = setTimeout(scrollToHash, 150);
    };

    const observer = new ResizeObserver(scheduleScroll);
    observer.observe(document.body);
    scheduleScroll();

    return () => {
      clearTimeout(settleTimer);
      observer.disconnect();
    };
  }, [hash, isCurrentProduct, reviewsLoaded]);

  const reviewCount = reviews.length;
  const averageRating =
    reviewCount === 0
      ? 0
      : reviews.reduce((sum, review) => sum + (review.rating ?? 0), 0) /
        reviewCount;

  const handleAddToCart = async () => {
    if (!product || product.soldOut) return;
    const isSessionChanged = createAuthSessionGuard();

    try {
      const result = await addToCart(
        {
          productId: product.id,
          name: product.name,
          price: product.discountPrice ?? product.price,
          imageUrl: product.images?.[0],
          isSoldOut: product.soldOut,
        },
        quantity,
      );

      if (!result || isSessionChanged()) return;
      showSuccessToast("장바구니에 담았습니다.");
    } catch {
      if (isSessionChanged()) return;
      showFailToast("장바구니 담기에 실패했습니다.");
    }
  };

  const handleToggleWish = async () => {
    if (!product || useWishlistStore.getState().isWishlistMutating) return;

    const isSessionChanged = createAuthSessionGuard();

    try {
      const result = await toggleWish(product.id, isWished);
      if (!result || isSessionChanged()) return;

      showSuccessToast(
        result.liked
          ? "위시리스트에 추가되었습니다."
          : "위시리스트에서 삭제되었습니다.",
      );
    } catch (err) {
      if (isSessionChanged()) return;
      showFailToast(
        err.message === "로그인 후 이용할 수 있습니다."
          ? err.message
          : "찜 변경에 실패했습니다.",
      );
    }
  };

  const handleCheckout = () => {
    if (!product || product.soldOut) return;
    if (!user) {
      showFailToast("로그인이 필요한 서비스입니다.");
      return;
    }
    setIsPaymentModalOpen(true);
  };

  const confirmPayment = async () => {
    setIsPaymentModalOpen(false);
    showSuccessToast("결제가 완료되었습니다.");
  };

  const handleCreateReview = async (payload) => {
    const isSessionChanged = createAuthSessionGuard();
    await createReview(id, payload);
    if (isSessionChanged()) return false;
    const result = await reloadReviews();
    if (isSessionChanged() || result === "ignored") return false;

    showSuccessToast(
      result === "error"
        ? "리뷰 등록 완료 (목록 갱신 실패)"
        : "리뷰가 등록되었습니다.",
    );
    return true;
  };

  const handleUpdateReview = async (reviewId, payload) => {
    const isSessionChanged = createAuthSessionGuard();
    await updateReview(reviewId, payload);
    if (isSessionChanged()) return false;
    const result = await reloadReviews();
    if (isSessionChanged() || result === "ignored") return false;

    showSuccessToast(
      result === "error"
        ? "리뷰 수정 완료 (목록 갱신 실패)"
        : "리뷰가 수정되었습니다.",
    );
    return true;
  };

  const handleDeleteReview = async (reviewId) => {
    const isSessionChanged = createAuthSessionGuard();
    await deleteReview(reviewId);
    if (isSessionChanged()) return false;
    const result = await reloadReviews();
    if (isSessionChanged() || result === "ignored") return false;

    showSuccessToast(
      result === "error"
        ? "리뷰 삭제 완료 (목록 갱신 실패)"
        : "리뷰가 삭제되었습니다.",
    );

    return true;
  };

  if (productError) {
    return (
      <S.Wrapper>
        <S.Page>
          <p>상품을 불러올 수 없어요.</p>
        </S.Page>
      </S.Wrapper>
    );
  }

  if (!isCurrentProduct) {
    return (
      <S.Wrapper>
        <S.Page style={{ minHeight: "1600px" }} />
      </S.Wrapper>
    );
  }

  return (
    <>
      {/* 이 페이지에 떠있는 모바일 CTA 바(81px)에 푸터 하단 콘텐츠가 가리지 않도록*/}
      <Global
        styles={css`
          @media (width < 768px) {
            /* footer[class]: footer(태그) + [class](속성) 선택자를 합쳐서
               Footer.styles.jsx의 단일 클래스 선택자(.css-xxxx)보다
               우선순위를 한 단계 높임 (!important 없이 이김) */
            footer[class] {
              padding-bottom: calc(
                32px + 81px + env(safe-area-inset-bottom, 0px)
              );
            }
          }
        `}
      />
      <S.Wrapper>
        <S.Page>
          <S.TopGrid>
            <S.CrumbSlot>
              <ProductBreadcrumb
                category={product.category}
                categoryPath={product.categoryPath}
                productName={product.name}
              />
            </S.CrumbSlot>

            <S.GalleryColumn>
              <ProductImageGallery
                key={id}
                images={product.images}
                alt={product.name}
                soldOut={product.soldOut}
                isBest={product.isBest}
                isNew={product.isNew}
              />
            </S.GalleryColumn>

            <S.InfoColumn>
              <ProductInfo
                name={product.name}
                category={product.category}
                rating={averageRating}
                reviewCount={reviewCount}
                price={product.price}
                description={product.description}
                onShare={handleShare}
                reviewError={reviewError}
                reviewsLoaded={reviewsLoaded}
              />
              <PurchaseBox
                quantity={quantity}
                unitPrice={product.discountPrice ?? product.price}
                onQuantityChange={setQuantity}
                onAddToCart={handleAddToCart}
                onCheckout={handleCheckout}
                onShare={handleShare}
                isWished={isWished}
                onToggleWish={handleToggleWish}
                wishPending={isWishlistPending}
                soldOut={product.soldOut}
                isSubmitting={isCartMutating}
              />
            </S.InfoColumn>
          </S.TopGrid>

          <ProductDetailContent sections={product.detailSections} />

          <ReviewSection
            key={`${id}:${user?.id ?? "guest"}`}
            reviews={reviews}
            average={averageRating}
            isLoggedIn={Boolean(user)}
            onCreate={handleCreateReview}
            onUpdate={handleUpdateReview}
            onDelete={handleDeleteReview}
            reviewError={reviewError}
            reviewsLoaded={reviewsLoaded}
          />

          <MobileCtaBar
            isWished={isWished}
            onToggleWish={handleToggleWish}
            wishPending={isWishlistPending}
            onAddToCart={handleAddToCart}
            onCheckout={handleCheckout}
            soldOut={product.soldOut}
            isSubmitting={isCartMutating}
          />
        </S.Page>
      </S.Wrapper>

      {isPaymentModalOpen && (
        <PaymentModal
          onClose={() => setIsPaymentModalOpen(false)}
          onConfirm={confirmPayment}
        />
      )}
    </>
  );
};

export default ProductDetailPage;
