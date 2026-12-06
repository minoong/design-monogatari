import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';

import { Button } from './button';
import { ArrowRightIcon } from './icons/arrow-right';
import { CheckIcon } from './icons/check';
import { PlusIcon } from './icons/plus';
import { XIcon } from './icons/x';
import { StoryReplay } from './story-replay';

const meta = {
  title: '컴포넌트/액션/버튼',
  component: Button,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component:
          '`Button`은 액션을 실행할 때 사용합니다. 중요한 일은 채운 버튼, 한 단계 낮은 일은 헤어라인 테두리 버튼입니다. 모서리는 `radius`(`md` / `lg` / `pill`)입니다. 누르면 Motion `whileTap`으로 살짝 줍니다. 채운 버튼은 검정 딤, 테두리·투명은 옅은 잉크 워시입니다. 호버로는 커지지 않습니다.',
      },
    },
  },
  args: {
    children: '다음에 하기',
    variant: 'secondary',
  },
  // react-docgen이 CVA 옵션을 읽지 못하므로 컨트롤을 직접 정한다.
  argTypes: {
    children: { control: 'text' },
    variant: { control: 'inline-radio', options: ['primary', 'secondary', 'clear'] },
    size: { control: 'inline-radio', options: ['small', 'medium', 'large', 'xlarge'] },
    radius: { control: 'inline-radio', options: ['md', 'lg', 'pill'] },
    icon: { control: 'boolean' },
    type: { control: 'inline-radio', options: ['button', 'submit', 'reset'] },
    display: { control: 'inline-radio', options: ['inline', 'block', 'full'] },
  },
} satisfies Meta<typeof Button>;

export default meta;

type Story = StoryObj<typeof meta>;

export const 보조: Story = {};

export const 주요: Story = {
  args: {
    variant: 'primary',
    children: '확인',
  },
};

export const 눌림: Story = {
  name: '눌림(토글)',
  parameters: {
    docs: {
      description: {
        story:
          '`aria-pressed`를 주면 `secondary`가 프라이머리 테두리와 링으로 켜진 상태를 보입니다. 글자는 그대로 두고 상태만 바꾸십시오.',
      },
    },
  },
  render: () => (
    <div className="flex gap-2">
      <Button aria-pressed={true} size="small" variant="secondary">
        휠
      </Button>
      <Button aria-pressed={false} size="small" variant="secondary">
        시트
      </Button>
    </div>
  ),
};

export const 크기: Story = {
  render: () => (
    <div className="flex flex-wrap items-center gap-2">
      <Button size="small">작은</Button>
      <Button size="medium">중간</Button>
      <Button size="large">큰</Button>
      <Button size="xlarge">아주 큰</Button>
    </div>
  ),
};

export const 형태: Story = {
  render: () => (
    <div className="flex w-full max-w-sm flex-col gap-4">
      <div className="flex flex-wrap gap-2">
        <Button display="inline">나란히</Button>
        <Button display="inline" variant="primary">
          확인
        </Button>
      </div>
      <Button display="block">한 줄 전체</Button>
      <div className="flex">
        <Button display="full" variant="primary">
          부모를 채움
        </Button>
      </div>
    </div>
  ),
};

export const 모서리: Story = {
  render: () => (
    <div className="flex flex-wrap items-center gap-2">
      <Button radius="md" variant="primary">
        md
      </Button>
      <Button radius="lg" variant="primary">
        lg
      </Button>
      <Button radius="pill" variant="primary">
        pill
      </Button>
    </div>
  ),
};

export const 아이콘과텍스트: Story = {
  render: () => (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <Button variant="primary">
          <PlusIcon data-icon="inline-start" />
          추가
        </Button>
        <Button>
          <PlusIcon data-icon="inline-start" />
          추가
        </Button>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Button size="small" variant="primary">
          <PlusIcon data-icon="inline-start" />
          추가
        </Button>
        <Button size="medium" variant="primary">
          <PlusIcon data-icon="inline-start" />
          추가
        </Button>
        <Button size="large" variant="primary">
          <PlusIcon data-icon="inline-start" />
          추가
        </Button>
        <Button size="xlarge" variant="primary">
          <PlusIcon data-icon="inline-start" />
          추가
        </Button>
      </div>
    </div>
  ),
};

export const 텍스트와아이콘: Story = {
  render: () => (
    <div className="flex flex-wrap items-center gap-2">
      <Button variant="primary">
        다음
        <ArrowRightIcon data-icon="inline-end" />
      </Button>
      <Button>
        다음
        <ArrowRightIcon data-icon="inline-end" />
      </Button>
    </div>
  ),
};

export const 아이콘_한_번: Story = {
  parameters: {
    docs: {
      description: {
        story:
          '`iconMotion="mount"`는 버튼이 나타날 때 아이콘이 한 번만 움직이고, 마우스를 올리거나 포커스가 와도 다시 움직이지 않습니다. 다이얼로그 푸터나 안내의 닫기 버튼에 씁니다. 오른쪽 위 버튼으로 다시 볼 수 있습니다.',
      },
    },
  },
  render: () => (
    <StoryReplay>
      <div className="flex flex-wrap items-center gap-2">
        <Button iconMotion="mount" variant="secondary">
          <XIcon data-icon="inline-start" />
          취소
        </Button>
        <Button iconMotion="mount" variant="primary">
          <CheckIcon data-icon="inline-start" />
          변경 확인
        </Button>
      </div>
    </StoryReplay>
  ),
};

export const 로딩: Story = {
  args: {
    variant: 'primary',
    loading: true,
    children: '확인',
  },
};

export const 로딩_빛: Story = {
  name: '로딩 (빛)',
  parameters: {
    docs: {
      description: {
        story:
          '`loader="halo"`는 글자를 그대로 두고(로딩 문구로 바꿔 넣습니다) 버튼 아래쪽 약 1/3에서 밝은 빛 셋이 서로 다른 주기로 오갑니다. 글자가 바뀌면 새 글자가 왼쪽부터 한 글자씩 나타나고(투명도만), 마지막 글자 뒤에 둥근 판 안의 스피너가 들어오며, 버튼 폭이 부드럽게 바뀝니다. 몇 초 안에 끝나는 짧은 기다림의 채운 버튼에 씁니다(견적의 "견적 보기"). 빛은 흰 `primary-foreground`와 `primary-on-dark`이고, 감소 모션·강제 색상 모드에서는 그리지 않습니다. 아래 버튼을 누르면 다시 볼 수 있습니다.',
      },
    },
  },
  render: () => <HaloReplay />,
};

/** 누르면 1.2초 동안 계산 중이 되었다가 돌아온다(다시 재생). */
function HaloReplay() {
  const [computing, setComputing] = useState(false);
  return (
    <Button
      variant="primary"
      loading={computing}
      loader="halo"
      onClick={() => {
        setComputing(true);
        window.setTimeout(() => setComputing(false), 1200);
      }}
    >
      {computing ? (
        '계산 중'
      ) : (
        <>
          견적 보기
          <ArrowRightIcon data-icon="inline-end" />
        </>
      )}
    </Button>
  );
}

export const 빛_훑기: Story = {
  name: '빛 훑기 (sheen)',
  parameters: {
    docs: {
      description: {
        story:
          '`sheen`은 채운 버튼 위를 흰빛 띠가 한 번 훑습니다. `hover`는 마우스를 올릴 때, `enter`는 처음 나타날 때도 한 번(1.1초 뒤) 훑습니다. 뒤의 화살표는 마우스를 올리면 4px 앞으로 밀립니다. 반복하지 않고, 감소 모션이면 없습니다. 첫 화면의 주요 행동 버튼에만 씁니다(인트로의 견적 시작). 아래 버튼에 마우스를 올려 보십시오.',
      },
    },
  },
  render: () => (
    <StoryReplay>
      <div className="flex flex-wrap items-center gap-3">
        <Button variant="primary" radius="pill" size="xlarge" sheen="enter">
          견적 시작하기
          <ArrowRightIcon data-icon="inline-end" />
        </Button>
        <Button variant="primary" radius="pill" sheen="hover">
          지금 사양으로 견적 시작하기
          <ArrowRightIcon data-icon="inline-end" />
        </Button>
      </div>
    </StoryReplay>
  ),
};

export const 비활성화: Story = {
  args: {
    disabled: true,
    children: '다음에 하기',
  },
};

export const 눌러도반응없음: Story = {
  name: '눌러도 반응 없음 (aria-disabled)',
  parameters: {
    controls: { disable: true },
    docs: {
      description: {
        story:
          '`disabled`와 모양은 같지만 포커스와 마우스를 받고 클릭만 무시합니다(키보드 Enter·Space와 폼 제출도 막습니다). 왜 안 되는지를 툴팁이나 안내로 보여야 할 때 씁니다. 낭독기에는 비활성 상태로 알려집니다(표현은 낭독기마다 다릅니다). 이유 글을 `aria-describedby`로 이어 두십시오. 고대비 모드에서는 회색 글자와 점선 테두리로 표시됩니다.',
      },
    },
  },
  render: () => (
    <div className="flex flex-wrap gap-3">
      {(['primary', 'secondary', 'clear'] as const).map((variant) => (
        <Button key={variant} aria-disabled variant={variant}>
          차량 이미지 저장
        </Button>
      ))}
    </div>
  ),
};

export const 로딩과비활성화: Story = {
  args: {
    variant: 'primary',
    loading: true,
    disabled: true,
    children: '확인',
  },
};

export const 링크: Story = {
  render: () => (
    <Button asChild variant="primary">
      <a href="#다음">다음으로</a>
    </Button>
  ),
};
