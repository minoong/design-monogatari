import type { ReactNode, Ref } from 'react';

import { BrandLogo } from './brand-logo';

/**
 * 없는 주소·오류처럼 본 화면 대신 보이는 안내 화면의 틀. 문서 앱의 404와 같은 구성(작은 코드, 제목, 설명, 버튼)이고,
 * 위에는 견적 헤더와 같은 높이·여백·글자 크기의 로고를 둬서 `/estimate`에서 넘어와도 로고 자리가 움직이지 않는다.
 * 테마 공급자가 없는 `global-error`에서도 쓰므로 테마 전환 버튼은 두지 않는다(그때는 OS 설정을 따른다).
 */
export function FallbackScreen({
  code,
  codeHidden = false,
  title,
  titleRef,
  description,
  actions,
}: {
  code: string;
  /** 코드가 제목을 되풀이할 뿐이면 화면 읽기에서 뺀다(오류 화면). 404 같은 상태 코드는 읽게 둔다. */
  codeHidden?: boolean;
  title: string;
  /** 넘기면 제목이 프로그램으로 초점을 받을 수 있다(`tabIndex={-1}`). 오류로 화면이 바뀐 뒤 초점을 옮길 때 쓴다. */
  titleRef?: Ref<HTMLHeadingElement>;
  description: ReactNode;
  actions: ReactNode;
}) {
  return (
    <div className="bg-background text-foreground flex min-h-dvh flex-col">
      <header className="border-border split:h-16 flex h-14 shrink-0 items-center border-b px-4 lg:px-6">
        <BrandLogo label="X5 견적" className="text-body" />
      </header>
      <main className="mx-auto flex w-full max-w-xl flex-1 flex-col items-center justify-center px-4 py-24 text-center break-keep">
        <p
          aria-hidden={codeHidden || undefined}
          className="text-primary dark:text-primary-on-dark m-0 font-mono text-sm font-medium"
        >
          {code}
        </p>
        <h1
          ref={titleRef}
          tabIndex={titleRef ? -1 : undefined}
          className="m-0 mt-3 text-3xl font-medium tracking-tight text-balance outline-none md:text-4xl"
        >
          {title}
        </h1>
        <p className="text-muted-foreground mt-4 mb-0 text-base leading-7 text-pretty">
          {description}
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">{actions}</div>
      </main>
    </div>
  );
}
