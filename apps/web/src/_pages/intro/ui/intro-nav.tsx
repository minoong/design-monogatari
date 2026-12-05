'use client';

import { AnimatedAmount } from '@repo/ui/animated-amount';
import { Button } from '@repo/ui/button';
import { cn } from '@repo/ui/cn';
import Link from 'next/link';
import { type CSSProperties, useEffect, useRef, useState } from 'react';

import { BrandLogo } from '@/shared/ui/brand-logo';

/** 캡슐의 세로 가운데(위에서 이 높이)에 놓인 구역의 테마를 읽는다. 밝은 구역은 `data-nav-theme="light"`를 단다. */
const PROBE_Y = 40;
/** 이만큼 내리면 캡슐이 좁아지고 바탕이 깔린다. */
const FILL_AT = 48;

/** 헤더의 구역 바로가기. `id`는 `IntroApp`의 각 구역에 붙은 id다. */
export const INTRO_SECTIONS = [
  { id: 'intro-design', label: '디자인' },
  { id: 'intro-specs', label: '사양' },
  { id: 'intro-build', label: '구성' },
  { id: 'intro-cabin', label: '실내' },
  { id: 'intro-price', label: '가격' },
] as const;

/**
 * 인트로의 떠 있는 캡슐 헤더. 맨 위에서는 화면 폭 그대로(여백 안) 투명해 히어로가 그대로 보이고, `FILL_AT`만큼 내리면 0.5초에 걸쳐 본문 폭
 * (`max-w-6xl`)으로 좁아지며 반투명 바탕·흐림·가는 테두리가 깔린다(그림자는 쓰지 않는다, DESIGN.md).
 * 아래에 밝은 구역이 오면 캡슐도 밝은 테마로 바뀐다(검은 반투명 막이 흰 구역 위에서 탁한 회색으로 보이지 않게).
 * `lg`부터 구역 바로가기를 두고, 알약 하나가 지금 보고 있는 구역에 놓였다가 마우스나 키보드 초점이 간 링크로 미끄러진다.
 * 고정 장면은 화면 맨 위부터 고정되고 캡슐은 그 위에 뜬다.
 */
export function IntroNav({ total, startHref }: { total: number; startHref: string }) {
  const [filled, setFilled] = useState(false);
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [active, setActive] = useState(-1);
  const [pointed, setPointed] = useState(-1);
  const [focused, setFocused] = useState(-1);
  const header = useRef<HTMLElement>(null);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      setFilled(window.scrollY > FILL_AT);
      // 캡슐 자신이 그 자리에 있으므로 헤더에 속한 요소는 건너뛰고 그 아래 요소를 읽는다.
      const under = document
        .elementsFromPoint(window.innerWidth / 2, PROBE_Y)
        .find((element) => !header.current?.contains(element));
      setTheme(under?.closest('[data-nav-theme="light"]') ? 'light' : 'dark');
      // 화면 높이 40% 선을 지난 마지막 구역이 지금 구역이다. 첫 구역 전(히어로, 문장)은 없음.
      const line = window.innerHeight * 0.4;
      let current = -1;
      INTRO_SECTIONS.forEach((section, index) => {
        const top = document.getElementById(section.id)?.getBoundingClientRect().top;
        if (top !== undefined && top <= line) current = index;
      });
      setActive(current);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
    };
  }, []);

  const target = focused >= 0 ? focused : pointed >= 0 ? pointed : active;

  return (
    <header
      ref={header}
      className={cn(
        theme,
        'pointer-events-none fixed inset-x-0 top-0 z-50 px-4 pt-3 sm:px-6 sm:pt-5',
      )}
    >
      <div
        className={cn(
          'text-foreground ease-out-expo pointer-events-auto mx-auto flex h-14 items-center gap-4 rounded-lg border pr-2 pl-4 transition-[max-width,background-color,border-color] duration-500 motion-reduce:transition-none',
          filled
            ? 'border-border bg-background/75 max-w-6xl backdrop-blur-xl backdrop-saturate-150'
            : 'max-w-full border-transparent bg-transparent',
        )}
      >
        <BrandLogo label="X5" className="text-xl" />
        <SectionLinks
          active={active}
          target={target}
          onPoint={setPointed}
          onFocusLink={setFocused}
        />
        <div className="ml-auto flex items-center gap-4">
          {/* 지금 사양의 총액. 숫자는 화면용이고, 읽어 주는 상태 영역은 `IntroApp`에 있다. */}
          <span aria-hidden className="flex items-baseline gap-2">
            <span className="text-muted-foreground hidden text-xs sm:inline">총 예상 금액</span>
            <AnimatedAmount value={total} prefix="₩" className="text-sm font-semibold" />
          </span>
          <Button asChild size="small" radius="pill">
            <Link href={startHref}>견적 시작</Link>
          </Button>
        </div>
      </div>
    </header>
  );
}

/**
 * 구역 바로가기와 미끄러지는 알약(React Bits 사이트 헤더의 동작을 우리 토큰으로 다시 만든 것, 코드는 가져오지 않았다).
 * 알약은 요소 하나가 `transform`과 폭으로 옮겨 다닌다. 보이지 않다가 처음 나타날 때는 미끄러지지 않고 그 자리에서 나타난다.
 * 지금 구역 링크에는 `aria-current="true"`를 단다.
 */
function SectionLinks({
  active,
  target,
  onPoint,
  onFocusLink,
}: {
  active: number;
  target: number;
  onPoint: (index: number) => void;
  onFocusLink: (index: number) => void;
}) {
  const linkRefs = useRef<(HTMLAnchorElement | null)[]>([]);
  const [pill, setPill] = useState<{ x: number; width: number; shown: boolean; snap: boolean }>({
    x: 0,
    width: 0,
    shown: false,
    snap: true,
  });

  useEffect(() => {
    const measure = () => {
      const link = linkRefs.current[target];
      setPill((previous) =>
        link
          ? { x: link.offsetLeft, width: link.offsetWidth, shown: true, snap: !previous.shown }
          : { ...previous, shown: false, snap: true },
      );
    };
    measure();
    // 글꼴이 늦게 와서 링크 폭이 바뀌어도 알약이 맞도록 크기가 바뀌면 다시 잰다.
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [target]);

  const pillStyle: CSSProperties = {
    transform: `translateX(${pill.x}px)`,
    width: pill.width,
    ...(pill.snap ? { transition: 'opacity 200ms' } : null),
  };

  return (
    <nav
      aria-label="구역 바로가기"
      className="relative hidden lg:block"
      onPointerLeave={() => onPoint(-1)}
    >
      <span
        aria-hidden
        className={cn(
          'bg-secondary-hover ease-out-expo pointer-events-none absolute top-0 left-0 h-full rounded-md transition-[transform,width,opacity] duration-300 motion-reduce:transition-none',
          pill.shown ? 'opacity-100' : 'opacity-0',
        )}
        style={pillStyle}
      />
      <ul className="relative m-0 flex list-none items-center gap-1 p-0">
        {INTRO_SECTIONS.map((section, index) => (
          <li key={section.id}>
            <a
              ref={(node) => {
                linkRefs.current[index] = node;
              }}
              href={`#${section.id}`}
              aria-current={index === active ? 'true' : undefined}
              className="focus-visible:ring-ring block rounded-md px-3 py-1.5 text-sm font-medium outline-hidden focus-visible:ring-2"
              onPointerEnter={() => onPoint(index)}
              onFocus={() => onFocusLink(index)}
              onBlur={() => onFocusLink(-1)}
            >
              {section.label}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
