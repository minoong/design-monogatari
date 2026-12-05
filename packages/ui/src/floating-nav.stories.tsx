import type { Meta, StoryObj } from '@storybook/react-vite';
import { useEffect, useState } from 'react';

import { Button } from './button';
import { FloatingNav, FloatingNavLink, FloatingNavLinks } from './floating-nav';
import { noControls } from './storybook/arg-types';

const SECTIONS = [
  { id: 'story-design', label: '디자인', body: '어느 각도에서 봐도 같은 비례를 유지합니다.' },
  {
    id: 'story-specs',
    label: '사양',
    body: '파워트레인 두 가지와 19·20·21인치 휠을 고를 수 있습니다.',
  },
  { id: 'story-build', label: '구성', body: '색과 휠을 바꾸면 바로 칠해집니다.' },
  { id: 'story-price', label: '가격', body: '취득세와 부대비용을 더한 예상 금액을 보여 드립니다.' },
];

const meta = {
  title: '컴포넌트/액션/떠 있는 내비',
  component: FloatingNav,
  tags: ['autodocs'],
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component:
          '화면 위에 떠 있는 캡슐 모양의 헤더입니다. 맨 위에서는 여백 안 전체 폭에 바탕이 투명하고, 48px 넘게 내리면 0.45초(`DURATION.slow`)에 걸쳐 본문 폭으로 좁아지며 반투명 바탕·흐림·헤어라인 테두리가 깔립니다(그림자는 쓰지 않습니다). `FloatingNavLinks`는 링크 묶음에 알약 하나를 두고, 지금 링크(`value`)에 놓였다가 마우스나 키보드 초점이 간 링크로 미끄러집니다(`SPRING.settle`). 감소 모션이면 캡슐은 바로 바뀌고 알약은 바로 옮겨 갑니다. 링크 묶음은 `nav`라서 `aria-label`로 이름을 꼭 주십시오.',
      },
    },
  },
  args: { children: null },
  argTypes: {
    ...noControls('children', 'filled', 'barClassName'),
    position: { control: 'inline-radio', options: ['fixed', 'sticky', 'static'] },
  },
} satisfies Meta<typeof FloatingNav>;

export default meta;

type Story = StoryObj<typeof meta>;

/** 스크롤한 위치에서 화면 높이 40% 선을 지난 마지막 구역을 지금 구역으로 본다. */
function useCurrentSection() {
  const [current, setCurrent] = useState<string>();
  useEffect(() => {
    const update = () => {
      const line = window.innerHeight * 0.4;
      let next: string | undefined;
      for (const section of SECTIONS) {
        const top = document.getElementById(section.id)?.getBoundingClientRect().top;
        if (top !== undefined && top <= line) next = section.id;
      }
      setCurrent(next);
    };
    update();
    window.addEventListener('scroll', update, { passive: true });
    return () => window.removeEventListener('scroll', update);
  }, []);
  return current;
}

function Page() {
  const current = useCurrentSection();
  return (
    <div className="bg-background text-foreground min-h-dvh">
      <FloatingNav>
        <span className="text-xl font-semibold">X5</span>
        <FloatingNavLinks aria-label="구역 바로가기" value={current} className="hidden lg:block">
          {SECTIONS.map((section) => (
            <FloatingNavLink key={section.id} value={section.id} href={`#${section.id}`}>
              {section.label}
            </FloatingNavLink>
          ))}
        </FloatingNavLinks>
        <Button size="small" radius="pill" className="ml-auto">
          견적 시작
        </Button>
      </FloatingNav>
      <div className="flex min-h-dvh flex-col items-center justify-center gap-3 px-6 text-center">
        <h1 className="m-0 text-5xl font-semibold tracking-tight">고르는 대로 계산됩니다.</h1>
        <p className="text-muted-foreground m-0">아래로 내리면 헤더가 본문 폭으로 좁아집니다.</p>
      </div>
      {SECTIONS.map((section, index) => (
        <section
          key={section.id}
          id={section.id}
          className={index % 2 === 0 ? 'bg-muted px-6 py-40' : 'px-6 py-40'}
        >
          <div className="mx-auto flex max-w-6xl flex-col gap-3">
            <h2 className="m-0 text-4xl font-semibold tracking-tight">{section.label}</h2>
            <p className="text-muted-foreground m-0 text-lg">{section.body}</p>
          </div>
        </section>
      ))}
    </div>
  );
}

export const 기본: Story = {
  parameters: {
    docs: {
      description: {
        story:
          '캔버스를 아래로 내려 보십시오. 48px를 넘으면 캡슐이 좁아지고 바탕이 깔리며, 구역을 지날 때마다 알약이 그 구역 링크로 옮겨 갑니다. 링크에 마우스를 올리거나 Tab으로 초점을 옮기면 알약이 그쪽으로 미끄러집니다. 지금 구역 링크에는 아래 2px 막대가 붙습니다.',
      },
    },
  },
  render: () => <Page />,
};

export const 두_상태: Story = {
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        story:
          '`filled`를 직접 넘긴 두 상태입니다. 위는 맨 위(투명, 넓게), 아래는 내린 뒤(반투명 바탕·흐림·테두리, 본문 폭)입니다. 문서 미리보기처럼 창 스크롤과 상관없이 보여야 할 때는 `position="static"`으로 흐름에 둡니다.',
      },
    },
  },
  render: () => (
    <div className="flex flex-col gap-6">
      {[false, true].map((filled) => (
        <div key={String(filled)} className="bg-muted rounded-lg pb-6">
          <FloatingNav position="static" filled={filled}>
            <span className="font-semibold">X5</span>
            <FloatingNavLinks
              aria-label={filled ? '구역 바로가기 (내린 뒤)' : '구역 바로가기 (맨 위)'}
              value="story-specs"
            >
              {SECTIONS.map((section) => (
                <FloatingNavLink
                  key={section.id}
                  value={section.id}
                  href={`#${section.id}`}
                  onClick={(event) => event.preventDefault()}
                >
                  {section.label}
                </FloatingNavLink>
              ))}
            </FloatingNavLinks>
            <Button size="small" radius="pill" className="ml-auto">
              견적 시작
            </Button>
          </FloatingNav>
        </div>
      ))}
    </div>
  ),
};
