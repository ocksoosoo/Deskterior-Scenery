import { HeartIcon } from "../icons/Icons";
import ProductShareButton from "./ProductShareButton";
import { getWishLabel, getCheckoutText, getCheckoutTitle } from "./ctaLabels";
import * as S from "../../styles/ProductDetail/PurchaseBox.styles";

const PurchaseBox = ({
  quantity = 1,
  unitPrice = 0,
  onQuantityChange,
  onAddToCart,
  onCheckout,
  onShare,
  isWished = false,
  onToggleWish,
  wishPending = false,
  maxQuantity = 99,
  isSubmitting = false,
  soldOut = false,
}) => {
  const safeQty = Math.min(
    maxQuantity,
    Math.max(1, Math.floor(Number(quantity) || 1)),
  );

  const totalPrice = unitPrice * safeQty;
  const decrease = () => onQuantityChange(Math.max(1, safeQty - 1));
  const increase = () => onQuantityChange(Math.min(maxQuantity, safeQty + 1));

  return (
    <S.Wrapper>
      <S.Stepper>
        <S.StepButton
          type="button"
          onClick={decrease}
          disabled={safeQty <= 1}
          aria-label="수량 감소"
          title="수량 감소"
        >
          −
        </S.StepButton>
        <S.Qty aria-live="polite">{safeQty}</S.Qty>
        <S.StepButton
          type="button"
          onClick={increase}
          disabled={safeQty >= maxQuantity}
          aria-label="수량 증가"
          title="수량 증가"
        >
          +
        </S.StepButton>
      </S.Stepper>

      <S.TotalPriceRow>
        <span>총 상품 금액</span>
        <strong aria-live="polite">{totalPrice.toLocaleString()}원</strong>
      </S.TotalPriceRow>

      <S.ButtonRow>
        <S.CartButton
          type="button"
          onClick={onAddToCart}
          disabled={isSubmitting}
          title="장바구니 담기"
        >
          Add to Cart
        </S.CartButton>
        <S.WishButton
          type="button"
          onClick={onToggleWish}
          disabled={wishPending}
          aria-label={getWishLabel(isWished)}
          aria-pressed={isWished}
          title={getWishLabel(isWished)}
        >
          <HeartIcon filled={isWished} width={24} height={24} />
        </S.WishButton>
        <ProductShareButton onShare={onShare} />
      </S.ButtonRow>

      <S.CheckoutButton
        type="button"
        onClick={onCheckout}
        disabled={isSubmitting || soldOut}
        title={getCheckoutTitle(soldOut)}
      >
        {getCheckoutText(soldOut)}
      </S.CheckoutButton>
    </S.Wrapper>
  );
};

export default PurchaseBox;
