import { useState } from "react";
import { getSafeImageUrl } from "../../utils/safeImageUrl";

/**
 * 로딩에 실패하거나 src 가 없거나 허용되지 않은 URL이면 fallback 을 대신 렌더한다.
 * "어떤 src 가 실패했는지"를 저장해서, src 가 바뀌면 별도 초기화 없이
 * 자동으로 다시 시도한다.
 */
const SafeImage = ({
  src,
  alt = "",
  fallback = null,
  onError,
  ...imgProps
}) => {
  const [failedSrc, setFailedSrc] = useState(null);
  const safeSrc = getSafeImageUrl(src);

  if (!safeSrc || failedSrc === safeSrc) return fallback;

  const handleError = (e) => {
    setFailedSrc(safeSrc);
    onError?.(e);
  };

  const handleRef = (node) => {
    if (node && node.complete && node.naturalWidth === 0) {
      setFailedSrc(safeSrc);
    }
  };

  return (
    <img
      {...imgProps}
      ref={handleRef}
      src={safeSrc}
      alt={alt}
      onError={handleError}
    />
  );
};

export default SafeImage;
