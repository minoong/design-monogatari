import localFont from 'next/font/local';

// 루트 레이아웃과 `global-error`(레이아웃을 대신하는 문서)가 같은 글꼴을 쓴다.
export const geistSans = localFont({
  src: './fonts/GeistVF.woff',
  variable: '--font-geist-sans',
});
export const geistMono = localFont({
  src: './fonts/GeistMonoVF.woff',
  variable: '--font-geist-mono',
});
