import '../src/styles/globals.css';
import './docs.css';

import type { Decorator, Preview } from '@storybook/react-vite';

import { cn } from '../src/lib/cn';

function resolveTheme(value: unknown): 'light' | 'dark' {
  return value === 'dark' || value === '다크' ? 'dark' : 'light';
}

function applyHtmlTheme(theme: 'light' | 'dark') {
  const root = document.documentElement;
  root.classList.toggle('dark', theme === 'dark');
  root.classList.toggle('light', theme === 'light');
  root.style.colorScheme = theme;
}

const ThemeDecorator: Decorator = (Story, context) => {
  const theme = resolveTheme(context.globals.theme);
  const isFoundations = context.title.startsWith('파운데이션/');
  const isFullscreen = context.parameters.layout === 'fullscreen';

  applyHtmlTheme(theme);

  return (
    <div
      className={cn(
        'bg-background text-foreground',
        isFullscreen ? 'min-h-svh w-full' : 'rounded-lg p-8',
        isFoundations ? 'w-full max-w-5xl' : !isFullscreen && 'min-w-80',
      )}
    >
      <Story />
    </div>
  );
};

// 처음 열 때 미리보기 테마를 OS 설정에 맞춘다(바깥 틀 테마도 OS를 따른다, manager.ts). 이후에는 툴바에서 바꾼다.
const prefersDark =
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches;

const preview: Preview = {
  initialGlobals: { theme: prefersDark ? 'dark' : 'light' },
  globalTypes: {
    theme: {
      description: '테마',
      defaultValue: 'light',
      toolbar: {
        title: '테마',
        icon: 'circlehollow',
        items: [
          { value: 'light', title: '라이트', icon: 'sun' },
          { value: 'dark', title: '다크', icon: 'moon' },
        ],
        dynamicTitle: true,
      },
    },
  },
  parameters: {
    layout: 'centered',
    backgrounds: { disable: true },
    options: {
      storySort: {
        // 사이드바: 파운데이션 → 컴포넌트(쓰임별 폴더) → 데모. 폴더 안 순서는 자주 쓰는 것부터, 나머지는 이름순.
        order: [
          '파운데이션',
          ['소개', '색', '타이포그래피', '보더', '라운딩', '아이콘', '모션'],
          '컴포넌트',
          [
            '액션',
            ['버튼', '아이콘버튼', '복사 버튼', '떠 있는 내비'],
            '입력',
            [
              '라벨',
              '입력',
              '필드',
              '체크박스',
              '라디오',
              '스위치',
              '스위치 필드',
              '네이티브 셀렉트',
              '세그먼트',
            ],
            '견적 선택',
            ['옵션 행', '패키지 행', '색 칩 그룹', '스테퍼', '가격 막대'],
            '표시',
            [
              '배지',
              '카드',
              '목록',
              '데이터 표',
              '금액',
              ['기본', '견적헤더', '견적합계', '폭고정', '뷰포트진입'],
              '변경 비교',
            ],
            '피드백',
            ['안내', '알림 토스트', '툴팁', '진행률', '스켈레톤'],
            '오버레이',
            ['다이얼로그', '시트'],
            '모션',
            ['등장 (Presence)', '변형 (Morph)', '리빌', '글자 롤', '스크롤시퀀스', '패럴렉스'],
          ],
          '데모',
        ],
      },
    },
    controls: {
      matchers: {
        color: /(background|color)$/i,
        date: /Date$/i,
      },
    },
  },
  decorators: [ThemeDecorator],
};

export default preview;
