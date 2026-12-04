import { CategoriesSection } from "../../components/home/CategoriesSection";
import { HeroSection } from "../../components/home/HeroSection";
import { DeskCurationSection } from "../../components/home/DeskCurationSection";
import { ProductSection } from "../../components/home/ProductSection";
import { useEffect, useState } from "react";
import { useLocation } from "react-router";
import { getMain } from "../../api/mainApi";
import useLoadingStore from "../../store/UseLoadingStore";
import useCategoriesStore from "../../store/categoriesStore";
import {
  CategoriesContainer,
  CategoriesInner,
  SectionTitle,
} from "../../styles/MainStyles/CategoriesSection.styles";

export default function HomePage() {
  const location = useLocation();
  const finishPageLoading = useLoadingStore((state) => state.finishPageLoading);
  const [mainImages, setMainImages] = useState([]);
  const categoryItems = mainImages.filter((item) => item.categoryId);
  const styleItems = mainImages.filter((item) => item.styleId);
  // 스토어가 앱 전체에서 딱 한 번만 요청/캐시하므로, 다른 페이지에서 이미
  // 불러왔다면 여기선 다시 요청하지 않고 캐시된 값을 그대로 씀
  const categories = useCategoriesStore((state) => state.categories) ?? [];
  const fetchCategories = useCategoriesStore((state) => state.fetchCategories);
  const [homeReady, setHomeReady] = useState(false);
  const [productsReady, setProductsReady] = useState(false);
  const [homeError, setHomeError] = useState(false);

  useEffect(() => {
    let alive = true;

    const fetchHomeData = async () => {
      try {
        const [mainResponse] = await Promise.all([
          getMain(),
          fetchCategories(),
        ]);

        if (
          mainResponse?.success === false ||
          !Array.isArray(mainResponse?.data?.images)
        ) {
          throw new Error("홈 데이터 응답 오류");
        }

        const images = mainResponse.data.images;

        if (!alive) return;

        setMainImages(images);
        setHomeError(false);
      } catch {
        if (alive) setHomeError(true);
      } finally {
        if (alive) {
          setHomeReady(true);
        }
      }
    };

    fetchHomeData();

    return () => {
      alive = false;
    };
  }, [fetchCategories]);

  useEffect(() => {
    if (!homeReady || !productsReady) {
      return;
    }

    finishPageLoading(location.pathname);
  }, [homeReady, productsReady, location.pathname, finishPageLoading]);

  return (
    <>
      <main>
        <HeroSection />
        {homeError ? (
          <CategoriesContainer>
            <CategoriesInner>
              <SectionTitle>홈 콘텐츠</SectionTitle>
              <p role="alert">
                홈 정보를 불러오지 못했습니다. 새로고침 후 다시 시도해주세요.
              </p>
            </CategoriesInner>
          </CategoriesContainer>
        ) : (
          <>
            <CategoriesSection items={categoryItems} categories={categories} />
            <DeskCurationSection items={styleItems} categories={categories} />
          </>
        )}
        <ProductSection onInitialLoadComplete={setProductsReady} />
      </main>
    </>
  );
}
