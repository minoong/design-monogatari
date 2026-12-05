import type { MetadataRoute } from 'next';

import { SITE_URL } from '@/shared/config/site';

/** 공개 화면은 인트로(`/`)와 견적(`/estimate`) 두 개다. 견적 쿼리가 붙은 주소는 같은 화면이라 넣지 않는다. */
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: SITE_URL, changeFrequency: 'monthly', priority: 1 },
    { url: `${SITE_URL}/estimate`, changeFrequency: 'monthly', priority: 0.8 },
  ];
}
