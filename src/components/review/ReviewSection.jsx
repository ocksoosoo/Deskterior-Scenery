import { useState } from "react";
import ReviewForm from "./ReviewForm";
import ReviewSummary from "./ReviewSummary";
import ReviewList from "./ReviewList";
import * as S from "../../styles/ProductDetail/Review.styles";

//리뷰 영역 UI.

const ReviewSection = ({
  reviews = [],
  average = 0,
  isLoggedIn = false,
  onCreate,
  onUpdate,
  onDelete,
  reviewError = false,
  reviewsLoaded = true,
}) => {
  const [editingId, setEditingId] = useState(null);

  const editingReview =
    editingId == null
      ? undefined
      : reviews.find((review) => review.id === editingId);

  const handleSubmit = async (payload) => {
    if (editingId != null) {
      await onUpdate?.(editingId, payload);
      setEditingId(null);
    } else {
      await onCreate?.(payload);
    }
  };

  const handleDelete = (id) => {
    if (editingId === id) setEditingId(null);
    onDelete?.(id);
  };

  return (
    <S.Section id="review">
      <S.Header>
        <S.Title>Reviews</S.Title>
        <S.Subtitle>
          구매한 상품에 대한 평가를 남기고 다른 사용자의 리뷰를 확인해 보세요.
        </S.Subtitle>
      </S.Header>
      <ReviewForm
        key={editingId ?? "new"}
        isLoggedIn={isLoggedIn}
        defaultValue={editingReview}
        onSubmit={handleSubmit}
        onCancel={() => setEditingId(null)}
      />
      {!reviewsLoaded ? (
        <S.EmptyState>
          <S.EmptyText role="status">리뷰를 불러오는 중입니다.</S.EmptyText>
        </S.EmptyState>
      ) : reviewError ? (
        <S.EmptyState role="alert">
          <S.EmptyIcon aria-hidden="true" />
          <S.EmptyText>리뷰를 불러오지 못했습니다.</S.EmptyText>
          <S.EmptyText>새로고침 후 다시 시도해주세요.</S.EmptyText>
        </S.EmptyState>
      ) : (
        <>
          <ReviewSummary average={average} count={reviews.length} />
          <ReviewList
            reviews={reviews}
            isLoggedIn={isLoggedIn}
            onEdit={setEditingId}
            onDelete={handleDelete}
          />
        </>
      )}
    </S.Section>
  );
};

export default ReviewSection;
