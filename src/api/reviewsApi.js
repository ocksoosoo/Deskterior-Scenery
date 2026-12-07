import { clientApi } from "./clientApi";
import { getProductIdSegment, getResourceIdSegment } from "../utils/productId";

const getReviewData = (res, fallbackMessage) => {
  if (res?.success === false) throw new Error(res.message || fallbackMessage);

  return res?.data;
};

// 리뷰 목록 — GET /products/{productId}/reviews
export async function getReviews(productId) {
  const safeProductId = getProductIdSegment(productId);
  const res = await clientApi(`/products/${safeProductId}/reviews`);

  return getReviewData(res, "리뷰를 불러오지 못했습니다.");
}

// 리뷰 작성 — POST /products/{productId}/reviews (로그인 필요)
export async function createReview(productId, body) {
  const safeProductId = getProductIdSegment(productId);
  const res = await clientApi(`/products/${safeProductId}/reviews`, {
    method: "POST",
    body: JSON.stringify(body),
  });

  return getReviewData(res, "리뷰 등록에 실패했습니다.");
}

// 리뷰 수정 — PATCH /reviews/{reviewId} (본인만)
export async function updateReview(reviewId, body) {
  const safeReviewId = getResourceIdSegment(reviewId, "리뷰");
  const res = await clientApi(`/reviews/${safeReviewId}`, {
    method: "PATCH",
    body: JSON.stringify(body),
  });

  return getReviewData(res, "리뷰 수정에 실패했습니다.");
}

// 리뷰 삭제 — DELETE /reviews/{reviewId} (본인만)
export async function deleteReview(reviewId) {
  const safeReviewId = getResourceIdSegment(reviewId, "리뷰");
  const res = await clientApi(`/reviews/${safeReviewId}`, {
    method: "DELETE",
  });

  return getReviewData(res, "리뷰 삭제에 실패했습니다.");
}
