import type { MetadataRoute } from 'next';

import { SITE_URL } from '@/shared/config/site';

/** 검색 로봇 안내. 프레임 렌더용 개발 화면(`/dev/*`)은 배포에서 404지만 목록에서도 뺀다. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: '*', allow: '/', disallow: '/dev/' },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
