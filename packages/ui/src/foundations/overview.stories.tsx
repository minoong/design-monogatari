import type { Meta, StoryObj } from '@storybook/react-vite';

import { CarSideIcon } from '../icons/car-side';
import { CheckIcon } from '../icons/check';
import { XIcon } from '../icons/x';

/** Storybook이 제목으로 id를 만드는 규칙(공백·괄호·기호는 하이픈, 소문자). 사이드바 주소와 같아야 링크가 맞는다. */
function storyId(title: string) {
  return title
    .toLowerCase()
    .replace(/[ ’–—―′¿'`~!@#$%^&*()_|+\-=?;:'",.<>{}[\]\\/]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/** 미리보기는 iframe 안이라 바깥 Storybook 주소로 옮겨 간다. 문서 페이지가 없는 것은 첫 이야기로 간다. */
function hrefOf(title: string, story = 'docs') {
  return `./?path=/${story === 'docs' ? 'docs' : 'story'}/${storyId(title)}--${story}`;
}

type Entry = { name: string; title: string; story?: string };

const FOUNDATIONS: Entry[] = [
  { name: '색', title: '파운데이션/색', story: '팔레트' },
  { name: '타이포그래피', title: '파운데이션/타이포그래피', story: '스케일' },
  { name: '보더', title: '파운데이션/보더', story: '토큰' },
  { name: '라운딩', title: '파운데이션/라운딩', story: '스케일' },
  { name: '아이콘', title: '파운데이션/아이콘', story: '목록' },
  { name: '모션', title: '파운데이션/모션', story: '토큰' },
];

/** 사이드바 `컴포넌트` 아래 폴더와 같은 묶음이다(`.storybook/preview.tsx` storySort). */
const GROUPS: { name: string; lead: string; items: string[] }[] = [
  {
    name: '액션',
    lead: '누르면 일이 일어납니다.',
    items: ['버튼', '아이콘버튼', '복사 버튼', '떠 있는 내비'],
  },
  {
    name: '입력',
    lead: '값을 받고 이름표와 오류를 잇습니다.',
    items: [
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
  },
  {
    name: '견적 선택',
    lead: '사양을 고르고 금액을 보여 줍니다.',
    items: ['옵션 행', '패키지 행', '색 칩 그룹', '스테퍼', '가격 막대'],
  },
  {
    name: '표시',
    lead: '정보를 정리해 보여 줍니다.',
    items: ['배지', '카드', '목록', '데이터 표', '금액', '변경 비교'],
  },
  {
    name: '피드백',
    lead: '상태와 결과를 알립니다.',
    items: ['안내', '알림 토스트', '툴팁', '진행률', '스켈레톤'],
  },
  { name: '오버레이', lead: '화면 위에 잠시 올라옵니다.', items: ['다이얼로그', '시트'] },
  {
    name: '모션',
    lead: '나타나고 바뀌는 순간을 다룹니다.',
    items: ['등장 (Presence)', '변형 (Morph)', '리빌', '글자 롤', '스크롤시퀀스', '패럴렉스'],
  },
];

/** 문서 페이지(autodocs)가 없는 컴포넌트는 첫 이야기로 보낸다. */
const FIRST_STORY: Record<string, string> = { 스크롤시퀀스: '기본' };

const COMPONENT_COUNT = GROUPS.reduce((sum, group) => sum + group.items.length, 0);

const STATS = [
  { value: String(COMPONENT_COUNT), label: '컴포넌트' },
  { value: String(FOUNDATIONS.length), label: '파운데이션' },
  { value: '1', label: '강조색(Action Blue)' },
  { value: '2', label: '테마(라이트·다크)' },
];

const TOKEN_ROWS = [
  ['배경', 'background', 'bg-background'],
  ['글자', 'foreground', 'text-foreground'],
  ['보조 면', 'muted', 'bg-muted'],
  ['보조 글자', 'muted-foreground', 'text-muted-foreground'],
  ['테두리', 'border', 'border-border'],
  ['주요 액션', 'primary', 'bg-primary, text-primary'],
  ['주요 호버', 'primary-hover', 'hover:bg-primary-hover'],
  ['주요 위 글자', 'primary-foreground', 'text-primary-foreground'],
  ['어두운 면 링크', 'primary-on-dark', 'text-primary-on-dark'],
  ['포커스', 'ring', 'focus-visible:ring-ring'],
  ['오버레이', 'overlay', 'bg-overlay'],
  ['카드', 'card', 'bg-card'],
  ['상태(오류)', 'destructive', 'text-destructive, border-destructive'],
  ['상태 위 글자', 'destructive-foreground', 'text-destructive-foreground'],
  ['눌림 딤', 'dimmer', 'bg-dimmer'],
  ['테두리 별칭', 'muted-strong', 'border-muted-strong'],
  ['제목', 'text-title', 'text-title'],
  ['본문', 'text-body', 'text-body'],
  ['캡션', 'text-caption', 'text-caption'],
  ['버튼', 'rounded.pill', 'rounded-pill'],
  ['카드·다이얼로그', 'rounded.lg', 'rounded-lg'],
  ['입력', 'rounded.md', 'rounded-md'],
] as const;

const DOS = [
  '누르는 면과 본문 링크는 primary로 맞춰 주십시오.',
  '테두리는 border-border로 남겨 두십시오. 옅은 검은색은 흰 배경에서 사라집니다.',
  '화면 바탕은 bg-background, 글자는 text-foreground를 짝으로 써 주십시오.',
  '라이트와 다크는 툴바에서 바꿔 가며 같은 화면을 확인해 주십시오.',
];

const DONTS = [
  '컴포넌트에 hex를 직접 넣지 마십시오. 값은 토큰이 가지고 있습니다.',
  'bg-neutral-*나 bg-blue-*를 컴포넌트에 쓰지 마십시오. 시맨틱 클래스를 써 주십시오.',
  '기본 확인 버튼에 bg-foreground를 쓰지 마십시오.',
  '강조색을 하나 더 만들지 마십시오. 오류는 destructive를 쓰고, 버튼과 카드에 그림자를 올리지 마십시오.',
  'Motion을 쓰는 요소에 Tailwind transition 클래스를 같이 넣지 마십시오.',
];

function SectionHeading({ kicker, title }: { kicker: string; title: string }) {
  return (
    <div className="flex flex-col gap-1">
      <p className="text-muted-foreground text-caption">{kicker}</p>
      <h2 className="text-foreground text-title font-semibold tracking-tight">{title}</h2>
    </div>
  );
}

function NavLink({ href, children }: { href: string; children: string }) {
  return (
    <a
      href={href}
      target="_top"
      className="text-foreground hover:text-primary focus-visible:ring-ring -mx-1 rounded-sm px-1 text-sm leading-7 underline-offset-4 outline-none hover:underline focus-visible:ring-2"
    >
      {children}
    </a>
  );
}

function Overview() {
  return (
    <article className="flex w-full max-w-4xl flex-col gap-20 py-6 font-sans">
      <header className="flex flex-col gap-6">
        <span className="bg-primary text-primary-foreground inline-flex size-14 items-center justify-center rounded-lg">
          <CarSideIcon drawOnMount size={40} />
        </span>
        <div className="flex flex-col gap-4">
          <p className="text-muted-foreground text-caption">design-monogatari 디자인 시스템</p>
          <h1 className="text-foreground text-[44px] leading-tight font-semibold tracking-tight">
            조용한 바탕, 하나의 파란색.
          </h1>
          <p className="text-muted-foreground text-body max-w-2xl">
            차량 견적 화면을 만들 때 함께 쓰는 화면 언어입니다. 바탕은 조용하고, 강조는 Action Blue
            하나입니다. 장식용 그라데이션이나 그림자 없이, 같은 토큰으로 라이트와 다크를 오갑니다.
          </p>
        </div>
      </header>

      <dl className="grid grid-cols-2 gap-x-8 gap-y-10 sm:grid-cols-4">
        {STATS.map((stat) => (
          <div key={stat.label} className="border-border flex flex-col gap-2 border-t pt-4">
            <dd className="text-foreground text-5xl font-semibold tracking-tighter tabular-nums">
              {stat.value}
            </dd>
            <dt className="text-muted-foreground text-caption order-last">{stat.label}</dt>
          </div>
        ))}
      </dl>

      <section className="flex flex-col gap-8">
        <SectionHeading kicker="둘러보기" title="쓰임별로 찾아 주십시오" />
        <div className="border-border grid gap-x-10 border-t sm:grid-cols-[12rem_1fr]">
          <h3 className="text-foreground pt-5 text-sm leading-7 font-semibold">파운데이션</h3>
          <ul className="flex flex-wrap gap-x-5 pt-1 pb-5 sm:pt-5">
            {FOUNDATIONS.map((item) => (
              <li key={item.title}>
                <NavLink href={hrefOf(item.title, item.story)}>{item.name}</NavLink>
              </li>
            ))}
          </ul>
          {GROUPS.map((group) => (
            <div key={group.name} className="contents">
              <div className="border-border flex flex-col gap-0.5 border-t pt-5 sm:pb-5">
                <h3 className="text-foreground text-sm leading-7 font-semibold">{group.name}</h3>
                <p className="text-muted-foreground text-caption">{group.lead}</p>
              </div>
              <ul className="border-border flex flex-wrap content-start gap-x-5 pt-1 pb-5 sm:border-t sm:pt-5">
                {group.items.map((name) => (
                  <li key={name}>
                    <NavLink href={hrefOf(`컴포넌트/${group.name}/${name}`, FIRST_STORY[name])}>
                      {name}
                    </NavLink>
                  </li>
                ))}
              </ul>
            </div>
          ))}
          <div className="contents">
            <div className="border-border flex flex-col gap-0.5 border-t pt-5 sm:pb-5">
              <h3 className="text-foreground text-sm leading-7 font-semibold">데모</h3>
              <p className="text-muted-foreground text-caption">공개 컴포넌트가 아닌 시연입니다.</p>
            </div>
            <ul className="border-border flex flex-wrap content-start gap-x-5 pt-1 pb-5 sm:border-t sm:pt-5">
              <li>
                <NavLink href={hrefOf('데모/차량 3D')}>차량 3D</NavLink>
              </li>
            </ul>
          </div>
        </div>
      </section>

      <section className="flex flex-col gap-8">
        <SectionHeading kicker="원칙" title="이렇게 씁니다" />
        <div className="grid gap-10 sm:grid-cols-2">
          <ul className="border-border flex flex-col border-t">
            {DOS.map((item) => (
              <li
                key={item}
                className="border-border flex items-start gap-3 border-b py-4 text-sm leading-6"
              >
                <CheckIcon className="text-primary mt-0.5" size={18} />
                <span className="text-foreground">{item}</span>
              </li>
            ))}
          </ul>
          <ul className="border-border flex flex-col border-t">
            {DONTS.map((item) => (
              <li
                key={item}
                className="border-border flex items-start gap-3 border-b py-4 text-sm leading-6"
              >
                <XIcon className="text-destructive mt-0.5" size={18} />
                <span className="text-foreground">{item}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="flex flex-col gap-8">
        <SectionHeading kicker="토큰" title="화면에서는 클래스만 씁니다" />
        <p className="text-muted-foreground text-body max-w-2xl">
          색과 보더, 라운딩 값은 DESIGN.md와 globals.css의 CSS 변수가 가지고 있습니다. 컴포넌트는
          아래 Tailwind 클래스로만 연결해 주십시오.
        </p>
        <div className="overflow-x-auto">
          <table className="w-full min-w-120 border-collapse text-left text-sm">
            <thead>
              <tr className="border-border border-b">
                <th className="text-muted-foreground text-caption py-2.5 pr-4 font-medium">역할</th>
                <th className="text-muted-foreground text-caption py-2.5 pr-4 font-medium">토큰</th>
                <th className="text-muted-foreground text-caption py-2.5 font-medium">클래스</th>
              </tr>
            </thead>
            <tbody>
              {TOKEN_ROWS.map(([role, token, tw]) => (
                <tr key={token} className="border-border border-b">
                  <td className="text-foreground py-2.5 pr-4">{role}</td>
                  <td className="text-muted-foreground py-2.5 pr-4 font-mono text-xs">{token}</td>
                  <td className="text-foreground py-2.5 font-mono text-xs">{tw}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </article>
  );
}

const meta = {
  title: '파운데이션/소개',
  component: Overview,
  parameters: { layout: 'padded' },
} satisfies Meta<typeof Overview>;

export default meta;

type Story = StoryObj<typeof meta>;

// 이야기가 하나뿐이라 이름을 제목과 같게 두어 사이드바에서 한 줄로 보이게 한다(주소의 id는 내보낸 이름 그대로).
export const 가이드: Story = { name: '소개' };
