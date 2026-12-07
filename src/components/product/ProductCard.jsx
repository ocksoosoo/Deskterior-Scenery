import { useId, useState } from "react";
import { useTheme } from "@emotion/react";
import { BasketIcon, HeartIcon, StarIcon } from "../icons/Icons";
import Badge from "../common/Badge";
import { showSuccessToast, showFailToast } from "../common/ShowToast";
import useWishlistStore from "../../store/wishlistStore";
import useCartStore from "../../store/cartStore";
import { createAuthSessionGuard } from "../../utils/createAuthSessionGuard";
import { getSafeImageUrl } from "../../utils/safeImageUrl";
import PRODUCT_NAME_KO from "../../data/productNamesKo";
import * as S from "../../styles/ListPageStyles/ProductCard.styles";

const BASKET_WINDOW_POINTS = "19.04,8.25 7.44,8.25 8.62,14.75 17.41,14.75";

const ProductCard = ({
  product,
  onAddToCart,
  onWishlistRemove,
  showCategory = false,
  isBest = false,
  isNew = false,
  background,
  imagePriority = false,
}) => {
  const theme = useTheme();
  const isCartMutating = useCartStore(
    (state) => state.isCartMutating || state.isMerging,
  );
  const liked = useWishlistStore((state) => state.likedIds.has(product.id));
  const toggleLike = useWishlistStore((state) => state.toggleLike);
  const isWishlistPending = useWishlistStore(
    (state) => state.isWishlistMutating,
  );
  const [justAdded, setJustAdded] = useState(false);
  const clipId = useId();
  const inCart = useCartStore((state) =>
    state.cartItems.some(
      (item) => String(item.productId) === String(product.id),
    ),
  );

  const safeRating = Math.min(5, Math.max(0, Number(product.rating) || 0));
  const safeCount = Number(product.reviewCount) || 0;
  const safePrice = Number(product.price) || 0;
  const safeImageUrl = getSafeImageUrl(product.imageUrl);

  // 빈(placeholder) 카드는 링크 없음
  const isClickable = Boolean(product?.id) && product.id !== "placeholder";

  const handleToggleLike = async () => {
    if (useWishlistStore.getState().isWishlistMutating) return;
    const isSessionChanged = createAuthSessionGuard();

    try {
      const result = await toggleLike(product.id, liked);

      if (!result || isSessionChanged()) return;
      if (!result.liked) onWishlistRemove?.(product.id);

      showSuccessToast(
        result.liked
          ? "위시리스트에 추가되었습니다."
          : "위시리스트에서 삭제되었습니다.",
      );
    } catch (error) {
      if (isSessionChanged()) return;
      showFailToast(
        error.message === "로그인 후 이용할 수 있습니다."
          ? error.message
          : "찜 변경에 실패했습니다.",
      );
    }
  };

  const handleAddToCart = async () => {
    if (useCartStore.getState().isCartMutating) return;
    const result = await onAddToCart?.(product.id);

    if (result === true) setJustAdded(true);
  };

  return (
    <S.Card background={background}>
      <S.ImageWrapper>
        {product.soldOut && <S.ImageOverlay />}

        {(product.soldOut || isBest || isNew) && (
          <S.BadgeGroup>
            {product.soldOut && <Badge text="Sold out" />}
            {isBest && <Badge text="Best" size="sm" />}
            {isNew && (
              <Badge text="New" background={theme.colors.textMain} size="sm" />
            )}
          </S.BadgeGroup>
        )}

        {safeImageUrl &&
          (isClickable ? (
            <S.ImageLink
              to={`/products/${product.id}`}
              aria-label={`${product.name} 상세 보기`}
            >
              <S.ProductImage
                src={safeImageUrl}
                alt={product.name}
                loading={imagePriority ? "eager" : "lazy"}
                fetchPriority={imagePriority ? "high" : "auto"}
                decoding="async"
              />
            </S.ImageLink>
          ) : (
            <S.ProductImage
              src={safeImageUrl}
              alt={product.name}
              loading={imagePriority ? "eager" : "lazy"}
              fetchPriority={imagePriority ? "high" : "auto"}
              decoding="async"
            />
          ))}
        <S.IconStack>
          <S.LikeButton
            type="button"
            aria-pressed={liked}
            aria-label={liked ? "위시리스트 등록 해제" : "위시리스트 등록"}
            title={liked ? "찜 해제" : "찜하기"}
            onClick={handleToggleLike}
            disabled={isWishlistPending}
          >
            <HeartIcon filled={liked} width={28} height={28} />
          </S.LikeButton>
          <S.CartButton
            type="button"
            aria-label="장바구니 담기"
            title="담기"
            onClick={handleAddToCart}
            disabled={isCartMutating}
            data-just-added={justAdded}
            onAnimationEnd={(event) => {
              // 버튼 자신의 흔들림 애니메이션이 끝났을 때만 반응
              if (event.target === event.currentTarget) setJustAdded(false);
            }}
          >
            <BasketIcon width={24} height={24}>
              {inCart && (
                <>
                  <clipPath id={clipId}>
                    <polygon points={BASKET_WINDOW_POINTS} />
                  </clipPath>
                  <S.CartWaterGroup clipPath={`url(#${clipId})`}>
                    <path
                      d="M-12,10.15 Q-9,9.45 -6,10.15 T0,10.15 T6,10.15 T12,10.15 T18,10.15 T24,10.15 T30,10.15 T36,10.15 V17 H-12 Z"
                      fill="#fff"
                      opacity={0.85}
                    >
                      <animateTransform
                        attributeName="transform"
                        type="translate"
                        from="0 0"
                        to="12 0"
                        dur="3.6s"
                        repeatCount="indefinite"
                      />
                    </path>
                    <path
                      d="M-12,10.55 Q-9,9.95 -6,10.55 T0,10.55 T6,10.55 T12,10.55 T18,10.55 T24,10.55 T30,10.55 T36,10.55 V17 H-12 Z"
                      fill="#fff"
                      opacity={0.45}
                    >
                      <animateTransform
                        attributeName="transform"
                        type="translate"
                        from="0 0"
                        to="-12 0"
                        dur="4.8s"
                        repeatCount="indefinite"
                      />
                    </path>
                  </S.CartWaterGroup>
                </>
              )}
            </BasketIcon>
          </S.CartButton>
        </S.IconStack>
      </S.ImageWrapper>

      <S.Info>
        {showCategory && product.categoryName && (
          <S.CategoryName>{product.categoryName}</S.CategoryName>
        )}
        {isClickable ? (
          <S.ProductName
            to={`/products/${product.id}`}
            aria-label={`${product.name} 상세 보기`}
            title={PRODUCT_NAME_KO[product.id]}
          >
            {product.name}
          </S.ProductName>
        ) : (
          <S.ProductNameStatic>{product.name}</S.ProductNameStatic>
        )}
        <S.Price>₩ {safePrice.toLocaleString("ko-KR")}</S.Price>
        {isClickable ? (
          <S.Rating
            to={`/products/${product.id}#review`}
            aria-label={`${product.name} 리뷰 보기`}
            title="리뷰로 이동"
          >
            <S.Star>
              <StarIcon width={12} height={12} />
            </S.Star>{" "}
            {safeRating.toFixed(1)}({safeCount})
          </S.Rating>
        ) : (
          <S.RatingStatic>
            <S.Star>
              <StarIcon width={12} height={12} />
            </S.Star>{" "}
            {safeRating.toFixed(1)}({safeCount})
          </S.RatingStatic>
        )}
      </S.Info>
    </S.Card>
  );
};

export default ProductCard;
