import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';

import { OptionGroup, OptionRow } from './option-row';
import { noControls, textControls } from './storybook/arg-types';

const meta = {
  title: '컴포넌트/견적 선택/옵션 행',
  component: OptionRow,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component:
          '`OptionRow`는 견적처럼 하나만 고르는 옵션 한 줄입니다. 네이티브 라디오라서 같은 `name`끼리 방향키로 이동하고, 이름·설명·선택 불가 이유가 모두 입력에 연결됩니다. `unavailableReason`을 주면 행이 muted 면이 되고 이유가 행 안에 항상 보입니다(호버에 의존하지 않습니다). 이때도 입력은 비활성이 아니라서 눌렀을 때 대안을 안내할 수 있습니다. 완전히 막으려면 `disabled`를 쓰십시오. 묶음은 `OptionGroup`이 `fieldset`과 `legend`로 감쌉니다. 묶음 안에서는 선택 테두리가 이전 행에서 새 행으로 미끄러집니다(감소 모션이면 바로 옮겨 감).',
      },
    },
  },
  args: {
    name: 'story-option',
    label: '19인치 기본 휠',
    description: '모든 트림에 기본으로 들어갑니다.',
    price: '기본 포함',
  },
  argTypes: {
    ...textControls('label', 'description', 'price', 'badge', 'unavailableReason'),
    ...noControls('media'),
  },
} satisfies Meta<typeof OptionRow>;

export default meta;

type Story = StoryObj<typeof meta>;

export const 기본: Story = {
  decorators: [
    (Story) => (
      <div className="w-full max-w-md">
        <Story />
      </div>
    ),
  ],
};

export const 선택됨: Story = {
  args: { defaultChecked: true },
  decorators: 기본.decorators,
};

export const 선택불가이유: Story = {
  name: '선택 불가 + 이유',
  args: {
    label: '21인치 알로이 휠',
    description: '지름이 커서 더 단단한 인상입니다.',
    price: '+₩3,200,000',
    unavailableReason: '가솔린 스포트 트림에서만 선택할 수 있습니다.',
  },
  decorators: 기본.decorators,
};

export const 비활성: Story = {
  args: { disabled: true, label: '20인치 알로이 휠', price: '+₩1,500,000' },
  decorators: 기본.decorators,
};

export const 뱃지와썸네일: Story = {
  name: '뱃지와 썸네일',
  args: {
    label: '크림',
    badge: (
      <span className="border-border bg-background text-muted-foreground rounded-full border px-2 py-0.5 text-xs font-semibold">
        추천
      </span>
    ),
    media: <span aria-hidden className="bg-muted border-border block size-12 rounded-md border" />,
    price: '+₩500,000',
  },
  decorators: 기본.decorators,
};

function WheelGroup() {
  const [value, setValue] = useState('w19');
  const wheels = [
    { value: 'w19', label: '19인치 기본 휠', price: '기본 포함' },
    { value: 'w20', label: '20인치 알로이 휠', price: '+₩1,500,000' },
    {
      value: 'w21',
      label: '21인치 알로이 휠',
      price: '+₩3,200,000',
      unavailableReason: '가솔린 스포트 트림에서만 선택할 수 있습니다.',
    },
  ];
  return (
    <OptionGroup legend="휠" className="w-full max-w-md">
      {wheels.map((wheel) => (
        <OptionRow
          key={wheel.value}
          name="story-wheel"
          value={wheel.value}
          label={wheel.label}
          price={wheel.price}
          unavailableReason={wheel.unavailableReason}
          checked={value === wheel.value}
          onChange={() => setValue(wheel.value)}
        />
      ))}
    </OptionGroup>
  );
}

export const 그룹: Story = {
  render: () => <WheelGroup />,
};

export const 비제어_그룹: Story = {
  name: '묶음 (비제어)',
  parameters: {
    docs: {
      description: {
        story:
          '`checked`를 주지 않고 `defaultChecked`만 준 묶음입니다. 브라우저가 선택을 관리해도 선택 테두리가 행 사이를 미끄러집니다.',
      },
    },
  },
  render: () => (
    <OptionGroup legend="구동 방식" className="w-full max-w-md">
      <OptionRow
        name="story-drive"
        value="rear"
        label="후륜구동"
        price="기본 포함"
        defaultChecked
      />
      <OptionRow name="story-drive" value="all" label="사륜구동" price="+₩2,400,000" />
      <OptionRow
        name="story-drive"
        value="hybrid"
        label="플러그인 하이브리드"
        description="전기 모터가 함께 구동합니다."
        price="+₩6,800,000"
      />
    </OptionGroup>
  ),
};
