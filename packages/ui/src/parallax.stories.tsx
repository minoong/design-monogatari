import type { Meta, StoryObj } from '@storybook/react-vite';

import { Button } from './button';
import { Parallax, ParallaxLayer } from './parallax';
import { noControls } from './storybook/arg-types';

const meta = {
  title: '컴포넌트/모션/패럴렉스',
  component: Parallax,
  tags: ['autodocs'],
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component:
          '마우스 위치에 따라 안의 층(`ParallaxLayer`)이 서로 다른 거리만큼 커서를 따라 움직입니다. 영역 가운데에서 커서가 떨어진 비율을 스프링(약 0.45초에 95%, 넘치지 않음)으로 따라가 CSS 변수로 적고, 층은 `depth`(px)의 ±절반만큼 `transform`으로 움직입니다. 클수록 앞에 있는 것처럼 보입니다. 마우스가 영역을 벗어나면 가운데로 돌아오고, 터치와 감소 모션에서는 움직이지 않습니다. 버튼처럼 누르는 대상은 층에 넣지 마십시오.',
      },
    },
  },
  args: { children: null },
  argTypes: { ...noControls('children', 'asChild') },
} satisfies Meta<typeof Parallax>;

export default meta;

type Story = StoryObj<typeof meta>;

export const 기본: Story = {
  parameters: {
    docs: {
      description: {
        story:
          '영역 위에서 마우스를 움직여 보십시오. 뒤의 점 바탕(깊이 12)은 조금, 가운데 판(36)은 더, 앞의 이름표(56)는 가장 많이 움직여 깊이가 생깁니다. 제목(12)도 살짝 움직이고, 버튼은 고정입니다.',
      },
    },
  },
  render: () => (
    <Parallax className="bg-background text-foreground relative flex h-128 items-center justify-center overflow-hidden">
      <ParallaxLayer
        depth={12}
        aria-hidden
        className="text-foreground/15 absolute inset-0 bg-[radial-gradient(circle_closest-side,currentColor_55%,transparent_60%)] bg-size-[18px_18px]"
      />
      <ParallaxLayer
        depth={36}
        aria-hidden
        className="border-border bg-muted absolute h-56 w-xl rounded-lg border"
      />
      <ParallaxLayer depth={56} className="absolute top-[18%] right-[12%]">
        <span className="border-border bg-background/80 rounded-full border px-3 py-1 font-mono text-xs">
          파노라마 글라스 루프
        </span>
      </ParallaxLayer>
      <div className="relative flex flex-col items-center gap-4 text-center">
        <ParallaxLayer asChild depth={12}>
          <h2 className="m-0 text-4xl font-semibold tracking-tight">고르는 대로 계산됩니다.</h2>
        </ParallaxLayer>
        <Button variant="primary" radius="pill">
          견적 시작하기
        </Button>
      </div>
    </Parallax>
  ),
};

export const 기울기: Story = {
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        story:
          '`tilt={4}`를 준 카드입니다. 마우스를 올리면 카드가 커서 쪽으로 최대 4° 기울고, 미리보기 뒤의 점 바탕(깊이 16)이 따로 움직입니다. 안의 버튼은 층에 넣지 않아 카드와 함께 기울기만 합니다.',
      },
    },
  },
  render: () => (
    <Parallax
      tilt={4}
      className="border-border bg-card text-foreground w-80 overflow-hidden rounded-xl border"
    >
      <div className="relative flex h-40 items-center justify-center overflow-clip">
        <ParallaxLayer
          depth={16}
          aria-hidden
          className="text-foreground/10 absolute -inset-2 bg-[radial-gradient(circle_closest-side,currentColor_55%,transparent_60%)] bg-size-[14px_14px]"
        />
        <Button className="relative" variant="primary" radius="pill" size="small">
          견적 저장
        </Button>
      </div>
      <div className="border-border border-t p-5">
        <p className="m-0 text-base font-semibold">버튼</p>
        <p className="text-muted-foreground mt-1.5 mb-0 text-sm">
          카드가 커서 쪽으로 살짝 기웁니다.
        </p>
      </div>
    </Parallax>
  ),
};
