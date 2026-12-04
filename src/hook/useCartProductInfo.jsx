import { useEffect, useMemo, useState } from "react";

import { getProductRaw, deriveBadgeFields } from "../api/productsApi";

export function getProductStatus(item, productInfoMap, productInfoReady) {
  if (!productInfoReady) return "loading";

  const product = productInfoMap[item.productId];

  if (!product) return "error";
  if (product.stock === 0) return "soldOut";
  if (item.quantity > product.stock) return "insufficient";

  return "available";
}

function useCartProductInfo(cartItems, enabled, user) {
  const [result, setResult] = useState(null);
  const [retryCount, setRetryCount] = useState(0);
  const productIdsKey = [
    ...new Set(cartItems.map((item) => String(item.productId))),
  ]
    .sort()
    .join(",");

  const context = useMemo(
    () => ({
      productIdsKey,
      enabled,
      user,
      retryCount,
    }),
    [productIdsKey, enabled, user, retryCount],
  );

  useEffect(() => {
    if (!context.enabled || !context.productIdsKey) return;

    let alive = true;

    const loadProductInfo = async () => {
      const productIds = context.productIdsKey.split(",");

      const results = await Promise.all(
        productIds.map(async (id) => {
          try {
            const product = await getProductRaw(id);

            if (
              String(product?.id) !== id ||
              !Number.isInteger(product?.stock) ||
              product.stock < 0
            ) {
              throw new Error("상품 재고 응답 오류");
            }

            return [
              id,
              {
                ...deriveBadgeFields(product),
                stock: product.stock,
              },
            ];
          } catch {
            return [id, null];
          }
        }),
      );

      if (!alive) return;

      setResult({
        context,
        productInfoMap: Object.fromEntries(results),
      });
    };

    loadProductInfo();

    return () => {
      alive = false;
    };
  }, [context]);

  const isCurrentResult = result?.context === context;
  const productInfoReady = enabled && (!productIdsKey || isCurrentResult);
  const productInfoMap = isCurrentResult ? result.productInfoMap : {};

  const retryProductInfo = () => {
    setRetryCount((count) => count + 1);
  };

  return {
    productInfoMap,
    productInfoReady,
    retryProductInfo,
  };
}

export default useCartProductInfo;
