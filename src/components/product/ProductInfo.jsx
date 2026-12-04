import StarRating from "../common/StarRating";
import ProductShareButton from "./ProductShareButton";
import * as S from "../../styles/ProductDetail/ProductInfo.styles";

const ProductInfo = ({
  name,
  category = "",
  rating = 0,
  reviewCount = 0,
  price = 0,
  description = "",
  onShare,
  reviewError = false,
  reviewsLoaded = true,
}) => {
  const safeRating = Math.min(5, Math.max(0, Number(rating) || 0));
  const safePrice = Number(price) || 0;
  const safeCount = Number(reviewCount) || 0;

  return (
    <S.Wrapper>
      {category && <S.Category>{category}</S.Category>}

      <S.Title>{name}</S.Title>

      <S.RatingRow>
        {!reviewsLoaded ? (
          <span role="status">리뷰 정보 조회 중...</span>
        ) : reviewError ? (
          <span>리뷰 정보 조회 실패</span>
        ) : (
          <>
            <S.Stars>
              <StarRating value={safeRating} size={16} />
            </S.Stars>
            {safeRating.toFixed(1)} · 리뷰 {safeCount.toLocaleString("ko-KR")}개
          </>
        )}
      </S.RatingRow>

      <S.PriceRow>
        <S.Price>₩ {safePrice.toLocaleString("ko-KR")}</S.Price>
        <S.MobileShareSlot>
          <ProductShareButton onShare={onShare} />
        </S.MobileShareSlot>
      </S.PriceRow>

      {description && (
        <S.DescBox>
          <S.DescLabel>상품 설명</S.DescLabel>
          <S.DescText>{description}</S.DescText>
        </S.DescBox>
      )}

      <S.Divider />
    </S.Wrapper>
  );
};

export default ProductInfo;
