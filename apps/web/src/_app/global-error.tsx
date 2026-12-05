'use client';

import './styles/globals.css';

import { ErrorPage, type ErrorPageProps } from '@/_pages/error';

import { geistMono, geistSans } from './fonts';

/**
 * 루트 레이아웃 자체가 실패했을 때 레이아웃 대신 그리는 문서. `html`·`body`와 전역 스타일을 직접 갖는다.
 * 테마 공급자가 없으므로 `html`에 테마 클래스가 없고, 토큰은 OS 설정(`prefers-color-scheme`)을 따른다.
 * 메타데이터를 내보낼 수 없어 React `<title>`로 제목을 단다.
 */
export function GlobalError(props: ErrorPageProps) {
  return (
    <html lang="ko">
      <body className={`${geistSans.variable} ${geistMono.variable}`}>
        <title>오류 · X5 견적</title>
        <ErrorPage {...props} fullReload />
      </body>
    </html>
  );
}
