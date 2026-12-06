'use client';

import { Button } from '@repo/ui/button';
import { FloatingNav, FloatingNavLink, FloatingNavLinks } from '@repo/ui/floating-nav';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';

import { BrandLogo } from '@/shared/ui/brand-logo';

import { RollingAmount } from './rolling-amount';

/** 캡슐의 세로 가운데(위에서 이 높이)에 놓인 구역의 테마를 읽는다. 밝은 구역은 `data-nav-theme="light"`를 단다. */
const PROBE_Y = 40;

/** 헤더의 구역 바로가기. `id`는 `IntroApp`과 `intro-scenes`의 각 구역에 붙은 id다. */
export const INTRO_SECTIONS = [
  { id: 'intro-design', label: '디자인' },
  { id: 'intro-specs', label: '사양' },
  { id: 'intro-build', label: '구성' },
  { id: 'intro-cabin', label: '실내' },
  { id: 'intro-price', label: '가격' },
] as const;

/**
 * 인트로의 떠 있는 캡슐 헤더(`@repo/ui/floating-nav`). 좁아지는 캡슐과 미끄러지는 알약은 컴포넌트가 맡고, 여기서는 인트로에만 있는
 * 두 가지를 정한다. 아래에 밝은 구역이 오면 캡슐도 밝은 테마로 바꾸고(검은 반투명 막이 흰 구역 위에서 탁한 회색으로 보이지 않게),
 * 화면 높이 40% 선을 지난 마지막 구역을 지금 구역으로 알약에 알린다(첫 구역 전인 히어로·문장에서는 없음).
 */
export function IntroNav({ total, startHref }: { total: number; startHref: string }) {
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [active, setActive] = useState<string>();
  const header = useRef<HTMLElement>(null);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      // 캡슐 자신이 그 자리에 있으므로 헤더에 속한 요소는 건너뛰고 그 아래 요소를 읽는다.
      const under = document
        .elementsFromPoint(window.innerWidth / 2, PROBE_Y)
        .find((element) => !header.current?.contains(element));
      setTheme(under?.closest('[data-nav-theme="light"]') ? 'light' : 'dark');
      const line = window.innerHeight * 0.4;
      let current: string | undefined;
      for (const section of INTRO_SECTIONS) {
        const top = document.getElementById(section.id)?.getBoundingClientRect().top;
        if (top !== undefined && top <= line) current = section.id;
      }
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

  return (
    <FloatingNav ref={header} className={theme}>
      <BrandLogo label="X5" className="text-xl" />
      <FloatingNavLinks aria-label="구역 바로가기" value={active} className="hidden lg:block">
        {INTRO_SECTIONS.map((section) => (
          <FloatingNavLink key={section.id} value={section.id} href={`#${section.id}`}>
            {section.label}
          </FloatingNavLink>
        ))}
      </FloatingNavLinks>
      <div className="ml-auto flex items-center gap-4">
        {/* 지금 사양의 총액. 숫자는 화면용이고, 읽어 주는 상태 영역은 `IntroApp`에 있다. */}
        <span aria-hidden className="flex items-baseline gap-2">
          <span className="text-muted-foreground hidden text-xs sm:inline">총 예상 금액</span>
          {/* 히어로 시작가(1.0초)보다 0.2초 늦게 ₩0부터 굴러 오른다. 오른쪽 버튼은 그대로이고 금액이 왼쪽으로 넓어진다. */}
          <RollingAmount value={total} delayMs={1200} className="text-sm font-semibold" />
        </span>
        <Button
          asChild
          size="small"
          radius="pill"
          variant="primary"
          sheen="enter"
          // 히어로 버튼(1.6초, 시작가가 멈출 즈음)이 먼저 훑고 0.2초 뒤에 따라 훑는다(같은 순간이면 시선이 둘로 갈렸다).
          className="[--sheen-delay:1.8s]"
        >
          <Link href={startHref}>견적 시작</Link>
        </Button>
      </div>
    </FloatingNav>
  );
}
