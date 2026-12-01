import { IconShare } from "@tabler/icons-react";
import { Button } from "../../styles/ProductDetail/ProductShareButton.styles";

const ProductShareButton = ({ onShare }) => {
  return (
    <Button
      type="button"
      onClick={onShare}
      aria-label="상품 공유하기"
      title="상품 공유하기"
    >
      <IconShare size={20} stroke={1.8} aria-hidden="true" />
    </Button>
  );
};

export default ProductShareButton;
