import './styles/globals.css';

import { TooltipProvider } from '@repo/ui/tooltip';
import type { Metadata } from 'next';

import { SITE_DESCRIPTION, SITE_NAME, SITE_TITLE, SITE_URL } from '@/shared/config/site';

import { geistMono, geistSans } from './fonts';
import { ThemeProvider } from './ui/theme-provider';

// 공유 이미지(`app/opengraph-image.jpg`)와 아이콘(`app/icon.svg`, `app/apple-icon.png`)은 파일 규칙으로 붙는다.
export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: SITE_TITLE, template: `%s · ${SITE_NAME}` },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  openGraph: {
    type: 'website',
    locale: 'ko_KR',
    siteName: SITE_NAME,
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
  },
  twitter: { card: 'summary_large_image' },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ko" suppressHydrationWarning>
      <body className={`${geistSans.variable} ${geistMono.variable}`}>
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          {/* 툴팁의 열림 지연은 앱 전체가 같다(마우스를 올리면 0.4초 뒤, 옆으로 옮기면 바로). */}
          <TooltipProvider>{children}</TooltipProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
