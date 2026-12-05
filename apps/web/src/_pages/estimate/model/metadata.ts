import type { Metadata } from 'next';

/**
 * `/estimate` 메타데이터. 제목은 루트의 `%s · X5 견적` 틀에 들어간다.
 * `openGraph`는 정하지 않는다: 세그먼트끼리는 얕게 합쳐져서, 여기서 정하면 루트의 공유 이미지
 * (`app/opengraph-image.jpg`)가 빠진 카드가 된다. 공유 카드는 인트로와 같다.
 */
export const estimateMetadata: Metadata = {
  title: '견적 만들기',
  description:
    '모델, 외장 색상, 휠, 시트, 내장, 선택 품목을 차례로 고르면 3D 차량과 예상 가격이 바로 바뀝니다. 가상의 X5 견적이며 BMW와 무관합니다.',
};
