'use client';

import { Button } from '@repo/ui/button';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef } from 'react';

import { FallbackScreen } from '@/shared/ui/fallback-screen';

export type ErrorPageProps = {
  error: unknown;
  /** 오류 경계 안을 다시 불러와 그린다(Next 16 `error.js`의 `retry`). */
  retry: () => void;
  /**
   * 처음 화면으로 갈 때 문서를 새로 연다. 루트 레이아웃이 실패한 `global-error`에서는
   * 클라이언트 이동이 깨진 레이아웃을 그대로 둘 수 있어서 켠다.
   */
  fullReload?: boolean;
};

/**
 * 화면을 그리다 오류가 났을 때의 안내. 서버 오류는 배포 빌드에서 메시지가 가려지고 `digest`만 오므로,
 * 문의할 때 쓸 수 있게 그 값만 보여 준다. 견적 화면에서는 선택이 주소에 들어 있어 다시 시도해도 이어진다고 알린다.
 * 화면이 바뀌면 초점이 사라지므로 제목으로 옮겨 화면 읽기가 제목을 읽게 한다. 다시 시도가 또 실패해도 같은 일이 생겨
 * 버튼이 아무 일도 하지 않은 것처럼 보이지 않는다.
 */
export function ErrorPage({ error, retry, fullReload = false }: ErrorPageProps) {
  const titleRef = useRef<HTMLHeadingElement>(null);
  const pathname = usePathname();
  const onEstimate = pathname?.startsWith('/estimate') ?? false;

  useEffect(() => {
    console.error(error);
    titleRef.current?.focus();
  }, [error]);

  const digest =
    error instanceof Error && 'digest' in error && typeof error.digest === 'string'
      ? error.digest
      : undefined;

  return (
    <FallbackScreen
      code="오류"
      codeHidden
      title="화면을 표시하지 못했습니다"
      titleRef={titleRef}
      description={
        <>
          일시적인 문제일 수 있습니다. 다시 시도해 주십시오.
          {onEstimate ? ' 지금까지 고른 사양은 주소에 남아 있어 그대로 이어집니다.' : null}
          {digest ? <span className="mt-2 block font-mono text-sm">오류 번호 {digest}</span> : null}
        </>
      }
      actions={
        <>
          <Button radius="pill" variant="primary" onClick={() => retry()}>
            다시 시도
          </Button>
          <Button asChild radius="pill" variant="secondary">
            {fullReload ? (
              // 루트 레이아웃이 실패한 상태라 클라이언트 이동 대신 문서를 새로 연다(`fullReload` 설명 참고).
              // eslint-disable-next-line @next/next/no-html-link-for-pages
              <a href="/">처음 화면으로</a>
            ) : (
              <Link href="/">처음 화면으로</Link>
            )}
          </Button>
        </>
      }
    />
  );
}
