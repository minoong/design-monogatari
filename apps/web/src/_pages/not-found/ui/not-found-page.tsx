import { Button } from '@repo/ui/button';
import Link from 'next/link';

import { FallbackScreen } from '@/shared/ui/fallback-screen';

/** 없는 주소의 안내 화면. Next 기본 영어 404 대신 한국어로 보이고 견적과 인트로로 돌아갈 길을 준다. */
export function NotFoundPage() {
  return (
    <FallbackScreen
      code="404"
      title="페이지를 찾을 수 없습니다"
      description="주소가 바뀌었거나 없는 페이지입니다. 견적을 새로 시작하시거나 처음 화면으로 이동하십시오."
      actions={
        <>
          <Button asChild radius="pill" variant="primary">
            <Link href="/estimate">견적 시작하기</Link>
          </Button>
          <Button asChild radius="pill" variant="secondary">
            <Link href="/">처음 화면으로</Link>
          </Button>
        </>
      }
    />
  );
}
