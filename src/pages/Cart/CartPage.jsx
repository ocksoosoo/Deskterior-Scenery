import { useState, useEffect, useRef } from "react";
import useAuthStore from "../../store/UseAuthStore";
import { Link, useLocation } from "react-router";
import useCartStore from "../../store/cartStore";
import useCartProductInfo, {
  getProductStatus,
} from "../../hook/useCartProductInfo";
import { createAuthSessionGuard } from "../../utils/createAuthSessionGuard";
import CartItem from "../../components/cart/CartItem";
import CartSummary from "../../components/cart/CartSummary";
import EmptyCart from "../../components/cart/EmptyCart";
import Modal from "../../components/common/Modal";
import PaymentModal from "../../components/common/PaymentModal";
import RecommendItems from "../../components/cart/RecommendItems";
import useLoadingStore from "../../store/UseLoadingStore";
import { ContinueButton } from "../../styles/CartStyles/EmptyCart.styles";
import {
  showSuccessToast,
  showFailToast,
} from "../../components/common/ShowToast";
import {
  CartContainer,
  TitleWrapper,
  Course,
  BreadcrumbLink,
  PageTitle,
  ActionBar,
  SelectAllLabel,
  SelectAllCheckbox,
  ClearAllButton,
  ItemListSection,
  LeftActionGroup,
  SelectedDeleteButton,
  CartNotice,
} from "../../styles/CartStyles/CartPage.styles";

const CartPage = () => {
  const user = useAuthStore((s) => s.user);
  const authStatus = useAuthStore((s) => s.authStatus);
  const cartItems = useCartStore((s) => s.cartItems);
  const cartFetchError = useCartStore((s) => s.cartFetchError);
  const isCartLoading = useCartStore((s) => s.isLoading);
  const isMerging = useCartStore((s) => s.isMerging);
  const memberCartLoaded = useCartStore((s) => s.memberCartLoaded);
  const fetchCart = useCartStore((s) => s.fetchCart);
  const increaseQuantity = useCartStore((s) => s.increaseQuantity);
  const decreaseQuantity = useCartStore((s) => s.decreaseQuantity);
  const removeItem = useCartStore((s) => s.removeItem);
  const clearCart = useCartStore((s) => s.clearCart);
  const isCartMutating = useCartStore((s) => s.isCartMutating);
  const removeSelectedItems = useCartStore((s) => s.removeSelectedItems);
  const unselectedItemIds = useCartStore((s) => s.unselectedItemIds);
  const toggleItemSelection = useCartStore((s) => s.toggleItemSelection);
  const setAllSelected = useCartStore((s) => s.setAllSelected);
  const { pathname } = useLocation();
  const finishPageLoading = useLoadingStore((state) => state.finishPageLoading);
  const [isClearModalOpen, setIsClearModalOpen] = useState(false);
  const [paymentSelection, setPaymentSelection] = useState(null);
  const [isPaying, setIsPaying] = useState(false);
  const paymentPendingRef = useRef(false);
  const hasCartFetchError = Boolean(user && cartFetchError);

  // 장바구니 조회 완료 여부
  const cartLoaded =
    authStatus === "unauthenticated" ||
    (authStatus === "authenticated" &&
      Boolean(user) &&
      !isCartLoading &&
      !isMerging &&
      (memberCartLoaded || hasCartFetchError));

  useEffect(() => {
    if (authStatus !== "authenticated" || !user) return;

    fetchCart();
  }, [authStatus, user, fetchCart]);

  // 상품 정보 및 재고 조회
  const { productInfoMap, productInfoReady, retryProductInfo } =
    useCartProductInfo(cartItems, cartLoaded && !hasCartFetchError, user);
  const getStockStatus = (item) =>
    getProductStatus(item, productInfoMap, productInfoReady);

  useEffect(() => {
    if (!cartLoaded) return;
    if (!hasCartFetchError && !productInfoReady) return;

    finishPageLoading(pathname);
  }, [
    cartLoaded,
    hasCartFetchError,
    productInfoReady,
    pathname,
    finishPageLoading,
  ]);

  // 재고가 확인된 구매 가능 상품만 선택 대상에 포함
  const availableItems = cartItems.filter(
    (item) => getStockStatus(item) === "available",
  );

  const checkedItems = availableItems
    .map((item) => item.cartItemId)
    .filter((id) => !unselectedItemIds.includes(id));
  const isAllChecked =
    availableItems.length > 0 && checkedItems.length === availableItems.length;
  const hasProductInfoError = cartItems.some(
    (item) => getStockStatus(item) === "error",
  );
  const hasInsufficientStock = cartItems.some(
    (item) => getStockStatus(item) === "insufficient",
  );
  const isAllSoldOut =
    cartItems.length > 0 &&
    cartItems.every((item) => getStockStatus(item) === "soldOut");
  const isCheckoutDisabled =
    !cartLoaded ||
    hasCartFetchError ||
    !productInfoReady ||
    checkedItems.length === 0 ||
    isPaying ||
    isCartMutating;

  // 결제 모달을 열었을 때의 상품 정보와 비교하기 위한 값
  const paymentKey = JSON.stringify(
    cartItems
      .filter((item) => checkedItems.includes(item.cartItemId))
      .map((item) => [
        item.cartItemId,
        item.productId,
        item.quantity,
        item.price,
      ]),
  );

  const handleToggleCheck = (id) => {
    if (!availableItems.some((item) => item.cartItemId === id)) return;

    toggleItemSelection(id);
  };

  const handleToggleAllCheck = () => {
    if (availableItems.length === 0) return;

    if (isAllChecked) {
      // 모두 해제
      setAllSelected(
        false,
        availableItems.map((item) => item.cartItemId),
      );
    } else {
      // 모두 선택
      setAllSelected(true);
    }
  };

  // 삭제 로직
  const handleDelete = async (id) => {
    const isSessionChanged = createAuthSessionGuard();

    try {
      const result = await removeItem(id);
      if (!result || isSessionChanged()) return;
      showSuccessToast("장바구니에서 삭제했습니다.");
    } catch (err) {
      if (isSessionChanged()) return;
      showFailToast(err.message || "삭제에 실패했습니다.");
    }
  };

  const handleRemoveSelected = async () => {
    if (useCartStore.getState().isCartMutating) return;
    if (checkedItems.length === 0) {
      showFailToast("삭제할 상품을 선택해주세요.");
      return;
    }

    const isSessionChanged = createAuthSessionGuard();

    try {
      const result = await removeSelectedItems(checkedItems);
      if (!result || isSessionChanged()) return;
      showSuccessToast("선택한 상품을 삭제했습니다.");
    } catch (err) {
      if (isSessionChanged()) return;
      showFailToast(err.message || "선택 삭제에 실패했습니다.");
    }
  };

  const confirmClearAll = async () => {
    if (useCartStore.getState().isCartMutating) return;

    const isSessionChanged = createAuthSessionGuard();

    try {
      const result = await clearCart();
      if (!result || isSessionChanged()) return;
      showSuccessToast("장바구니를 비웠습니다.");
    } catch (err) {
      if (isSessionChanged()) return;
      showFailToast(err.message || "전체 삭제에 실패했습니다.");
    } finally {
      setIsClearModalOpen(false);
    }
  };

  const handleIncrease = async (id) => {
    if (useCartStore.getState().isCartMutating) return;
    const item = useCartStore
      .getState()
      .cartItems.find((item) => item.cartItemId === id);
    if (!item) return;
    const stock = productInfoMap[item.productId]?.stock;
    if (
      getStockStatus(item) !== "available" ||
      !Number.isInteger(stock) ||
      item.quantity >= stock
    ) {
      return;
    }

    const isSessionChanged = createAuthSessionGuard();

    try {
      await increaseQuantity(id);
    } catch (err) {
      if (isSessionChanged()) return;
      showFailToast(err.message || "수량 변경에 실패했습니다.");
    }
  };

  const handleDecrease = async (id) => {
    if (useCartStore.getState().isCartMutating) return;

    const item = useCartStore
      .getState()
      .cartItems.find((item) => item.cartItemId === id);

    if (!item || item.quantity <= 1) return;
    const stockStatus = getStockStatus(item);
    if (stockStatus !== "available" && stockStatus !== "insufficient") {
      return;
    }

    const isSessionChanged = createAuthSessionGuard();

    try {
      await decreaseQuantity(id);
    } catch (err) {
      if (isSessionChanged()) return;
      showFailToast(err.message || "수량 변경에 실패했습니다.");
    }
  };

  // 결제 모달 열기
  const handleCheckout = () => {
    if (paymentPendingRef.current || useCartStore.getState().isCartMutating) {
      return;
    }

    if (!user) {
      showFailToast("로그인이 필요한 서비스입니다.");
      return;
    }

    if (!cartLoaded || hasCartFetchError) {
      showFailToast("장바구니를 다시 확인해주세요.");
      return;
    }

    if (!productInfoReady) {
      showFailToast("상품 정보를 확인 중입니다.");
      return;
    }

    if (isAllSoldOut) {
      showFailToast("품절된 상품은 결제할 수 없습니다.");
      return;
    }

    if (checkedItems.length === 0) {
      showFailToast("결제할 상품을 선택해주세요.");
      return;
    }

    setPaymentSelection({
      key: paymentKey,
      isSessionChanged: createAuthSessionGuard(),
    });
  };

  // 결제 확인
  const confirmPayment = async () => {
    if (
      !paymentSelection ||
      paymentPendingRef.current ||
      useCartStore.getState().isCartMutating
    ) {
      return;
    }

    if (paymentSelection.isSessionChanged()) {
      setPaymentSelection(null);
      return;
    }

    if (!user || isCheckoutDisabled || paymentSelection.key !== paymentKey) {
      setPaymentSelection(null);
      showFailToast("상품 정보가 변경되었습니다. 다시 확인해주세요.");
      return;
    }

    const isSessionChanged = createAuthSessionGuard();
    paymentPendingRef.current = true;
    setIsPaying(true);
    setPaymentSelection(null);

    try {
      const result = await removeSelectedItems(checkedItems);
      if (!result || isSessionChanged()) return;
      showSuccessToast("결제가 완료되었습니다.");
    } catch (err) {
      if (isSessionChanged()) return;
      showFailToast(err.message || "결제 처리에 실패했습니다.");
    } finally {
      paymentPendingRef.current = false;
      setIsPaying(false);
    }
  };

  const subtotal = cartItems
    .filter((item) => checkedItems.includes(item.cartItemId))
    .reduce((sum, item) => sum + item.price * item.quantity, 0);

  const deliveryFee = subtotal === 0 ? 0 : subtotal >= 80000 ? 0 : 3000;
  const total = subtotal + deliveryFee;

  return (
    <>
      <CartContainer>
        <TitleWrapper>
          <Course>
            <BreadcrumbLink as={Link} to="/" title="홈으로 이동">
              Home
            </BreadcrumbLink>{" "}
            &gt; Cart
          </Course>

          <PageTitle>Cart</PageTitle>
        </TitleWrapper>

        {cartLoaded && !hasCartFetchError && cartItems.length > 0 && (
          <ActionBar>
            <LeftActionGroup>
              <SelectAllLabel>
                <SelectAllCheckbox
                  type="checkbox"
                  checked={isAllChecked}
                  disabled={availableItems.length === 0 || isCartMutating}
                  onChange={handleToggleAllCheck}
                  aria-label="전체 상품 선택"
                />
                Selected All
              </SelectAllLabel>

              <SelectedDeleteButton
                disabled={isCartMutating}
                onClick={handleRemoveSelected}
              >
                Selected Delete
              </SelectedDeleteButton>
            </LeftActionGroup>

            <ClearAllButton
              disabled={isCartMutating}
              onClick={() => setIsClearModalOpen(true)}
            >
              All Delete
            </ClearAllButton>
          </ActionBar>
        )}

        {!cartLoaded ? (
          <CartNotice role="status">장바구니를 불러오는 중입니다.</CartNotice>
        ) : hasCartFetchError ? (
          <CartNotice>
            <p role="alert">{cartFetchError}</p>

            <ContinueButton type="button" onClick={() => fetchCart()}>
              다시 시도
            </ContinueButton>
          </CartNotice>
        ) : cartItems.length === 0 ? (
          <EmptyCart />
        ) : (
          <div>
            <ItemListSection>
              {cartItems.map((item, index) => {
                const stockStatus = getStockStatus(item);

                const productInfo = productInfoMap[item.productId];

                return (
                  <CartItem
                    key={item.cartItemId}
                    item={item}
                    isChecked={checkedItems.includes(item.cartItemId)}
                    isPriority={index === 0}
                    isSoldOut={stockStatus === "soldOut"}
                    isBest={Boolean(productInfo?.isBest)}
                    isNew={Boolean(productInfo?.isNew)}
                    stock={productInfo?.stock}
                    stockStatus={stockStatus}
                    onToggleCheck={handleToggleCheck}
                    onIncrease={handleIncrease}
                    onDecrease={handleDecrease}
                    onDelete={handleDelete}
                    isCartMutating={isCartMutating}
                  />
                );
              })}
            </ItemListSection>

            {hasProductInfoError && (
              <CartNotice>
                <p role="alert">
                  재고를 확인하지 못한 상품은 결제 대상에서 제외됩니다.
                </p>

                <ContinueButton type="button" onClick={retryProductInfo}>
                  상품 정보 다시 조회
                </ContinueButton>
              </CartNotice>
            )}

            {hasInsufficientStock && (
              <CartNotice role="status">
                재고가 부족한 상품의 수량을 확인해주세요.
              </CartNotice>
            )}

            <CartSummary
              subtotal={subtotal}
              deliveryFee={deliveryFee}
              total={total}
              isAllSoldOut={isAllSoldOut}
              isCheckoutDisabled={isCheckoutDisabled}
              onCheckout={handleCheckout}
            />
          </div>
        )}
      </CartContainer>

      {cartLoaded && !hasCartFetchError && (
        <RecommendItems cartLoaded={cartLoaded} />
      )}

      {isClearModalOpen && (
        <Modal
          title="All Delete?"
          description="정말 모두 지우시겠습니까?"
          confirmText="Delete"
          confirmTitle="전체 삭제"
          confirmDisabled={isCartMutating}
          onClose={() => setIsClearModalOpen(false)}
          onConfirm={confirmClearAll}
        />
      )}

      {paymentSelection && (
        <PaymentModal
          onClose={() => setPaymentSelection(null)}
          onConfirm={confirmPayment}
        />
      )}
    </>
  );
};

export default CartPage;
